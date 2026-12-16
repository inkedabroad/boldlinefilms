/** Dakota's link page. Copy and destinations come from the Halls of Ink page, word for word. */
export const socials = [
  { id: 'instagram', label: 'Instagram', href: 'https://instagram.com/inkedabroad', path: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.012-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z' },
  { id: 'youtube', label: 'YouTube', href: 'https://youtube.com/@Inkedabroad', path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' },
  { id: 'tiktok', label: 'TikTok', href: 'https://tiktok.com/@inkedabroad', path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
  { id: 'facebook', label: 'Facebook', href: 'https://facebook.com/inkedabroad', path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z' },
] as const;

export const artistBox = {
  href: 'https://drpickles.com/discount/INKEDABROAD?redirect=%2Fen-us%2Fproducts%2Finked-abroad-artist-box%3Fsca_ref%3D10916654.6E7I9MqFnhlG0VLD',
} as const;

export const drPickles = { code: 'INKEDABROAD', href: 'https://drpickles.com/en-us?sca_ref=10916654.6E7I9MqFnhlG0VLD' } as const;
export const ezTattoo = { href: 'https://eztattoosupply.com/inkedabroad' } as const;
export const murostar = { code: 'INKEDABROAD', href: 'https://www.murostar.com/?wsa=inkedabroad' } as const;

/** Shelf order and titles from the Halls page. `film` is the id in films.ts. */
export const shelf = [
  { film: 'paul-booth', title: 'Paul, The Prince of Dark Tattooing' },
  { film: 'kari-barba', title: 'The Woman Who Changed Tattooing' },
  { film: 'murray-brothers', title: 'Tattoos for the Grim Hearted' },
  { film: 'sergey-fedotov', title: 'The Rugged Ramblers' },
  { film: 'nordic-tattoo-moot', title: 'The Nordic Tattoo Moot' },
  { film: 'bucharest-convention', title: "Romania's Greatest Tattoo Show" },
  { film: 'gill-montie', title: 'Gill the Drill' },
  { film: 'mondial-du-tatouage', title: 'Mondial du Tatouage, The Last Show' },
  { film: 'amanda-graves', title: 'The Girl Behind the Glitter' },
] as const;

/**
 * The link page cards, in Dakota's order: him first, his projects second, commercial links last.
 * A card with no `href` shows its `tag` and stays untappable. Add a card when its destination exists.
 */
export interface LinkCard { title: string; line?: string; href?: string; tag?: string; lead?: boolean; }
export const cards: LinkCard[] = [
  { title: 'MY LIFE & WORK', line: 'My projects, travels, photography and journal.', href: '/', lead: true },
  { title: 'THE HALLS OF INK', line: "Find the world's best tattoo artists.", href: 'https://hallsofinkarchives.com' },
  { title: 'LIFE BEYOND INK', line: 'My film series', href: 'https://lifebeyondinkseries.com' },
  { title: 'TATTOO STORIES', line: 'Exploring humanity through tattooing.', href: '/tattoo-stories/' },
  { title: 'WORK WITH ME', line: 'Filmmaking and creative partnerships.', href: '/work-with-me/' },
  { title: 'MERCH & PRINTS', line: 'Artwork and personal collections.', tag: 'Coming soon' },
];

/**
 * Countries strip under the masthead on the link page: every country Dakota has been to (his list, 16 December 2026), A to Z.
 * Countries only, by Dakota's rule: the 195 recognized countries (193 United Nations members, Vatican City, Palestine) plus Kosovo and Taiwan.
 * England, Scotland, Wales and Northern Ireland count once, as United Kingdom.
 */
export const countries: string[] = [
  'Albania',
  'Andorra',
  'Australia',
  'Austria',
  'Bahamas',
  'Barbados',
  'Belgium',
  'Belize',
  'Bosnia and Herzegovina',
  'Brazil',
  'Bulgaria',
  'Canada',
  'China',
  'Colombia',
  'Costa Rica',
  'Croatia',
  'Dominican Republic',
  'Estonia',
  'France',
  'Germany',
  'Greece',
  'Hungary',
  'India',
  'Ireland',
  'Italy',
  'Japan',
  'Kosovo',
  'Latvia',
  'Liechtenstein',
  'Lithuania',
  'Luxembourg',
  'Malaysia',
  'Mexico',
  'Moldova',
  'Monaco',
  'Montenegro',
  'Morocco',
  'Netherlands',
  'New Zealand',
  'North Macedonia',
  'Panama',
  'Philippines',
  'Poland',
  'Portugal',
  'Romania',
  'Saint Kitts and Nevis',
  'Saint Lucia',
  'Serbia',
  'Slovakia',
  'Slovenia',
  'Spain',
  'Switzerland',
  'Taiwan',
  'Trinidad and Tobago',
  'Turkey',
  'United Kingdom',
  'United States',
  'Vatican City',
];
