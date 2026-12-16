import { getImage } from 'astro:assets';
import { allCountries } from './countries';
import { lifeBeyondInk, conventions, posterOf, watchUrl, type Film } from './films';

/** The section's starting name and description. Dakota can change the name on his desk, and the site follows. */
export const journal = {
  title: 'Travels',
  description: 'A personal collection of places, people and experiences from around the world.',
  mapTitle: 'The Journey So Far',
  /** Dakota's words, shown on the Travels page under the description. */
  bio: 'As I travel the world I have found a fondness to capture memories through analogue film. For me it’s a tangible way to reminisce on my travels, and capture moments with more of an intent as you aren’t able to look at the photos you’ve taken until you’ve developed the film. I find that special, especially in a world that moves too fast with technology and the ability to take hundreds of photos on your smartphone while rarely looking back on any seems less passionate. When I get older I want to have that nostalgia of holding physical photos in my hand that I retrieve out of a dusty box to share with my loved ones one day just as my older generation of relatives have. Of course I won’t say I haven’t participated heavily in that act as well, but for me I enjoy the process of capturing memories nowadays in a more analogue form through photography and writing. A personal documentation of my life. For now it’s through the lens of my 1975 Nikon F2 that I stumbled upon in Tokyo.',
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
