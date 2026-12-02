/**
 * Private pages Dakota emails to people after they inquire.
 * Each has its own menu of services. Nothing on the public site links here,
 * and search engines are told to skip them.
 *
 * Every `name` and `detail` is Dakota's own wording. Add an item only when he supplies it.
 * A page goes live once its menu has at least one item.
 */
export interface MenuItem { name: string; detail?: string; }
export interface Stat { place: string; followers: string; views: string; }
export interface Offer { slug: string; title: string; intro?: string; items: MenuItem[]; notes?: string[]; reach?: { total: string; views: string; stats: Stat[] }; }

export const offers: Offer[] = [
  { slug: 'tattoo-shops-ee8a909e', title: 'Tattoo Shops', items: [] },
  { slug: 'conventions-272f92c7', title: 'Conventions', items: [] },
  {
    slug: 'local-business-36cdc4ab', title: 'Local Business',
    // From Dakota's local business brief, December 2026.
    items: [
      { name: 'New Product Spotlight', detail: 'Short video. High energy promo highlighting a new or seasonal item.' },
      { name: 'Meet the Owner', detail: 'Short video. Story driven piece putting a face to the business to build local trust.' },
      { name: 'Setting and Vibe', detail: 'Short video. Cinematic showcase of the space and atmosphere with narration.' },
      { name: 'Best Menu Items', detail: 'Short video. Fast paced highlight of top selling dishes and drinks.' },
      { name: '20 Edited Photos', detail: 'Color graded stills for your website, menu, Google Business Profile and press.' },
      { name: '4 Ready to Post Carousels', detail: 'Swipeable photo sets curated from the shoot.' },
      { name: 'Content and Social Media Strategy', detail: 'A playbook covering posting cadence, hooks, captions and how to keep momentum after the shoot.' },
    ],
    notes: [
      'One half day shoot, 4 to 5 hours, covering video, interview and narration audio, and photography.',
      'Videos run 15 to 60 seconds, formatted for Instagram Reels, TikTok, Facebook Reels and YouTube Shorts.',
      'One round of minor revisions.',
      '7 to 10 day turnaround.',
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
