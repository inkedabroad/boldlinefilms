import { allCountries, countryByCode, visitedSeed } from '../data/countries';
import { projects as projectList } from '../data/projects';

/**
 * The Journal: Dakota's photographs and writing, and the list of countries he has been to. Request handling lives here, with storage passed in,
 * so the same code runs on Netlify Blobs in production and on an in-memory store in tests.
 */
export interface Photo { id: string; w: number; h: number; caption?: string; }
export type Kind = 'photos' | 'writing';
export type Status = 'draft' | 'published';
export interface Entry {
  id: string; kind: Kind; title: string; place: string; date: string; story: string; photos: Photo[]; created: number;
  /** Two letter country code from src/data/countries.ts, or '' when the entry has no country. */
  country: string; city: string; status: Status;
  /** Photo id shown as the cover. The first photo when empty. */
  cover: string;
  /** Film ids from src/data/films.ts. */
  films: string[];
}

/** What Dakota has changed about one project on the desk. Fields he has left alone are absent. */
export interface ProjectEdit {
  title: string; category: string; line: string; description: string; role: string; link: string; linkLabel: string;
  socials: Array<{ label: string; url: string }>; video: string; cover: Photo | null; photos: Photo[]; comingSoon: boolean;
}
/** What Dakota has added to one country's page. Every part is optional. */
export interface CountryPage { intro: string; cover: Photo | null; visits: string; places: Array<{ name: string; when: string }>; films: string[]; }
export interface Settings { journalName?: string; projects?: Record<string, ProjectEdit>; countries?: Record<string, CountryPage>; }

