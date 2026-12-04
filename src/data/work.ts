/**
 * The three tabs on the Work With Me page.
 * `lede` and `includes` are Dakota's own wording. Leave them empty until he supplies the package.
 * No prices here: prices live only on the private menu pages.
 */
export interface LanePackage { name: string; lede?: string; includes: string[]; }
export interface Lane { id: string; label: string; lede?: string; packages: LanePackage[]; }

export const lanes: Lane[] = [
  {
    id: 'conventions', label: 'Conventions',
    lede: 'I make special films for conventions. I spend the entire weekend there capturing the energy, the heart and the culture of the convention.',
    // Dakota's wording, December 4, 2026.
    packages: [
      { name: 'Host and MC', lede: 'I can host and MC the event. I have been the MC for Lugano Royal before.', includes: [] },
      {
        name: 'Film Package',
        includes: [
          'Film all three days, capture your content for you and share the footage with you',
          'One promo about the event beforehand',
          'A mini skit about the event beforehand',
          'A post reflection video on the artists there and my experience',
          'A cinematic recap of my time there',
          'Story posts leading up',
          'Flights and hotel on top',
        ],
      },
    ],
  },
  { id: 'studios', label: 'Studios', packages: [] },
  { id: 'freelance', label: 'Other Freelance Work', packages: [] },
];
