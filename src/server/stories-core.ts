/**
 * Tattoo story applications. Anyone can apply; only Dakota, with the HQ password, can read them.
 * Storage is passed in, so the same code runs on Netlify Blobs in production and in memory in tests.
 */
export interface Applicant {
  id: string; created: number; updated: number;
  status: string; favorite: boolean; notes: string;
  first: string; last: string; publicName: string; email: string; instagram: string; phone: string;
  occupation: string; language: string; city: string; country: string;
  about: string; tattoo: string; story: string; when: string; artist: string; where: string; extra: string;
  meet: string; meetCity: string; availability: string; travel: string;
}
export interface StoriesStore {
  get(id: string): Promise<Applicant | null>;
  put(applicant: Applicant): Promise<void>;
  remove(id: string): Promise<void>;
  list(): Promise<Applicant[]>;
  /** Adds one to a named counter and returns the new total. Used to slow down spam. */
  hit(key: string): Promise<number>;
}

export const STATUSES = ['new', 'review', 'photos-requested', 'photos-received', 'shortlisted', 'accepted', 'scheduled', 'filmed', 'published', 'hold', 'declined', 'withdrawn'];
const PER_PERSON_PER_DAY = 5;
const EVERYONE_PER_DAY = 400;
const MAX_BODY = 60_000;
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

/** Checks an application and returns either the clean record or the reason it was refused. */
export function readApplication(body: Record<string, unknown>): { applicant?: Applicant; error?: string } {
  const now = Date.now();
  const applicant: Applicant = {
    id: newId(), created: now, updated: now, status: 'new', favorite: false, notes: '',
    first: clean(body.first, 80), last: clean(body.last, 80), publicName: clean(body.publicName, 80),
    email: clean(body.email, 160).toLowerCase(), instagram: clean(body.instagram, 60).replace(/^@+/, ''), phone: clean(body.phone, 40),
    occupation: clean(body.occupation, 120), language: clean(body.language, 60), city: clean(body.city, 120), country: clean(body.country, 80),
    about: clean(body.about, 4000), tattoo: clean(body.tattoo, 600), story: clean(body.story, 8000),
    when: clean(body.when, 120), artist: clean(body.artist, 160), where: clean(body.where, 160), extra: clean(body.extra, 3000),
    meet: yesNo(body.meet), meetCity: clean(body.meetCity, 120), availability: clean(body.availability, 600), travel: yesNo(body.travel),
  };
  if (!applicant.first || !applicant.last) return { error: 'Please add your first and last name.' };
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

  // Everything below is Dakota's private inbox.
  if (!password) return json({ error: 'The inbox is switched off until HQ_PASSWORD is set in Netlify.' }, 503);
  if (!safeEqual(req.headers.get('x-journey-key') || '', password)) return json({ error: 'Wrong password' }, 401);

  if (method === 'POST' && path === '/api/stories/login') return json({ ok: true });
  if (method === 'GET' && path === '/api/stories') {
    const applicants = (await store.list()).sort((a, b) => b.created - a.created);
    return json({ applicants });
  }
  const one = path.match(/^\/api\/stories\/([a-z0-9]+)$/);
  if (one && ID.test(one[1])) {
    const applicant = await store.get(one[1]);
    if (!applicant) return json({ error: 'That application no longer exists.' }, 404);
    if (method === 'PUT') {
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof body.status === 'string') {
        if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, 422);
        applicant.status = body.status;
      }
      if (typeof body.favorite === 'boolean') applicant.favorite = body.favorite;
      if (typeof body.notes === 'string') applicant.notes = clean(body.notes, 6000);
      applicant.updated = Date.now();
      await store.put(applicant);
      return json({ applicant });
    }
    if (method === 'DELETE') { await store.remove(applicant.id); return json({ ok: true }); }
  }
  return json({ error: 'Not found' }, 404);
}
