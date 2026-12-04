/**
 * Dakota's outreach kit: the pages he shares and the email and DM he sends.
 * [Name], [Convention] and [Year] are filled in on the kit page. [Convention] stands for the business being pitched in every kit.
 * Wording changes go here once Dakota approves them.
 */
import { offers } from './offers';

const privatePage = (prefix: string) => `/menu/${offers.find((offer) => offer.slug.startsWith(prefix))?.slug}/`;

export interface Kit {
  id: string; label: string;
  /** Word used on the form for the business being pitched. */
  target: string;
  links: { label: string; note: string; path: string }[];
  subject: string; email: string; dm: string;
}

export const kits: Kit[] = [
  {
    id: 'conventions', label: 'Conventions', target: 'Convention name',
    links: [
      { label: 'Public page', note: 'Packages and films. Share first.', path: '/work-with-me/#conventions' },
      { label: 'Private page with prices', note: 'Send after they show interest.', path: privatePage('conventions') },
    ],
    subject: 'Filming [Convention] [Year]',
    email: `Hi [Name],

I'm Dakota Weik, a tattoo ethnographer and filmmaker. I travel the world filming tattooing, and I make special films for conventions. I spend the entire weekend there capturing the energy, the heart and the culture of the convention.

I would love to film [Convention]. I film all three days and share the footage with you, and I create a promo and a mini skit before the event, story posts leading up, a cinematic recap, and a reflection video on the artists afterward. I also host and MC, and I have been the MC for Lugano Royal.

You can see my convention films here, including Mondial du Tatouage, Bucharest and Belfast:
[Link]

Are you open to a short call this week or next?

Dakota Weik
Inked Abroad
info@inkedabroad.com`,
    dm: `Hey [Name], I'm Dakota, a tattoo ethnographer and filmmaker. I make films for conventions and I would love to film [Convention]. I capture all three days, share the footage with you, and create promos before and a cinematic recap after. I also host and MC. Here are my convention films: [Link]. Open to a quick call?`,
  },
  {
    id: 'studios', label: 'Studios', target: 'Studio name',
    links: [
      { label: 'Public page', note: 'The package. Share first.', path: '/work-with-me/#studios' },
      { label: 'Private page with prices', note: 'Send after they show interest.', path: privatePage('tattoo-shops') },
    ],
    subject: 'Filming [Convention]',
    email: `Hi [Name],

I'm Dakota Weik, a tattoo ethnographer and filmmaker. I travel the world filming tattooing, and I film studios.

I would love to film [Convention]. I capture the whole studio and make a cinematic video of the shop, an interview with each artist and their style, the founder's story, photos and carousels. I also make a collaboration post with my Inked Abroad page talking about the shop, with my narration over top.

I film, edit and deliver all social content to you for a full month's worth of promo, and I help with social media strategy after so you know how to promote yourselves.

You can see the package here:
[Link]

Are you open to a short call this week or next?

Dakota Weik
Inked Abroad
info@inkedabroad.com`,
    dm: `Hey [Name], I'm Dakota, a tattoo ethnographer and filmmaker. I film studios and I would love to film [Convention]. I capture the whole shop, interview each artist, film the founder's story, and deliver a full month's worth of social content, plus a collaboration post with my Inked Abroad page. Here is the package: [Link]. Open to a quick call?`,
  },
];
