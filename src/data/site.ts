/** Site wide facts. One source of truth for every page. */
export const site = {
  name: 'Dakota Weik',
  roles: ['Tattoo Ethnographer', 'Filmmaker'],
  studio: 'Inked Abroad',
  city: 'Philadelphia, Pennsylvania',
  email: 'info@inkedabroad.com',
  tagline: 'Documenting the tattoo world through cinematic storytelling.',
  url: 'https://inkedabroadfilm.com',
} as const;

export const nav = [
  { href: '/projects/', label: 'Projects' },
  { href: '/tattoo-stories/', label: 'Tattoo Stories' },
  { href: '/writing/', label: 'Writing' },
  { href: '/photos/', label: 'Photos' },
  { href: '/portfolio/', label: 'Portfolio' },
  { href: '/about/', label: 'About' },
  { href: '/work-with-me/', label: 'Work With Me' },
  { href: '/contact/', label: 'Contact' },
] as const;
