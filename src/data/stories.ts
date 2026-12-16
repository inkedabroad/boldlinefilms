/**
 * The tattoo story series. The name is undecided, so every public word lives here
 * and can change in one place. Landing copy comes from the brief Dakota sent on December 16, 2026.
 * Cities and dates appear only when Dakota announces them.
 */
export const series = {
  name: 'Tattoo Stories',
  eyebrow: 'An Inked Abroad Original',
  headline: 'Every tattoo has a story.',
  intro: [
    'I’m traveling the world, sitting down with people and discovering the stories behind their tattoos.',
    'The meaningful ones. The hilarious ones. The questionable ones.',
    'Whatever your story is, I’d love to hear it.',
  ],
  city: { label: 'First city', name: 'Philadelphia, USA', target: 15 },
  elsewhere: { title: 'Not in Philadelphia?', line: 'Submit your story from anywhere in the world. I may be coming to your city next.' },
  button: 'Share your tattoo story',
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
