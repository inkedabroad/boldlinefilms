/** Site wide facts. One source of truth for every page. */
export const site = {
  name: 'Dakota Weik',
  roles: ['Tattoo Ethnographer', 'Filmmaker'],
  studio: 'Inked Abroad',
  city: 'Philadelphia, Pennsylvania',
  email: 'info@inkedabroad.com',
  tagline: 'A wandering obsession with tattooing',
  url: 'https://inkedabroadfilm.com',
} as const;

export const nav = [
  { href: '/projects/', label: 'Projects' },
  { href: '/journal/', label: 'Travels' },
  { href: '/portfolio/', label: 'Portfolio' },
  { href: '/about/', label: 'About' },
  { href: '/contact/', label: 'Contact' },
] as const;
