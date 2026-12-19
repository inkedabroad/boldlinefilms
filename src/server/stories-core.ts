/**
 * Tattooed People casting. Anyone can apply; only Dakota, with the HQ password, can read applications,
 * write to people, plan destinations and book filming. Applicants reach only their own private links.
 * Storage and email are passed in, so the same code runs on Netlify in production and in memory in tests.
 */
import {
  DEFAULT_TEMPLATES, PERSONAL, TEMPLATE_ORDER, renamed, clockTime, fill, letterHtml, longDate, unresolved, verifyWebhook,
  type Mailer, type Template, type TemplateKind,
} from './casting';

export interface Photo { id: string; w: number; h: number }
export interface Appointment {
  date: string; time: string; tz: string; place: string; address: string; duration: string; instructions: string;
  /** draft: saved by Dakota. awaiting: confirmation email sent. confirmed: they confirmed through their link. */
  state: '' | 'draft' | 'awaiting' | 'confirmed' | 'cancelled';
}
export interface Message {
  id: string; at: number; kind: TemplateKind; to: string; subject: string; body: string;
  /** sent: the email service accepted it. delivered or failed arrive later from the service's delivery reports. */
  state: 'sent' | 'delivered' | 'failed'; error: string; providerId: string; destinationId: string;
}
export interface Reply { destinationId: string; interested: 'yes' | 'no'; dates: string[]; note: string; at: number }
export interface Applicant {
  id: string; created: number; updated: number;
  status: string; favorite: boolean; notes: string;
  first: string; last: string; publicName: string; email: string; instagram: string; phone: string;
  occupation: string; language: string; city: string; country: string;
  /** Optional, as the person typed it. */
  age: string;
  about: string; tattoo: string; story: string; when: string; artist: string; where: string; extra: string;
  meet: string; meetCity: string; availability: string; travel: string;
  /** True only when the person ticked the box asking for location updates. Only they can turn it on. */
  updates: boolean;
  /** Tattoo photographs sent through the private upload link. */
  photos: Photo[]; photoNote: string;
  /** Private link secrets and the moment they stop working. Never sent to the inbox. */
  uploadToken: string; uploadExpires: number;
  respondToken: string; respondExpires: number;
  appointment: Appointment;
  /** Every email written to this person, newest last. */
  history: Message[];
  /** Their latest answer through an availability link. */
  reply: Reply | null;
  /** What may be shown publicly later. Nothing here is public until `approved` is true and a public page exists. */
  published: { approved: boolean; name: string; city: string; country: string; date: string; thumb: string; instagram: string; tiktok: string; facebook: string; youtube: string };
}
export interface Destination { id: string; country: string; city: string; arrive: string; depart: string; dates: string[]; notes: string; created: number }
export interface Notice { id: string; at: number; kind: 'submission' | 'availability' | 'confirmed' | 'cancelled' | 'email-failed'; applicantId: string; title: string; text: string; read: boolean }

export interface StoriesStore {
  get(id: string): Promise<Applicant | null>;
  put(applicant: Applicant): Promise<void>;
  remove(id: string): Promise<void>;
  list(): Promise<Applicant[]>;
  /** Adds one to a named counter and returns the new total. Used to slow down spam. */
  hit(key: string): Promise<number>;
  getPhoto(id: string): Promise<ArrayBuffer | null>;
  setPhoto(id: string, bytes: ArrayBuffer): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  /** Small saved documents: notifications, destinations, templates, settings and send receipts. */
  getDoc<T>(key: string): Promise<T | null>;
  putDoc(key: string, value: unknown): Promise<void>;
  delDoc(key: string): Promise<void>;
  listDocs<T>(prefix: string): Promise<T[]>;
}
/** Drafts an email from Dakota's short note. Given the facts it may use; returns a subject and body in his voice. */
export type Writer = (input: { note: string; first: string; city: string; country: string; tattoo: string; story: string; example: string; facts: string }) => Promise<{ subject: string; body: string }>;
export interface CastingOptions { mailer?: Mailer | null; notifyTo?: string; webhookSecret?: string; writer?: Writer }

export const STATUSES = ['new', 'acknowledged', 'shortlisted', 'invited', 'awaiting', 'confirmed', 'filmed', 'published', 'hold', 'declined', 'withdrawn'];
/** Statuses from before the casting center, and where each one lands now. */
const OLD_STATUS: Record<string, string> = { review: 'new', 'photos-requested': 'acknowledged', 'photos-received': 'acknowledged', accepted: 'invited', scheduled: 'awaiting' };
const KINDS: TemplateKind[] = ['ack', 'destination', 'photos', 'invite', 'confirm', 'reschedule', 'cancel', 'personal'];
const PER_PERSON_PER_DAY = 5;
const EVERYONE_PER_DAY = 400;
const MAX_BODY = 60_000;
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const LINK_DAYS = 14;
const RESPOND_DAYS = 90;
const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const ID = /^[a-z0-9]{8,40}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const link = (value: unknown) => { const text = clean(value, 300); return /^https:\/\/[^\s]+$/.test(text) ? text : ''; };
const blankAppointment = (): Appointment => ({ date: '', time: '', tz: '', place: '', address: '', duration: '', instructions: '', state: '' });
const blankPublished = () => ({ approved: false, name: '', city: '', country: '', date: '', thumb: '', instagram: '', tiktok: '', facebook: '', youtube: '' });

