/**
 * The three tabs on the Work With Me page.
 * `lede` and `includes` are Dakota's own wording. Leave them empty until he supplies the package.
 * No prices here: prices live only on the private menu pages.
 */
export interface Lane { id: string; label: string; lede?: string; packageName?: string; includes: string[]; }

export const lanes: Lane[] = [
  { id: 'conventions', label: 'Conventions', lede: 'I make special films for conventions. I spend the entire weekend there capturing the energy, the heart and the culture of the convention.', includes: [] },
  { id: 'studios', label: 'Studios', includes: [] },
  { id: 'freelance', label: 'Other Freelance Work', includes: [] },
];
