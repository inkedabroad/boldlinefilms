/**
 * Private pages Dakota emails to people after they inquire.
 * Each has its own menu of services. Nothing on the public site links here,
 * and search engines are told to skip them.
 *
 * Every `name` and `detail` is Dakota's own wording. Add an item only when he supplies it.
 * A page goes live once it has at least one menu item or package.
 * Prices appear only on these private pages, never on the public site.
 */
export interface MenuItem { name: string; detail?: string; }
export interface Stat { place: string; followers: string; views: string; }
export interface Package { name: string; price?: string; lede?: string; includes: string[]; }
export interface Offer { slug: string; title: string; intro?: string; items: MenuItem[]; packages?: Package[]; /** Let the client tick more than one package. */ multi?: boolean; notes?: string[]; reach?: { total: string; views: string; stats: Stat[] }; }

export const offers: Offer[] = [
  {
    slug: 'tattoo-shops-ee8a909e', title: 'Studios', items: [],
    // Dakota's wording and prices, December 4, 2026.
    packages: [{ name: 'Studio Package', price: '$1,500', lede: "I film, edit and deliver all social content to you for a full month's worth of promo.", includes: [
      "I'll capture the whole studio",
      'A cinematic video of the shop',
      'Interview with each artist and their style for social media, 4 max, $250 for each extra',
      'A collaboration post with my Inked Abroad page talking about the shop, with my narration over top',
      "Film the founder's story clip",
      '10 photos for the shop to post',
      '4 carousels',
      'Help the shop create a style for their page',
      'Help with social media strategy after, so you know how to promote yourselves afterward',
    ] }],
  },
  {
    slug: 'conventions-272f92c7', title: 'Conventions', items: [], multi: true,
    // Dakota's wording and prices, December 4, 2026.
    packages: [
      { name: 'Host and MC', price: '$2,500', lede: 'I can host and MC the event. I have been the MC for Lugano Royal before.', includes: [] },
      {
        name: 'Film Package', price: '$6,500',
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
    slug: 'local-business-36cdc4ab', title: 'Local Business',
    // From Dakota's local business brief, December 2026.
    items: [],
    packages: [
      {
        name: 'Starter Pack', price: '$750',
        includes: ['2 hour shoot', '2 short videos', '10 edited photos'],
      },
      {
        name: 'Introductory Package', price: '$1,500',
        includes: [
          'Half day shoot, 4 to 5 hours, covering video, interview and narration audio, and photography',
          '4 short videos, 15 to 60 seconds, formatted for Instagram Reels, TikTok, Facebook Reels and YouTube Shorts: New Product Spotlight, Meet the Owner, Setting and Vibe with narration, Best Menu Items',
          '20 edited photos, color graded for your website, menu, Google Business Profile and press',
          '4 ready to post carousels',
          'Content and social media strategy',
          'One round of minor revisions',
          '7 to 10 day turnaround',
        ],
      },
    ],
    reach: {
      total: '2.23M+ followers', views: '20.5M+ views in the last 90 days',
      stats: [
        { place: 'Instagram', followers: '631K followers', views: '10M views in 90 days' },
        { place: 'TikTok', followers: '940K followers', views: '3.9M views in 90 days' },
        { place: 'Facebook', followers: '507K followers', views: '4.3M views in 90 days' },
        { place: 'YouTube', followers: '148K subscribers', views: '28.8M views all time' },
        { place: 'Life Beyond Ink on Instagram', followers: '6,520 followers', views: '2.3M views in 90 days' },
      ],
    },
  },
];

/** The equipment Dakota films with, in his words. Shown on every private page once filled in. */
export const equipment: string[] = [];