/** Records saved before later features existed get the new fields filled in, and old statuses move to the new ones. */
export const complete = (raw: Applicant): Applicant => {
  const a = { ...raw } as Applicant & { schedule?: { date: string; time: string; place: string; confirmed: boolean } };
  let appointment = { ...blankAppointment(), ...(a.appointment ?? {}) };
  if (!a.appointment && a.schedule?.date) appointment = { ...appointment, date: a.schedule.date, time: a.schedule.time, place: a.schedule.place, state: a.schedule.confirmed ? 'confirmed' : 'draft' };
  let status = OLD_STATUS[a.status] ?? a.status;
  if (a.status === 'scheduled' && appointment.state === 'confirmed') status = 'confirmed';
  delete a.schedule;
  return {
    ...a, status, age: a.age ?? '', updates: a.updates === true, photos: a.photos ?? [], photoNote: a.photoNote ?? '',
    uploadToken: a.uploadToken ?? '', uploadExpires: a.uploadExpires ?? 0, respondToken: a.respondToken ?? '', respondExpires: a.respondExpires ?? 0,
    appointment, history: a.history ?? [], reply: a.reply ?? null, published: { ...blankPublished(), ...(a.published ?? {}) },
  };
};
/** The inbox never needs the link secrets themselves, only whether a link is live. */
const forInbox = (a: Applicant) => {
  const { uploadToken, respondToken, ...rest } = complete(a);
  return { ...rest, uploadOpen: Boolean(uploadToken) && rest.uploadExpires > Date.now() };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = (value: unknown, max: number) => String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const yesNo = (value: unknown) => (value === 'yes' || value === 'no' ? value : '');
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const secret = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
/** A one way fingerprint of the visitor's address for today, so the address itself is never stored. */
async function fingerprint(req: Request, day: string): Promise<string> {
  const ip = req.headers.get('x-nf-client-connection-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}|${ip}`)));
  return [...bytes.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The form sends one name field. Earlier forms sent first and last separately, and both still work. */
function splitName(body: Record<string, unknown>): { first: string; last: string } {
  if (body.name !== undefined) {
    const parts = clean(body.name, 160).split(/\s+/).filter(Boolean);
    return { first: (parts[0] ?? '').slice(0, 80), last: parts.slice(1).join(' ').slice(0, 80) };
  }
  return { first: clean(body.first, 80), last: clean(body.last, 80) };
}

/** Checks an application and returns either the clean record or the reason it was refused. */
export function readApplication(body: Record<string, unknown>): { applicant?: Applicant; error?: string } {
  const now = Date.now();
  const applicant: Applicant = {
    id: newId(), created: now, updated: now, status: 'new', favorite: false, notes: '',
    ...splitName(body), publicName: clean(body.publicName, 80), age: clean(body.age, 3).replace(/\D/g, ''),
    email: clean(body.email, 160).toLowerCase(), instagram: clean(body.instagram, 60).replace(/^@+/, ''), phone: clean(body.phone, 40),
    occupation: clean(body.occupation, 120), language: clean(body.language, 60), city: clean(body.city, 120), country: clean(body.country, 80),
    about: clean(body.about, 4000), tattoo: clean(body.tattoo, 600), story: clean(body.story, 8000),
    when: clean(body.when, 120), artist: clean(body.artist, 160), where: clean(body.where, 160), extra: clean(body.extra, 3000),
    meet: yesNo(body.meet), meetCity: clean(body.meetCity, 120), availability: clean(body.availability, 600), travel: yesNo(body.travel),
    updates: body.updates === true,
    photos: [], photoNote: '', uploadToken: '', uploadExpires: 0, respondToken: '', respondExpires: 0,
    appointment: blankAppointment(), history: [], reply: null, published: blankPublished(),
  };
  if (!applicant.first) return { error: 'Please add your name.' };
  if (!EMAIL.test(applicant.email)) return { error: 'Please add a valid email address.' };
  if (!applicant.city || !applicant.country) return { error: 'Please add your city and country.' };
  if (!applicant.story) return { error: 'Please tell the story behind your tattoo.' };
  if (body.adult !== true) return { error: 'This series is open to people aged 18 and over.' };
  if (body.consent !== true) return { error: 'Please confirm the application notes before sending.' };
  return { applicant };
}

/** Days someone can pick from: the filming dates Dakota set, or every day of the stay. */
export function choosableDates(dest: Destination): string[] {
  if (dest.dates.length) return [...dest.dates].sort();
  const out: string[] = [];
  if (!DATE.test(dest.arrive) || !DATE.test(dest.depart)) return out;
  for (let t = Date.parse(`${dest.arrive}T12:00:00Z`); t <= Date.parse(`${dest.depart}T12:00:00Z`) && out.length < 60; t += 86_400_000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}
/** Minutes in a duration written like "1 hour", "90 minutes" or "1.5 hours". One hour when it cannot be read. */
export function minutes(duration: string): number {
  const m = duration.toLowerCase().match(/(\d+(?:\.\d+)?)\s*(h|hour|hours|hr|hrs|m|min|mins|minutes)?\b/);
  if (!m) return 60;
  const n = Number(m[1]);
  return Math.round(!m[2] || m[2].startsWith('h') ? (n > 12 ? n : n * 60) : n);
}
const startMin = (time: string) => (TIME.test(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : -1);
/** Another live appointment on the same day whose time overlaps this one. */
export function clashWith(people: Applicant[], self: string, a: Appointment): Applicant | undefined {
  if (!a.date || !a.time) return undefined;
  const start = startMin(a.time), end = start + minutes(a.duration);
  return people.map(complete).find((p) => {
    const b = p.appointment;
    if (p.id === self || b.date !== a.date || !b.time || b.state === 'cancelled' || b.state === '') return false;
    const s = startMin(b.time);
    return s < end && start < s + minutes(b.duration);
  });
}

async function notify(store: StoriesStore, notice: Omit<Notice, 'id' | 'at' | 'read'>) {
  const at = Date.now();
  const id = `${String(at).padStart(14, '0')}${newId().slice(0, 6)}`;
  await store.putDoc(`note/${id}`, { ...notice, id, at, read: false });
}
async function templateFor(store: StoriesStore, kind: TemplateKind): Promise<Template> {
  if (kind === 'personal') return PERSONAL;
  const saved = (await store.getDoc<Record<string, Template>>('templates')) ?? {};
  return saved[kind] ? renamed(saved[kind]) : DEFAULT_TEMPLATES[kind];
}
async function allTemplates(store: StoriesStore) {
  const saved = (await store.getDoc<Record<string, Template>>('templates')) ?? {};
  return TEMPLATE_ORDER.map(([kind, name]) => ({ kind, name, ...(saved[kind] ? renamed(saved[kind]) : DEFAULT_TEMPLATES[kind as Exclude<TemplateKind, 'personal'>]), original: DEFAULT_TEMPLATES[kind as Exclude<TemplateKind, 'personal'>] }));
}
const respondLink = (origin: string, a: Applicant, dest?: string) => `${origin}/tattooed-people/respond/?k=${a.id}.${a.respondToken}${dest ? `&d=${dest}` : ''}`;
function ensureRespond(a: Applicant) {
  if (!a.respondToken || a.respondExpires < Date.now() + 7 * 86_400_000) { a.respondToken = secret(); }
  a.respondExpires = Date.now() + RESPOND_DAYS * 86_400_000;
}
function ensureUpload(a: Applicant) {
  if (!a.uploadToken || a.uploadExpires < Date.now()) { a.uploadToken = secret(); a.uploadExpires = Date.now() + LINK_DAYS * 86_400_000; }
}
/** Values for every placeholder this person can have. Links are made only when the email asks for them. */
function valuesFor(a: Applicant, origin: string, text: string, dest: Destination | null, personal = true): Record<string, string> {
  const ap = a.appointment, wants = (name: string) => text.includes(`[${name}]`);
  const values: Record<string, string> = {
    City: dest?.city ?? '', 'Start Date': dest ? longDate(dest.arrive) : '', 'End Date': dest ? longDate(dest.depart) : '',
    Date: longDate(ap.date), 'Time and Time Zone': [clockTime(ap.time), ap.tz].filter(Boolean).join(' '),
    'Meeting Location': ap.place, Address: ap.address, Duration: ap.duration, 'Additional Instructions': ap.instructions,
  };
  if (!personal) return values;
  values['First Name'] = a.first;
  if (dest && (wants('Confirm Availability Link') || wants('Availability Link'))) {
    ensureRespond(a);
    values['Confirm Availability Link'] = values['Availability Link'] = respondLink(origin, a, dest.id);
  }
  if (ap.date && wants('Confirm Meeting Link')) { ensureRespond(a); values['Confirm Meeting Link'] = respondLink(origin, a); }
  if (wants('Photo Link')) { ensureUpload(a); values['Photo Link'] = `${origin}/tattooed-people/photos/?k=${a.id}.${a.uploadToken}`; }
  return values;
}
/** What a successful email changes. Reading an application changes nothing. */
function afterSend(a: Applicant, kind: TemplateKind) {
  const early = ['new', 'acknowledged', 'shortlisted', 'hold'];
  if (kind === 'ack' && a.status === 'new') a.status = 'acknowledged';
  if (kind === 'invite' && early.includes(a.status)) a.status = 'invited';
  if (kind === 'confirm' || kind === 'reschedule') { a.appointment.state = 'awaiting'; if (!['filmed', 'published'].includes(a.status)) a.status = 'awaiting'; }
  if (kind === 'cancel') { a.appointment.state = 'cancelled'; if (['awaiting', 'confirmed'].includes(a.status)) a.status = 'hold'; }
}

export async function handleStories(req: Request, store: StoriesStore, password: string, options: CastingOptions = {}): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = req.method.toUpperCase();
  const mailer = options.mailer ?? null;

  // The one public action: sending an application.
  if (method === 'POST' && path === '/api/stories/apply') {
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: 'That application is too long. Please shorten it and try again.' }, 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(text); } catch { return json({ error: 'The application could not be read.' }, 400); }
    if (!body || typeof body !== 'object') return json({ error: 'The application could not be read.' }, 400);
    // A filled trap field means a bot. It gets a normal looking answer and nothing is saved.
    if (clean(body.company_site, 200)) return json({ ok: true });
    const { applicant, error } = readApplication(body);
    if (!applicant) return json({ error }, 422);
    const day = new Date().toISOString().slice(0, 10);
    if ((await store.hit(`rate/${day}/${await fingerprint(req, day)}`)) > PER_PERSON_PER_DAY) return json({ error: 'You have sent several applications today. Please try again tomorrow.' }, 429);
    if ((await store.hit(`rate/${day}/all`)) > EVERYONE_PER_DAY) return json({ error: 'Applications are paused for today. Please try again tomorrow.' }, 429);
    await store.put(applicant);
    const place = [applicant.city, applicant.country].join(', ');
    await notify(store, { kind: 'submission', applicantId: applicant.id, title: `${applicant.first} ${applicant.last}`.trim(), text: place });
    const settings = (await store.getDoc<{ emailMe?: boolean }>('settings')) ?? {};
    if (settings.emailMe && mailer && options.notifyTo) {
      const note = `${applicant.first} ${applicant.last} from ${place} shared a story.\n\nOpen the casting inbox: ${url.origin}/tattooed-people/inbox/`;
      await mailer.send({ to: options.notifyTo, subject: `New Tattooed People submission: ${applicant.first}, ${applicant.city}`, text: note, html: letterHtml(note) }).catch(() => undefined);
    }
    return json({ ok: true });
  }

  // The private upload link. The secret in the link is the only way in, and it stops working after two weeks.
  if (path === '/api/stories/upload') {
    const [id = '', token = ''] = (url.searchParams.get('k') || '').split('.');
    const found = ID.test(id) ? await store.get(id) : null;
    const applicant = found ? complete(found) : null;
    if (!applicant || !applicant.uploadToken || !safeEqual(token, applicant.uploadToken) || applicant.uploadExpires < Date.now())
      return json({ error: 'This link has expired. Reply to the email you received and a fresh one will be sent.' }, 403);
    if (method === 'GET') return json({ first: applicant.first, sent: applicant.photos.length, max: MAX_PHOTOS });
    if (method === 'PUT') {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      applicant.photoNote = clean(body.note, 2000); applicant.updated = Date.now();
      await store.put(applicant);
      return json({ ok: true });
    }
    if (method === 'POST') {
      if (applicant.photos.length >= MAX_PHOTOS) return json({ error: `You have already sent ${MAX_PHOTOS} photographs.` }, 409);
      const bytes = await req.arrayBuffer();
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) return json({ error: 'That photograph is empty or larger than 5 MB.' }, 413);
      if (!isJpeg(new Uint8Array(bytes))) return json({ error: 'That file could not be read as a photograph.' }, 415);
      const photo: Photo = { id: newId(), w: Math.min(Number(req.headers.get('x-photo-width')) || 0, 10000), h: Math.min(Number(req.headers.get('x-photo-height')) || 0, 10000) };
      await store.setPhoto(photo.id, bytes);
      applicant.photos.push(photo);
      applicant.updated = Date.now();
      await store.put(applicant);
      return json({ ok: true, sent: applicant.photos.length, max: MAX_PHOTOS });
    }
    return json({ error: 'Not found' }, 404);
  }

  // The personal response link in invitations, announcements and meeting confirmations. No account needed.
  if (path === '/api/stories/respond') {
    const [id = '', token = ''] = (url.searchParams.get('k') || '').split('.');
    const found = ID.test(id) ? await store.get(id) : null;
    const a = found ? complete(found) : null;
    if (!a || !a.respondToken || !safeEqual(token, a.respondToken) || a.respondExpires < Date.now() || a.status === 'withdrawn')
      return json({ error: 'This link is no longer active. Reply to the email you received and Dakota will help.' }, 403);
    const destId = url.searchParams.get('d') || '';
    const dest = ID.test(destId) ? await store.getDoc<Destination>(`dest/${destId}`) : null;
    const meeting = ['awaiting', 'confirmed'].includes(a.appointment.state) && !dest;
    if (method === 'GET') {
      const ap = a.appointment;
      return json({
        first: a.first, updates: a.updates,
        meeting: meeting ? { date: longDate(ap.date), time: [clockTime(ap.time), ap.tz].filter(Boolean).join(' '), place: ap.place, address: ap.address, duration: ap.duration, instructions: ap.instructions, state: ap.state } : null,
        destination: dest ? { city: dest.city, country: dest.country, arrive: longDate(dest.arrive), depart: longDate(dest.depart), dates: choosableDates(dest).map((d) => ({ value: d, label: longDate(d) })) } : null,
        reply: dest && a.reply?.destinationId === dest.id ? a.reply : null,
      });
    }
    if (method !== 'POST') return json({ error: 'Not found' }, 404);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const name = `${a.first} ${a.last}`.trim();
    if (body.action === 'stop') {
      a.updates = false; a.updated = Date.now(); await store.put(a);
      return json({ ok: true });
    }
    if (body.action === 'availability') {
      if (!dest) return json({ error: 'This link is no longer active.' }, 403);
      const interested = yesNo(body.interested);
      if (!interested) return json({ error: 'Please choose yes or no.' }, 422);
      const options = new Set(choosableDates(dest));
      const dates = Array.isArray(body.dates) ? [...new Set(body.dates.map(String).filter((d) => options.has(d)))].sort() : [];
      if (interested === 'yes' && options.size && !dates.length) return json({ error: 'Please choose at least one day that works for you.' }, 422);
      a.reply = { destinationId: dest.id, interested, dates: interested === 'yes' ? dates : [], note: clean(body.note, 1000), at: Date.now() };
      a.updated = Date.now(); await store.put(a);
      await notify(store, { kind: 'availability', applicantId: a.id, title: name, text: interested === 'yes' ? `Available in ${dest.city} on ${dates.length} day${dates.length === 1 ? '' : 's'}` : `Not available in ${dest.city}` });
      return json({ ok: true });
    }
    if (body.action === 'confirm') {
      if (a.appointment.state === 'confirmed') return json({ ok: true });
      if (a.appointment.state !== 'awaiting') return json({ error: 'There is no meeting waiting for your confirmation.' }, 409);
      a.appointment.state = 'confirmed';
      if (!['filmed', 'published'].includes(a.status)) a.status = 'confirmed';
      a.updated = Date.now(); await store.put(a);
      await notify(store, { kind: 'confirmed', applicantId: a.id, title: name, text: `Confirmed ${longDate(a.appointment.date)}` });
      return json({ ok: true });
    }
    if (body.action === 'cancel') {
      if (!['awaiting', 'confirmed'].includes(a.appointment.state)) return json({ error: 'There is no meeting to cancel.' }, 409);
      a.appointment.state = 'cancelled';
      if (['awaiting', 'confirmed'].includes(a.status)) a.status = 'hold';
      const note = clean(body.note, 1000);
      a.updated = Date.now(); await store.put(a);
      await notify(store, { kind: 'cancelled', applicantId: a.id, title: name, text: `Can’t make ${longDate(a.appointment.date)}${note ? `: ${note}` : ''}` });
      return json({ ok: true });
    }
    return json({ error: 'Not found' }, 404);
  }

  // Delivery reports from the email service, checked against its signing secret.
  if (method === 'POST' && path === '/api/stories/mail-events') {
    if (!options.webhookSecret) return json({ error: 'Delivery reports are not set up.' }, 503);
    const text = await req.text();
    if (!(await verifyWebhook(options.webhookSecret, req.headers, text))) return json({ error: 'Unsigned' }, 401);
    const event = JSON.parse(text || '{}') as { type?: string; data?: { email_id?: string; bounce?: { message?: string } } };
    const ref = event.data?.email_id ? await store.getDoc<{ applicantId: string; messageId: string }>(`msg/${event.data.email_id}`) : null;
    const found = ref ? await store.get(ref.applicantId) : null;
    if (!ref || !found) return json({ ok: true });
    const a = complete(found);
    const message = a.history.find((m) => m.id === ref.messageId);
    if (!message) return json({ ok: true });
    if (event.type === 'email.delivered' && message.state === 'sent') message.state = 'delivered';
    if (event.type === 'email.bounced' || event.type === 'email.failed' || event.type === 'email.complained') {
      message.state = 'failed';
      message.error = event.type === 'email.complained' ? 'Marked as spam by the recipient.' : event.data?.bounce?.message || 'The email could not be delivered.';
      await notify(store, { kind: 'email-failed', applicantId: a.id, title: `${a.first} ${a.last}`.trim(), text: `“${message.subject}” was not delivered` });
    }
    a.updated = Date.now(); await store.put(a);
    return json({ ok: true });
  }

  // Everything below is Dakota's private casting center.
  if (!password) return json({ error: 'The inbox is switched off until HQ_PASSWORD is set in Netlify.' }, 503);
  if (!safeEqual(req.headers.get('x-journey-key') || '', password)) return json({ error: 'Wrong password' }, 401);
  const readBody = async () => (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (method === 'POST' && path === '/api/stories/login') return json({ ok: true, mail: Boolean(mailer) });
  if (method === 'GET' && path === '/api/stories') {
    const applicants = (await store.list()).sort((a, b) => b.created - a.created).map(forInbox);
    return json({ applicants, mail: Boolean(mailer) });
  }

  if (path === '/api/stories/notifications') {
    const all = (await store.listDocs<Notice>('note/')).sort((a, b) => b.at - a.at);
    if (method === 'PUT') {
      const body = await readBody();
      const ids = new Set(Array.isArray(body.ids) ? body.ids.map(String) : []);
      await Promise.all(all.filter((n) => !n.read && (body.all === true || ids.has(n.id))).map((n) => store.putDoc(`note/${n.id}`, { ...n, read: true })));
      return json({ ok: true });
    }
    return json({ notices: all.slice(0, 100), unread: all.filter((n) => !n.read).length });
  }
  if (path === '/api/stories/settings') {
    if (method === 'PUT') { const body = await readBody(); await store.putDoc('settings', { emailMe: body.emailMe === true }); }
    const settings = (await store.getDoc<{ emailMe?: boolean }>('settings')) ?? {};
    return json({ emailMe: settings.emailMe === true, canEmailMe: Boolean(mailer && options.notifyTo) });
  }
  if (path === '/api/stories/templates') {
    if (method === 'PUT') {
      const body = await readBody();
      const kind = String(body.kind) as TemplateKind;
      if (!TEMPLATE_ORDER.some(([k]) => k === kind)) return json({ error: 'Unknown template.' }, 422);
      const saved = (await store.getDoc<Record<string, Template>>('templates')) ?? {};
      if (body.reset === true) delete saved[kind];
      else saved[kind] = { subject: clean(body.subject, 200), body: clean(body.body, 8000) };
      await store.putDoc('templates', saved);
    }
    return json({ templates: await allTemplates(store) });
  }

  if (path === '/api/stories/destinations') {
    if (method === 'POST') {
      const body = await readBody();
      const dest = readDestination(body, { id: newId(), created: Date.now() } as Destination);
      if ('error' in dest) return json({ error: dest.error }, 422);
      await store.putDoc(`dest/${dest.id}`, dest);
      return json({ destination: dest });
    }
    const list = (await store.listDocs<Destination>('dest/')).sort((a, b) => a.arrive.localeCompare(b.arrive));
    return json({ destinations: list });
  }
  const destMatch = path.match(/^\/api\/stories\/destinations\/([a-z0-9]+)(\/compose)?$/);
  if (destMatch && ID.test(destMatch[1])) {
    const existing = await store.getDoc<Destination>(`dest/${destMatch[1]}`);
    if (!existing) return json({ error: 'That destination no longer exists.' }, 404);
    if (destMatch[2] && method === 'POST') {
      // The announcement for several people: destination details filled, each name and link filled per person on sending.
      const t = await templateFor(store, 'destination');
      const values = valuesFor(complete({} as Applicant), url.origin, t.body, existing, false);
      return json({ subject: fill(t.subject, values), body: fill(t.body, values) });
    }
    if (method === 'PUT') {
      const dest = readDestination(await readBody(), existing);
      if ('error' in dest) return json({ error: dest.error }, 422);
      await store.putDoc(`dest/${dest.id}`, dest);
      return json({ destination: dest });
    }
    if (method === 'DELETE') { await store.delDoc(`dest/${existing.id}`); return json({ ok: true }); }
  }

  const photoMatch = path.match(/^\/api\/stories\/photo\/([a-z0-9]+)$/);
  if (method === 'GET' && photoMatch) {
    const bytes = ID.test(photoMatch[1]) ? await store.getPhoto(photoMatch[1]) : null;
    if (!bytes) return new Response('Not found', { status: 404 });
    return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } });
  }

  const action = path.match(/^\/api\/stories\/([a-z0-9]+)(?:\/(request-photos|compose|send|log|draft))?$/);
  if (!action || !ID.test(action[1])) return json({ error: 'Not found' }, 404);
  const found = await store.get(action[1]);
  if (!found) return json({ error: 'That application no longer exists.' }, 404);
  const applicant = complete(found);

  if (action[2] === 'request-photos' && method === 'POST') {
    applicant.uploadToken = secret();
    applicant.uploadExpires = Date.now() + LINK_DAYS * 86_400_000;
    applicant.updated = Date.now();
    await store.put(applicant);
    return json({ applicant: forInbox(applicant), link: `/tattooed-people/photos/?k=${applicant.id}.${applicant.uploadToken}`, days: LINK_DAYS });
  }

  if (action[2] === 'compose' && method === 'POST') {
    const body = await readBody();
    const kind = String(body.kind) as TemplateKind;
    if (!KINDS.includes(kind)) return json({ error: 'Unknown email.' }, 422);
    const destId = clean(body.destinationId, 40);
    const dest = ID.test(destId) ? await store.getDoc<Destination>(`dest/${destId}`) : null;
    const t = await templateFor(store, kind);
    const values = valuesFor(applicant, url.origin, `${t.subject}\n${t.body}`, dest);
    applicant.updated = Date.now();
    await store.put(applicant);
    const subject = fill(t.subject, values), text = fill(t.body, values);
    return json({ to: applicant.email, subject, body: text, missing: unresolved(`${subject}\n${text}`), blank: !t.body.trim() });
  }

  // Write it for me: a draft from Dakota's note, which he reads and edits before anything is sent.
  if (action[2] === 'draft' && method === 'POST') {
    if (!options.writer) return json({ error: 'Writing help needs ANTHROPIC_API_KEY in Netlify.' }, 503);
    const body = await readBody();
    const note = clean(body.note, 2000);
    if (!note) return json({ error: 'Tell me what the email should say.' }, 422);
    const kind = KINDS.includes(String(body.kind) as TemplateKind) ? (String(body.kind) as TemplateKind) : 'personal';
    const destId = clean(body.destinationId, 40);
    const dest = ID.test(destId) ? await store.getDoc<Destination>(`dest/${destId}`) : null;
    const ap = applicant.appointment;
    const facts = [
      dest ? `Trip: ${dest.city}, ${dest.country}, ${longDate(dest.arrive)} to ${longDate(dest.depart)}.` : '',
      ap.date ? `Meeting: ${longDate(ap.date)} ${[clockTime(ap.time), ap.tz].filter(Boolean).join(' ')} at ${ap.place || 'a place to be set'}.` : '',
    ].filter(Boolean).join(' ');
    const example = (await templateFor(store, kind === 'personal' ? 'ack' : kind)).body;
    try {
      const draft = await options.writer({ note, first: applicant.first, city: applicant.city, country: applicant.country, tattoo: applicant.tattoo, story: applicant.story.slice(0, 1500), example, facts });
      return json({ subject: clean(draft.subject, 200), body: clean(draft.body, 8000) });
    } catch {
      return json({ error: 'The draft did not come through. Try again.' }, 502);
    }
  }

  // Dakota sent it himself from his own Mail app; record it the same way.
  if (action[2] === 'log' && method === 'POST') {
    const body = await readBody();
    const kind = String(body.kind) as TemplateKind;
    if (!KINDS.includes(kind)) return json({ error: 'Unknown email.' }, 422);
    const subject = clean(body.subject, 200), text = clean(body.body, 10_000);
    if (!subject || !text) return json({ error: 'Add a subject and a message first.' }, 422);
    if (unresolved(`${subject}\n${text}`).length) return json({ error: 'Fill in everything in brackets first.' }, 422);
    const destId = clean(body.destinationId, 40);
    const message: Message = { id: newId(), at: Date.now(), kind, to: applicant.email, subject, body: text, state: 'sent', error: '', providerId: '', destinationId: ID.test(destId) ? destId : '' };
    applicant.history.push(message);
    afterSend(applicant, kind);
    applicant.updated = Date.now();
    await store.put(applicant);
    return json({ applicant: forInbox(applicant), message });
  }

  if (action[2] === 'send' && method === 'POST') {
    if (!mailer) return json({ error: 'Email is not connected yet, so nothing was sent.', notConnected: true }, 503);
    const body = await readBody();
    const kind = String(body.kind) as TemplateKind;
    const key = clean(body.key, 64);
    if (!KINDS.includes(kind)) return json({ error: 'Unknown email.' }, 422);
    if (!/^[A-Za-z0-9-]{8,64}$/.test(key)) return json({ error: 'Missing send key.' }, 422);
    if (applicant.status === 'withdrawn') return json({ error: `${applicant.first} has withdrawn, so no email was sent.` }, 409);
    const destId = clean(body.destinationId, 40);
    const dest = ID.test(destId) ? await store.getDoc<Destination>(`dest/${destId}`) : null;
    if (kind === 'destination' && !dest) return json({ error: 'Choose the destination first.' }, 422);
    if (kind === 'destination' && !applicant.updates) return json({ error: `${applicant.first} has not asked for location updates, so no email was sent.` }, 409);
    // A second tap with the same key returns the first result and never sends twice.
    const earlier = await store.getDoc<{ state: string; result?: unknown }>(`sent/${key}`);
    if (earlier?.state === 'done') return json({ ...(earlier.result as object), duplicate: true });
    if (earlier) return json({ error: 'This email is already sending.' }, 409);
    await store.putDoc(`sent/${key}`, { state: 'pending', at: Date.now() });

    const raw = `${clean(body.subject, 200)}\n${clean(body.body, 10_000)}`;
    const values = valuesFor(applicant, url.origin, raw, dest);
    const subject = fill(clean(body.subject, 200), values);
    let text = fill(clean(body.body, 10_000), values);
    const missing = unresolved(`${subject}\n${text}`);
    const fail = async (error: string, status: number) => { await store.delDoc(`sent/${key}`); return json({ error }, status); };
    if (!subject || !text.trim()) return fail('Add a subject and a message before sending.', 422);
    if (missing.length) return fail(`Fill in ${missing.map((m) => `[${m}]`).join(', ')} before sending.`, 422);
    const headers: Record<string, string> = {};
    if (kind === 'destination') {
      ensureRespond(applicant);
      const stop = `${respondLink(url.origin, applicant)}&stop=1`;
      text += `\n\nTo stop location updates: ${stop}`;
      headers['List-Unsubscribe'] = `<${stop}>`;
    }
    const result = await mailer.send({ to: applicant.email, subject, text, html: letterHtml(text, url.origin), headers });
    const message: Message = { id: newId(), at: Date.now(), kind, to: applicant.email, subject, body: text, state: result.ok ? 'sent' : 'failed', error: result.ok ? '' : result.error, providerId: result.ok ? result.id : '', destinationId: dest?.id ?? '' };
    applicant.history.push(message);
    if (result.ok) {
      afterSend(applicant, kind);
      await store.putDoc(`msg/${result.id}`, { applicantId: applicant.id, messageId: message.id });
    }
    applicant.updated = Date.now();
    await store.put(applicant);
    if (!result.ok) { await store.delDoc(`sent/${key}`); return json({ error: `Not sent. ${result.error}`, applicant: forInbox(applicant) }, 502); }
    const reply = { applicant: forInbox(applicant), message };
    await store.putDoc(`sent/${key}`, { state: 'done', result: { ok: true, messageId: message.id } });
    return json(reply);
  }

  if (action[2]) return json({ error: 'Not found' }, 404);

  if (method === 'PUT') {
    const body = await readBody();
    if (typeof body.status === 'string') {
      if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 422);
      applicant.status = body.status;
    }
    if (typeof body.favorite === 'boolean') applicant.favorite = body.favorite;
    if (typeof body.notes === 'string') applicant.notes = clean(body.notes, 6000);
    // Only the person can switch location updates on. Dakota can switch them off.
    if (body.updates === false) applicant.updates = false;
    if (body.appointment && typeof body.appointment === 'object') {
      const next = body.appointment as Record<string, unknown>;
      if (next.clear === true) applicant.appointment = blankAppointment();
      else {
        const date = clean(next.date, 10), time = clean(next.time, 5);
        if (!DATE.test(date) || (time && !TIME.test(time))) return json({ error: 'Add a date, and check the time.' }, 422);
        const before = applicant.appointment;
        const appt: Appointment = {
          date, time, tz: clean(next.tz, 40), place: clean(next.place, 300), address: clean(next.address, 300),
          duration: clean(next.duration, 60), instructions: clean(next.instructions, 2000), state: before.state || 'draft',
        };
        // A new day or time needs a fresh confirmation from them.
        if ((before.date !== date || before.time !== time) && before.state !== 'draft') appt.state = 'draft';
        if (before.state === 'cancelled') appt.state = 'draft';
        const clash = clashWith(await store.list(), applicant.id, appt);
        if (clash && next.force !== true) return json({ error: `${clash.first} ${clash.last} is already booked then.`, clash: true }, 409);
        applicant.appointment = appt;
      }
    }
    if (body.published && typeof body.published === 'object') {
      const next = body.published as Record<string, unknown>;
      const date = clean(next.date, 10), thumb = clean(next.thumb, 40);
      if (date && !DATE.test(date)) return json({ error: 'The publication date could not be read.' }, 422);
      applicant.published = {
        approved: next.approved === true, name: clean(next.name, 80), city: clean(next.city, 120), country: clean(next.country, 80), date,
        thumb: applicant.photos.some((photo) => photo.id === thumb) ? thumb : '',
        instagram: link(next.instagram), tiktok: link(next.tiktok), facebook: link(next.facebook), youtube: link(next.youtube),
      };
    }
    if (body.closeUpload === true) { applicant.uploadToken = ''; applicant.uploadExpires = 0; }
    const drop = typeof body.removePhoto === 'string' ? applicant.photos.find((photo) => photo.id === body.removePhoto) : undefined;
    if (drop) {
      applicant.photos = applicant.photos.filter((photo) => photo.id !== drop.id);
      if (applicant.published.thumb === drop.id) applicant.published.thumb = '';
      await store.deletePhoto(drop.id);
    }
    applicant.updated = Date.now();
    await store.put(applicant);
    return json({ applicant: forInbox(applicant) });
  }
  if (method === 'DELETE') {
    // Deleting a person removes everything kept about them: photographs, notifications and email records.
    await Promise.all(applicant.photos.map((photo) => store.deletePhoto(photo.id)));
    const notices = await store.listDocs<Notice>('note/');
    await Promise.all(notices.filter((n) => n.applicantId === applicant.id).map((n) => store.delDoc(`note/${n.id}`)));
    await Promise.all(applicant.history.filter((m) => m.providerId).map((m) => store.delDoc(`msg/${m.providerId}`)));
    await store.remove(applicant.id);
    return json({ ok: true });
  }
  return json({ error: 'Not found' }, 404);
}

function readDestination(body: Record<string, unknown>, base: Destination): Destination | { error: string } {
  const dest: Destination = {
    id: base.id, created: base.created, country: clean(body.country, 80), city: clean(body.city, 120),
    arrive: clean(body.arrive, 10), depart: clean(body.depart, 10),
    dates: Array.isArray(body.dates) ? [...new Set(body.dates.map((d) => clean(d, 10)).filter((d) => DATE.test(d)))].sort().slice(0, 60) : [],
    notes: clean(body.notes, 3000),
  };
  if (!dest.city || !dest.country) return { error: 'Add the city and country.' };
  if (!DATE.test(dest.arrive) || !DATE.test(dest.depart)) return { error: 'Add the arrival and departure dates.' };
  if (dest.depart < dest.arrive) return { error: 'The departure date is before the arrival date.' };
  if (dest.dates.some((d) => d < dest.arrive || d > dest.depart)) return { error: 'Every filming date must fall within the stay.' };
  return dest;
}
