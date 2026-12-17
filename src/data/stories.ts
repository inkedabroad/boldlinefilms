/**
 * Tattooed Humans, Dakota's sit down tattoo story series (named December 16, 2026; first called Tattoo Stories).
 * Every public word lives here and can change in one place. Copy comes from the brief Dakota sent that day.
 * Cities and dates appear only when Dakota announces them.
 */
export const series = {
  name: 'Tattooed Humans',
  eyebrow: 'An Inked Abroad Original',
  tagline: 'An exploration of humanity through tattooing.',
  headline: 'Let’s sit down.',
  intro: [
    'I’m traveling the world, sitting down with people and discovering the stories behind their tattoos.',
    'The beautiful ones. The meaningful ones. The terrible ones. The ones that seemed like a good idea at the time.',
    'I want to hear your story, get to know you and learn a little about the life you’ve lived.',
  ],
  short: 'Sitting down with people around the world to discover the good, the bad and the ridiculous stories behind their tattoos.',
  city: { label: 'Where it begins', name: 'Philadelphia, USA', line: 'I’m looking for 15 people to join me for the first conversations.' },
  elsewhere: { title: 'Somewhere else in the world?', line: 'Wherever you’re from, I’d love to hear from you. Submit your story and we might meet when I’m in your city.', button: 'Join the worldwide waiting list' },
  button: 'Share Your Story',
  /** What happens after someone sends their story. */
  steps: [
    ['Share your story', 'Tell me a little about yourself and your tattoo.'],
    ['Let’s connect', 'I’ll personally review your submission and reach out if I’d like to hear more.'],
    ['Meet somewhere', 'We’ll sit down over coffee, food or wherever we feel comfortable and have a conversation.'],
    ['Share it with the world', 'With your permission, our conversation becomes part of Tattooed Humans.'],
  ],
  thanks: {
    title: 'Thank you for sharing your story.',
    lines: [
      'I’ll personally review your submission. If I’m interested in meeting you, you’ll receive an email with the next steps.',
      'If I’m not currently filming in your city, your story may be considered for a future visit.',
    ],
  },
} as const;

/** Every stage an application can be in. Dakota moves people between them by hand. */
export const statuses = [
  ['new', 'New submission'], ['review', 'Under review'], ['photos-requested', 'Photographs requested'],
  ['photos-received', 'Photographs received'], ['shortlisted', 'Shortlisted'], ['accepted', 'Accepted'],
  ['scheduled', 'Scheduled'], ['filmed', 'Filmed'], ['published', 'Published'],
  ['hold', 'On hold'], ['declined', 'Declined'], ['withdrawn', 'Withdrawn'],
] as const;
