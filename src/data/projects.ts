/**
 * Dakota's projects, in his order. These are the starting details.
 * Anything he changes on the private desk is saved on the site and takes over from what is written here.
 * `logo` names a file in src/assets/logos: Dakota's logo on a transparent background, shown until he uploads another on the desk.
 * A project with no `line` shows none until he writes one.
 */
export interface Social { label: string; url: string; }
export interface Project {
  id: string; title: string; category: string; line?: string; description?: string; role?: string;
  link?: string; linkLabel?: string; socials?: Social[]; video?: string;
  logo?: string; comingSoon?: boolean;
}

export const projectsIntro = 'An ongoing exploration of tattooing, art, culture and humanity.';

export const projects: Project[] = [
  { id: 'life-beyond-ink', title: 'Life Beyond Ink', category: 'Original film series', logo: 'life-beyond-ink',
    line: 'I travel the world uncovering the people, history and stories behind tattooing.', role: 'Creator, writer, director, executive producer, filmmaker and editor',
    link: 'https://lifebeyondinkseries.com', linkLabel: 'Explore Life Beyond Ink',
    socials: [{ label: 'Instagram', url: 'https://instagram.com/lifebeyondinkseries' }] },
  { id: 'indigenous-revival', title: 'Indigenous Revival', category: 'Film series', logo: 'indigenous-revival',
    line: 'I travel the world documenting ancestral tattoo traditions and the people keeping them alive.', role: 'Creator, writer and director',
    video: 'https://vimeo.com/1254355848/bb9e4709e7', socials: [{ label: 'Instagram', url: 'https://instagram.com/indigenousrevivalseries' }] },
  { id: 'halls-of-ink', title: 'The Halls of Ink Museum', category: 'Museum and archive', logo: 'halls-of-ink',
    line: 'A digital museum dedicated to documenting and preserving the art, history and culture of tattooing.', role: 'Founder and creator',
    link: 'https://hallsofinkarchives.com', linkLabel: 'Visit The Halls of Ink' },
  { id: 'tattoo-stories', title: 'Tattoo Stories', category: 'Short form series',
    line: 'Sitting down with people around the world to discover the good, the bad and the ridiculous stories behind their tattoos.', role: 'Creator and host',
    link: '/tattoo-stories/', linkLabel: 'Share your tattoo story' },
  { id: 'halls-of-ink-foundation', title: 'The Halls of Ink Foundation', category: 'Foundation', logo: 'halls-of-ink-foundation',
    line: 'Raising money for schools and programs in Indigenous communities where tattooing is integral to the culture, helping children reclaim and reconnect with their cultures.', role: 'Founder',
    link: 'https://hallsofinkarchives.com/foundation', linkLabel: 'Visit the Foundation' },
  { id: 'tattooing', title: 'Tattooing', category: 'Personal artistic practice',
    line: 'My personal artistic practice through drawing, painting and tattooing.', role: 'Tattoo artist',
    socials: [{ label: 'Instagram', url: 'https://instagram.com/inkedabroadtattoo' }] },
  { id: 'dr-pickles', title: 'Dr Pickles', category: 'Creative partnership', logo: 'dr-pickles',
    line: 'My ongoing creative work and collaboration with Dr Pickles.', role: 'Director of Brand Development USA',
    link: 'https://drpickles.com/en-us?sca_ref=10916654.6E7I9MqFnhlG0VLD', linkLabel: 'Visit Dr Pickles' },
  { id: 'tattoo-school', title: 'Tattoo School', category: 'Scripted comedy', comingSoon: true,
    line: 'An original scripted comedy exploring the absurd world of tattooing.' },
];
