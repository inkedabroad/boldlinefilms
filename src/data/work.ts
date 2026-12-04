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
  {
    id: 'studios', label: 'Studios',
    // Dakota's wording, December 4, 2026.
    packages: [{ name: 'Studio Package', lede: "I film, edit and deliver all social content to you for a full month's worth of promo.", includes: [
      "I'll capture the whole studio",
      'A cinematic video of the shop',
      'Interview with each artist and their style for social media, 4 max',
      'A collaboration post with my Inked Abroad page talking about the shop, with my narration over top',
      "Film the founder's story clip",
      '10 photos for the shop to post',
      '4 carousels',
      'Help the shop create a style for their page',
      'Help with social media strategy after, so you know how to promote yourselves afterward',
    ] }],
  },
  { id: 'freelance', label: 'Other Freelance Work', packages: [] },
];
