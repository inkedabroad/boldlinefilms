/**
 * Tattooed Humans applications. Anyone can apply; only Dakota, with the HQ password, can read them.
 * Storage is passed in, so the same code runs on Netlify Blobs in production and in memory in tests.
 */
export interface Applicant {
  id: string; created: number; updated: number;
  status: string; favorite: boolean; notes: string;
  first: string; last: string; publicName: string; email: string; instagram: string; phone: string;
  occupation: string; language: string; city: string; country: string;
  /** Optional, as the person typed it. */
  age: string;
  about: string; tattoo: string; story: string; when: string; artist: string; where: string; extra: string;
  meet: string; meetCity: string; availability: string; travel: string;
  /** Tattoo photographs sent through the private upload link. */
  photos: Photo[]; photoNote: string;
  /** The private upload link's secret and the moment it stops working. Never sent to the public. */
  uploadToken: string; uploadExpires: number;
  /** Filming details, set by Dakota once the person agrees. */
  schedule: { date: string; time: string; place: string; confirmed: boolean };
  /** What may be shown publicly later. Nothing here is public until `approved` is true and a public page exists. */
  published: { approved: boolean; name: string; city: string; country: string; date: string; thumb: string; instagram: string; tiktok: string; facebook: string; youtube: string };
}
export interface Photo { id: string; w: number; h: number; }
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
}

export const STATUSES = ['new', 'review', 'photos-requested', 'photos-received', 'shortlisted', 'accepted', 'scheduled', 'filmed', 'published', 'hold', 'declined', 'withdrawn'];
const PER_PERSON_PER_DAY = 5;
const EVERYONE_PER_DAY = 400;
const MAX_BODY = 60_000;
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const LINK_DAYS = 14;
const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const link = (value: unknown) => { const text = clean(value, 300); return /^https:\/\/[^\s]+$/.test(text) ? text : ''; };
const blankSchedule = () => ({ date: '', time: '', place: '', confirmed: false });
const blankPublished = () => ({ approved: false, name: '', city: '', country: '', date: '', thumb: '', instagram: '', tiktok: '', facebook: '', youtube: '' });
/** Records saved before photographs and scheduling existed get the new fields filled in. */
export const complete = (a: Applicant): Applicant => ({
  ...a, age: a.age ?? '', photos: a.photos ?? [], photoNote: a.photoNote ?? '', uploadToken: a.uploadToken ?? '', uploadExpires: a.uploadExpires ?? 0,
  schedule: { ...blankSchedule(), ...(a.schedule ?? {}) }, published: { ...blankPublished(), ...(a.published ?? {}) },
});
/** The inbox never needs the upload secret itself, only whether a link is live. */
const forInbox = (a: Applicant) => { const { uploadToken, ...rest } = complete(a); return { ...rest, uploadOpen: Boolean(uploadToken) && rest.uploadExpires > Date.now() }; };
const ID = /^[a-z0-9]{8,40}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = (value: unknown, max: number) => String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const yesNo = (value: unknown) => (value === 'yes' || value === 'no' ? value : '');
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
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
    photos: [], photoNote: '', uploadToken: '', uploadExpires: 0, schedule: blankSchedule(), published: blankPublished(),
  };
  if (!applicant.first) return { error: 'Please add your name.' };
  if (!EMAIL.test(applicant.email)) return { error: 'Please add a valid email address.' };
  if (!applicant.city || !applicant.country) return { error: 'Please add your city and country.' };
  if (!applicant.story) return { error: 'Please tell the story behind your tattoo.' };
  if (body.adult !== true) return { error: 'This series is open to people aged 18 and over.' };
  if (body.consent !== true) return { error: 'Please confirm the application notes before sending.' };
  return { applicant };
}

export async function handleStories(req: Request, store: StoriesStore, password: string): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const method = req.method.toUpperCase();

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
    return json({ ok: true });
  }

  // The private upload link. The secret in the link is the only way in, and it stops working after two weeks.
  if (path === '/api/stories/upload') {
    const [id = '', token = ''] = (new URL(req.url).searchParams.get('k') || '').split('.');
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
      if (applicant.status === 'photos-requested') applicant.status = 'photos-received';
      applicant.updated = Date.now();
      await store.put(applicant);
      return json({ ok: true, sent: applicant.photos.length, max: MAX_PHOTOS });
    }
    return json({ error: 'Not found' }, 404);
  }

  // Everything below is Dakota's private inbox.
  if (!password) return json({ error: 'The inbox is switched off until HQ_PASSWORD is set in Netlify.' }, 503);
  if (!safeEqual(req.headers.get('x-journey-key') || '', password)) return json({ error: 'Wrong password' }, 401);

  if (method === 'POST' && path === '/api/stories/login') return json({ ok: true });
  if (method === 'GET' && path === '/api/stories') {
    const applicants = (await store.list()).sort((a, b) => b.created - a.created).map(forInbox);
    return json({ applicants });
  }
  const photoMatch = path.match(/^\/api\/stories\/photo\/([a-z0-9]+)$/);
  if (method === 'GET' && photoMatch) {
    const bytes = ID.test(photoMatch[1]) ? await store.getPhoto(photoMatch[1]) : null;
    if (!bytes) return new Response('Not found', { status: 404 });
    return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' } });
  }
  const ask = path.match(/^\/api\/stories\/([a-z0-9]+)\/request-photos$/);
  if (method === 'POST' && ask && ID.test(ask[1])) {
    const found = await store.get(ask[1]);
    if (!found) return json({ error: 'That application no longer exists.' }, 404);
    const applicant = complete(found);
    applicant.uploadToken = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    applicant.uploadExpires = Date.now() + LINK_DAYS * 86_400_000;
    if (['new', 'review'].includes(applicant.status)) applicant.status = 'photos-requested';
    applicant.updated = Date.now();
    await store.put(applicant);
    return json({ applicant: forInbox(applicant), link: `/tattooed-humans/photos/?k=${applicant.id}.${applicant.uploadToken}`, days: LINK_DAYS });
  }
  const one = path.match(/^\/api\/stories\/([a-z0-9]+)$/);
  if (one && ID.test(one[1])) {
    const found = await store.get(one[1]);
    if (!found) return json({ error: 'That application no longer exists.' }, 404);
    const applicant = complete(found);
    if (method === 'PUT') {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof body.status === 'string') {
        if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 422);
        applicant.status = body.status;
      }
      if (typeof body.favorite === 'boolean') applicant.favorite = body.favorite;
      if (typeof body.notes === 'string') applicant.notes = clean(body.notes, 6000);
      if (body.schedule && typeof body.schedule === 'object') {
        const next = body.schedule as Record<string, unknown>;
        const date = clean(next.date, 10), time = clean(next.time, 5);
        if ((date && !DATE.test(date)) || (time && !TIME.test(time))) return json({ error: 'The date or time could not be read.' }, 422);
        applicant.schedule = { date, time, place: clean(next.place, 300), confirmed: next.confirmed === true };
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
      // Deleting a person removes their photographs too.
      await Promise.all(applicant.photos.map((photo) => store.deletePhoto(photo.id)));
      await store.remove(applicant.id);
      return json({ ok: true });
    }
  }
  return json({ error: 'Not found' }, 404);
}