export interface JourneyStore {
  /** Site settings Dakota has saved: the section name and his project edits. Null until he saves any. */
  getSettings(): Promise<Settings | null>;
  setSettings(settings: Settings): Promise<void>;
  getIndex(): Promise<Entry[]>;
  setIndex(entries: Entry[]): Promise<void>;
  getPhoto(id: string): Promise<ArrayBuffer | null>;
  setPhoto(id: string, bytes: ArrayBuffer): Promise<void>;
  deletePhoto(id: string): Promise<void>;
  /** Country codes Dakota has saved, or null while he has saved none and the starting list applies. */
  getCountries(): Promise<string[] | null>;
  setCountries(codes: string[]): Promise<void>;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
/** Photographs in one journal entry. */
export const MAX_PHOTOS_PER_ENTRY = 100;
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
const countryByName = new Map(allCountries.map((c) => [c.name.toLowerCase(), c.code]));
const FILM_ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const projectIds = new Set(projectList.map((p) => p.id));
/** A web address Dakota typed. Returns '' when empty and null when it is something other than a web link or a page on this site. */
function link(value: unknown, sitePath = false): string | null {
  const text = clean(value, 400);
  if (!text) return '';
  if (sitePath && /^\/[a-z0-9/_-]*$/i.test(text)) return text;
  try { const url = new URL(text); return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null; } catch { return null; }
}
const VIDEO_HOSTS = /(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/;
const photoList = (value: unknown, max: number): Photo[] => (Array.isArray(value) ? value : [])
  .filter((p: any) => ID.test(p?.id) && p.w > 0 && p.h > 0).slice(0, max).map((p: any) => ({ id: p.id, w: Math.round(p.w), h: Math.round(p.h) }));

/**
 * Entries saved before the Journal existed have no country, city, status, cover or films.
 * They were all public, so they read as published. A place that ends in a country name, such as
 * "Buscalan, Philippines", gives the entry its country and city. Nothing stored is changed by reading.
 */
export function normalize(entry: Entry): Entry {
  const photos = (entry.photos ?? []).map((p) => ({ id: p.id, w: p.w, h: p.h, ...(p.caption ? { caption: p.caption } : {}) }));
  let country = entry.country && countryByCode.has(entry.country) ? entry.country : '';
  let city = entry.city ?? '';
  const place = entry.place ?? '';
  if (entry.country === undefined && place) {
    const parts = place.split(',').map((part) => part.trim()).filter(Boolean);
    const found = countryByName.get((parts[parts.length - 1] ?? '').toLowerCase());
    if (found) { country = found; city = parts.slice(0, -1).join(', '); } else city = place;
  }
  return {
    ...entry, kind: entry.kind === 'writing' ? 'writing' : 'photos', title: entry.title ?? '', story: entry.story ?? '', place, photos,
    country, city, status: entry.status === 'draft' ? 'draft' : 'published',
    cover: photos.some((p) => p.id === entry.cover) ? entry.cover : photos[0]?.id ?? '',
    films: Array.isArray(entry.films) ? entry.films.filter((f) => FILM_ID.test(f)) : [],
  };
}
/** Newest first. Entries without a date sit by the day they were made. */
export const sortEntries = (entries: Entry[]) =>
  entries.map(normalize).sort((a, b) => {
    const da = a.date || new Date(a.created).toISOString().slice(0, 10), db = b.date || new Date(b.created).toISOString().slice(0, 10);
    return db.localeCompare(da) || b.created - a.created;
  });

/** The visited list with names, A to Z: what Dakota saved, or the starting list until he saves one. */
export async function visited(store: JourneyStore): Promise<Array<{ code: string; name: string }>> {
  const saved = await store.getCountries();
  return [...new Set(saved ?? visitedSeed)].filter((code) => countryByCode.has(code))
    .map((code) => ({ code, name: countryByCode.get(code)!.name })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Fixes spelling, grammar and punctuation in each piece of text, returning the pieces in the same order. */
export type Proofreader = (pieces: string[]) => Promise<string[]>;

export async function handleJourney(req: Request, store: JourneyStore, password: string, proofread?: Proofreader): Promise<Response> {
  const path = new URL(req.url).pathname.replace(/\/+$/, '');
  const method = req.method.toUpperCase();
  const photoMatch = path.match(/^\/api\/journey\/photo\/([a-z0-9]+)$/);

  // Public reads
  // Visitors receive published entries only. Drafts leave the server solely through the password route below.
  if (method === 'GET' && path === '/api/journey')
    return json({ entries: sortEntries(await store.getIndex()).filter((e) => e.status === 'published'), countries: await visited(store), pages: (await store.getSettings())?.countries ?? {} });
  if (method === 'GET' && path === '/api/journey/countries') return json({ countries: await visited(store) });
  if (method === 'GET' && path === '/api/journey/site') {
    const settings = (await store.getSettings()) ?? {};
    return json({ name: settings.journalName ?? '', countries: await visited(store), projects: settings.projects ?? {} });
  }
  if (method === 'GET' && photoMatch) {
    const bytes = ID.test(photoMatch[1]) ? await store.getPhoto(photoMatch[1]) : null;
    if (!bytes) return new Response('Not found', { status: 404 });
    return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  }

  // Everything below changes the journal and needs the password
  if (!password) return json({ error: 'Uploads are switched off until HQ_PASSWORD is set in Netlify.' }, 503);
  if (!safeEqual(req.headers.get('x-journey-key') || '', password)) return json({ error: 'Wrong password' }, 401);

  if (method === 'POST' && path === '/api/journey/login') return json({ ok: true });
  if (method === 'GET' && path === '/api/journey/all') {
    const settings = (await store.getSettings()) ?? {};
    return json({ entries: sortEntries(await store.getIndex()), countries: await visited(store), name: settings.journalName ?? '', projects: settings.projects ?? {}, pages: settings.countries ?? {} });
  }

  if (method === 'PUT' && path === '/api/journey/settings') {
    let body: any;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
    const settings: Settings = (await store.getSettings()) ?? {};
    if (body?.journalName !== undefined) {
      const name = clean(body.journalName, 40);
      if (name) settings.journalName = name; else delete settings.journalName;
    }
    if (body?.project !== undefined) {
      const p = body.project;
      if (!projectIds.has(p?.id)) return json({ error: 'That project is outside the list.' }, 400);
      const title = clean(p.title, 120);
      if (!title) return json({ error: 'A project needs a title.' }, 400);
      const primary = link(p.link, true), video = link(p.video);
      if (primary === null) return json({ error: 'The website link needs to start with https://' }, 400);
      if (video === null || (video && !VIDEO_HOSTS.test(new URL(video).hostname))) return json({ error: 'The video needs to be a YouTube or Vimeo link.' }, 400);
      const socials: ProjectEdit['socials'] = [];
      for (const s of (Array.isArray(p.socials) ? p.socials : []).slice(0, 8)) {
        const label = clean(s?.label, 30), url = link(s?.url);
        if (!label && !url) continue;
        if (!label || !url) return json({ error: 'Each social link needs a name and a link that starts with https://' }, 400);
        socials.push({ label, url });
      }
      const cover = photoList(p.cover ? [p.cover] : [], 1)[0] ?? null;
      const photos = photoList(p.photos, 12);
      const before = settings.projects?.[p.id];
      const kept = new Set([cover?.id, ...photos.map((x) => x.id)]);
      for (const old of [before?.cover, ...(before?.photos ?? [])]) if (old && !kept.has(old.id)) await store.deletePhoto(old.id);
      settings.projects = { ...(settings.projects ?? {}), [p.id]: {
        title, category: clean(p.category, 80), line: clean(p.line, 300), description: clean(p.description, 6000), role: clean(p.role, 200),
        link: primary, linkLabel: clean(p.linkLabel, 60), socials, video, cover, photos, comingSoon: p.comingSoon === true,
      } };
    }
    if (body?.country !== undefined) {
      const c = body.country; const code = clean(c?.code, 2).toUpperCase();
      if (!countryByCode.has(code)) return json({ error: 'That country is outside the list.' }, 400);
      const cover = photoList(c.cover ? [c.cover] : [], 1)[0] ?? null;
      const before = settings.countries?.[code];
      if (before?.cover && before.cover.id !== cover?.id) await store.deletePhoto(before.cover.id);
      const places = (Array.isArray(c.places) ? c.places : []).slice(0, 80)
        .map((p: any) => ({ name: clean(p?.name, 120), when: clean(p?.when, 120) })).filter((p: { name: string }) => p.name);
      const films = Array.isArray(c.films) ? [...new Set(c.films.map((f: unknown) => String(f)))].filter((f) => FILM_ID.test(f as string)).slice(0, 24) as string[] : [];
      settings.countries = { ...(settings.countries ?? {}), [code]: { intro: clean(c.intro, 6000), cover, visits: clean(c.visits, 200), places, films } };
    }
    await store.setSettings(settings);
    return json({ name: settings.journalName ?? '', projects: settings.projects ?? {}, pages: settings.countries ?? {} });
  }

  if (method === 'POST' && path === '/api/journey/proofread') {
    if (!proofread) return json({ error: 'The writing check is switched off until ANTHROPIC_API_KEY is set in Netlify.' }, 503);
    let body: any;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
    const pieces = Array.isArray(body?.pieces) ? body.pieces.slice(0, 120).map((p: unknown) => clean(p, 60000)) : null;
    if (!pieces) return json({ error: 'Bad request' }, 400);
    if (pieces.join('').length > 40000) return json({ error: 'That is a lot of writing at once. Check it in two parts.' }, 413);
    if (pieces.every((p: string) => !p)) return json({ pieces });
    try {
      const fixed = await proofread(pieces);
      if (!Array.isArray(fixed) || fixed.length !== pieces.length) throw new Error('shape');
      // Empty pieces stay empty, and anything that came back odd keeps Dakota's original.
      return json({ pieces: pieces.map((original: string, i: number) => (original && typeof fixed[i] === 'string' && fixed[i].trim() ? fixed[i] : original)) });
    } catch (error) {
      console.error('proofread', error);
      return json({ error: 'The writing check could not run right now. Your writing is unchanged.' }, 502);
    }
  }

  if (method === 'PUT' && path === '/api/journey/countries') {
    let body: any;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
    if (!Array.isArray(body?.codes)) return json({ error: 'Bad request' }, 400);
    const codes = [...new Set(body.codes.map((c: unknown) => String(c).toUpperCase()))] as string[];
    const unknown = codes.find((code) => !countryByCode.has(code));
    if (unknown) return json({ error: 'That country is outside the list.' }, 400);
    await store.setCountries(codes.sort());
    return json({ countries: await visited(store) });
  }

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
    const before = existing ? normalize(existing) : undefined;
    const photos: Photo[] = Array.isArray(body?.photos)
      ? body.photos.filter((p: any) => ID.test(p?.id) && p.w > 0 && p.h > 0).slice(0, MAX_PHOTOS_PER_ENTRY).map((p: any) => {
          const caption = clean(p.caption, 400);
          return { id: p.id, w: Math.round(p.w), h: Math.round(p.h), ...(caption ? { caption } : {}) };
        })
      : before?.photos ?? [];
    const title = clean(body?.title, 160), story = clean(body?.story, 60000);
    if (photos.length === 0 && !story) return json({ error: 'Add a photograph or some writing.' }, 400);
    const country = clean(body?.country ?? before?.country, 2).toUpperCase();
    if (country && !countryByCode.has(country)) return json({ error: 'That country is outside the list.' }, 400);
    const city = clean(body?.city ?? before?.city, 140);
    const films: string[] = Array.isArray(body?.films) ? [...new Set(body.films.map((f: unknown) => String(f)))].filter((f) => FILM_ID.test(f as string)).slice(0, 12) as string[] : before?.films ?? [];
    const cover = photos.some((p) => p.id === body?.cover) ? body.cover : photos[0]?.id ?? '';
    const status: Status = (body?.status ?? before?.status) === 'draft' ? 'draft' : 'published';
    const entry: Entry = {
      id: existing?.id ?? newId(), kind: photos.length ? 'photos' : 'writing', title, date, story, photos, created: existing?.created ?? Date.now(),
      country, city, place: [city, country ? countryByCode.get(country)!.name : ''].filter(Boolean).join(', '), status, cover, films,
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
