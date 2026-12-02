/**
 * Journey: Dakota's photo journal. Request handling lives here, with storage passed in,
 * so the same code runs on Netlify Blobs in production and on an in-memory store in tests.
 */
export interface Photo { id: string; w: number; h: number; }
export type Kind = 'photos' | 'writing';
export interface Entry { id: string; kind: Kind; title: string; place: string; date: string; story: string; photos: Photo[]; created: number; }

export interface JourneyStore {
  getIndex(): Promise<Entry[]>;
  setIndex(entries: Entry[]): Promise<void>;
  getPhoto(id: string): Promise<ArrayBuffer | null>;
  setPhoto(id: string, bytes: ArrayBuffer): Promise<void>;
  deletePhoto(id: string): Promise<void>;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ID = /^[a-z0-9]{8,40}$/;
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

/** Constant time comparison, so the password check leaks nothing through timing. */
function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const clean = (value: unknown, max: number) => String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
/** Entries saved before writing existed have no kind. They are photo entries. */
const normalize = (entry: Entry): Entry => ({ ...entry, kind: entry.kind === 'writing' ? 'writing' : 'photos', title: entry.title ?? '' });
/** Oldest first, so each page reads as a journey. Entries without a date go last. */
export const sortEntries = (entries: Entry[]) =>
  entries.map(normalize).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.created - b.created);

export async function handleJourney(req: Request, store: JourneyStore, password: string): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const method = req.method.toUpperCase();
  const photoMatch = path.match(/^\/api\/journey\/photo\/([a-z0-9]+)$/);

  // Public reads
  if (method === 'GET' && path === '/api/journey') return json({ entries: sortEntries(await store.getIndex()) });
  if (method === 'GET' && photoMatch) {
    const bytes = ID.test(photoMatch[1]) ? await store.getPhoto(photoMatch[1]) : null;
    if (!bytes) return new Response('Not found', { status: 404 });
    return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  }

  // Everything below changes the journal and needs the password
  if (!password) return json({ error: 'Uploads are switched off until HQ_PASSWORD is set in Netlify.' }, 503);
  if (!safeEqual(req.headers.get('x-journey-key') || '', password)) return json({ error: 'Wrong password' }, 401);

  if (method === 'POST' && path === '/api/journey/login') return json({ ok: true });

  if (method === 'POST' && path === '/api/journey/photo') {
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) return json({ error: 'Photo is empty or larger than 5 MB.' }, 413);
    if (!isJpeg(new Uint8Array(bytes))) return json({ error: 'Photo must be a JPEG.' }, 415);
    const w = Math.round(Number(req.headers.get('x-photo-width'))), h = Math.round(Number(req.headers.get('x-photo-height')));
    if (!(w > 0 && h > 0 && w <= 10000 && h <= 10000)) return json({ error: 'Photo size is missing.' }, 400);
    const id = newId();
    await store.setPhoto(id, bytes);
    return json({ photo: { id, w, h } satisfies Photo }, 201);
  }

  if (method === 'PUT' && path === '/api/journey/entry') {
    let body: any;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
    const entries = await store.getIndex();
    const existing = entries.find((e) => e.id === body?.id);
    const date = clean(body?.date, 10);
    if (date && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(date)) return json({ error: 'Date must be a year, a month or a day.' }, 400);
    const photos: Photo[] = Array.isArray(body?.photos)
      ? body.photos.filter((p: any) => ID.test(p?.id) && p.w > 0 && p.h > 0).slice(0, 60).map((p: any) => ({ id: p.id, w: Math.round(p.w), h: Math.round(p.h) }))
      : existing?.photos ?? [];
    const kind: Kind = (body?.kind ?? existing?.kind) === 'writing' ? 'writing' : 'photos';
    const title = clean(body?.title, 160), story = clean(body?.story, 60000);
    if (kind === 'photos' && photos.length === 0) return json({ error: 'Add at least one photo.' }, 400);
    if (kind === 'writing' && (!title || !story)) return json({ error: 'A piece of writing needs a title and text.' }, 400);
    const entry: Entry = {
      id: existing?.id ?? newId(), kind, title, place: clean(body?.place, 140), date, story, photos, created: existing?.created ?? Date.now(),
    };
    // Photos dropped from an edited entry are removed from storage too
    if (existing) for (const old of existing.photos) if (!photos.some((p) => p.id === old.id)) await store.deletePhoto(old.id);
    await store.setIndex([...entries.filter((e) => e.id !== entry.id), entry]);
    return json({ entry }, existing ? 200 : 201);
  }

  const entryMatch = path.match(/^\/api\/journey\/entry\/([a-z0-9]+)$/);
  if (method === 'DELETE' && entryMatch) {
    const entries = await store.getIndex();
    const entry = entries.find((e) => e.id === entryMatch[1]);
    if (!entry) return json({ error: 'Not found' }, 404);
    for (const photo of entry.photos) await store.deletePhoto(photo.id);
    await store.setIndex(entries.filter((e) => e.id !== entry.id));
    return json({ ok: true });
  }

  return json({ error: 'Not found' }, 404);
}
