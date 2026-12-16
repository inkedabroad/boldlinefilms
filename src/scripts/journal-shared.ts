/** Small helpers shared by the Journal pages. */
export interface Photo { id: string; w: number; h: number; caption?: string; }
export interface Entry { id: string; kind: string; title: string; place: string; date: string; story: string; photos: Photo[]; country: string; city: string; status: string; cover: string; films: string[]; }
export interface Visited { code: string; name: string; }
export interface CountryPage { intro: string; cover: Photo | null; visits: string; places: Array<{ name: string; when: string }>; films: string[]; }
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const countryUrl = (name: string) => `/journal/${slugOf(name)}/`;
export const entryUrl = (id: string) => `/journal/entries/?entry=${id}`;
export interface FilmCard { id: string; title: string; subject: string; href: string; poster: string; country: string; }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2024-03-09" reads as "March 9, 2024", "2024-03" as "March 2024", "2024" as "2024". */
export function readableDate(date: string): string {
  const [y, m, d] = (date || '').split('-');
  if (!y) return '';
  if (!m) return y;
  const month = MONTHS[Number(m) - 1] ?? '';
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};
export const photoUrl = (id: string) => `/api/journey/photo/${id}`;
export const flagUrl = (code: string) => `/flags/${code.toLowerCase()}.webp`;
export const headingOf = (entry: Entry) => entry.title || entry.place || readableDate(entry.date) || (entry.photos.length ? 'Photographs' : 'Field note');
export const coverOf = (entry: Entry) => entry.photos.find((p) => p.id === entry.cover) ?? entry.photos[0];
export const excerpt = (story: string, words = 40) => { const all = story.split(/\s+/).filter(Boolean); return all.length > words ? `${all.slice(0, words).join(' ')}…` : all.join(' '); };

export async function loadJournal(): Promise<{ entries: Entry[]; countries: Visited[]; pages: Record<string, CountryPage> }> {
  const res = await fetch('/api/journey');
  if (!res.ok) throw new Error('Journal unavailable');
  const data = await res.json();
  return { entries: data.entries ?? [], countries: data.countries ?? [], pages: data.pages ?? {} };
}

/** One film as a poster card that opens the film in a new tab. */
export function filmCard(film: FilmCard): HTMLAnchorElement {
  const card = el('a', 'jfilm');
  card.href = film.href; card.target = '_blank'; card.rel = 'noopener noreferrer';
  if (film.poster) { const img = el('img'); img.src = film.poster; img.alt = ''; img.loading = 'lazy'; card.append(img); }
  card.append(el('strong', undefined, film.title), el('span', undefined, film.subject));
  return card;
}
