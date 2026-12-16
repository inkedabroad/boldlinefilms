import { getImage } from 'astro:assets';
import { allCountries } from './countries';
import { lifeBeyondInk, conventions, posterOf, watchUrl, type Film } from './films';

/** The section's starting name and description. Dakota can change the name on his desk, and the site follows. */
export const journal = {
  title: 'Along the Way',
  description: 'Photographs, encounters and observations from a life spent exploring the world.',
  mapTitle: 'The Journey So Far',
} as const;

/** The films an entry can link to, and the ones the map lists under a country. */
export const journalFilms: Film[] = [...lifeBeyondInk, ...conventions].filter((film) => watchUrl(film));

export interface FilmCard { id: string; title: string; subject: string; href: string; poster: string; country: string; }

const countryByName = new Map(allCountries.map((c) => [c.name.toLowerCase(), c.code]));
/** A film belongs to a country when its place in films.ts ends in that country's name. England, Scotland, Wales and Northern Ireland are the United Kingdom. */
function countryOf(film: Film): string {
  const last = (film.place ?? '').split(',').pop()!.trim().toLowerCase();
  if (['england', 'scotland', 'wales', 'northern ireland'].includes(last)) return 'GB';
  return countryByName.get(last) ?? '';
}

/** Small poster addresses and watch links, ready to hand to the pages' scripts. */
export async function filmCards(): Promise<FilmCard[]> {
  return Promise.all(journalFilms.map(async (film) => {
    const poster = posterOf(film);
    return {
      id: film.id, title: film.title, subject: film.subject, href: watchUrl(film)!, country: countryOf(film),
      poster: poster ? (await getImage({ src: poster, width: 360 })).src : '',
    };
  }));
}
