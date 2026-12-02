/**
 * Every project Dakota runs, his role in each and where it lives.
 * `line` is always Dakota's own wording. Leave it out until he supplies one.
 */
export interface Project { name: string; role: string; line?: string; href?: string; linkLabel?: string; note?: string; }

export const projects: Project[] = [
  { name: 'Life Beyond Ink', role: 'Creator, writer, director and editor', line: 'Inside the lives of the world’s most extraordinary tattoo artists.', href: 'https://lifebeyondinkseries.com', linkLabel: 'lifebeyondinkseries.com' },
  { name: 'Indigenous Revival', role: 'Creator, writer, director and editor', href: 'https://instagram.com/indigenousrevivalseries', linkLabel: '@indigenousrevivalseries' },
  { name: 'The Halls of Ink', role: 'Founder and creator', line: 'Find the world’s best tattoo artists.', note: 'Under construction' },
  { name: 'The Halls of Ink Foundation', role: 'Founder' },
  { name: 'Dr. Pickles USA', role: 'Director of Brand Development USA', href: 'https://drpickles.com/en-us?sca_ref=10916654.6E7I9MqFnhlG0VLD', linkLabel: 'drpickles.com' },
  { name: 'Tattooing', role: 'Tattoo artist', href: 'https://instagram.com/inkedabroadtattoo', linkLabel: '@inkedabroadtattoo' },
  { name: 'Inked Abroad Films', role: 'Filmmaker', href: '/portfolio/', linkLabel: 'Portfolio' },
];
