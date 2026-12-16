/**
 * Every project Dakota runs, his role in each and where it lives.
 * `logo` names a file in src/assets/logos. `logoOn: 'ink'` sets a light logo on a dark plate; 'print' frames a square image.
 * `line` is always Dakota's own wording. Leave it out until he supplies one.
 */
export interface Project { name: string; logo?: string; logoOn?: 'ink' | 'print'; role: string; line?: string; href?: string; linkLabel?: string; note?: string; }

export const projects: Project[] = [
  { name: 'Life Beyond Ink', logo: 'life-beyond-ink', logoOn: 'ink', role: 'Creator, writer, director and editor', line: 'Inside the lives of the world’s most extraordinary tattoo artists.', href: 'https://lifebeyondinkseries.com', linkLabel: 'lifebeyondinkseries.com' },
  { name: 'Indigenous Revival', logo: 'indigenous-revival', logoOn: 'print', role: 'Creator, writer and director', href: 'https://instagram.com/indigenousrevivalseries', linkLabel: '@indigenousrevivalseries' },
  { name: 'Tattoo Stories', role: 'Creator and host', line: 'Sitting down with people around the world to hear the good, the bad and the ridiculous stories behind their tattoos.', href: '/tattoo-stories/', linkLabel: 'Share your tattoo story' },
  { name: 'The Halls of Ink', logo: 'halls-of-ink', role: 'Founder and creator', line: 'Find the world’s best tattoo artists.', href: 'https://hallsofinkarchives.com', linkLabel: 'hallsofinkarchives.com' },
  { name: 'The Halls of Ink Foundation', logo: 'halls-of-ink-foundation', role: 'Founder' },
  { name: 'Dr. Pickles USA', role: 'Director of Brand Development USA', href: 'https://drpickles.com/en-us?sca_ref=10916654.6E7I9MqFnhlG0VLD', linkLabel: 'drpickles.com' },
  { name: 'Tattooing', role: 'Tattoo artist', href: 'https://instagram.com/inkedabroadtattoo', linkLabel: '@inkedabroadtattoo' },
  { name: 'Inked Abroad Films', role: 'Filmmaker', href: '/portfolio/', linkLabel: 'Portfolio' },
];
