import { APP_NAME } from '@shared/constants';

// Every string of the landing sections. The line, the lists of what each side gets, the core
// functionality and the bolt-ons are the words of docs/18-dna.md. Checked against
// docs/16-copy-rules.md and the no-ai-slop skill.

const SHORT_NAME = APP_NAME.split(' ')[0];

export const copy = {
  // 1. What it is (18-dna, section 1).
  line: 'Enabling brands to connect with their real communities through creators.',
  bridge: {
    alt: 'Brands reach their real communities through creators. Creator Intelligence sits between them.',
    brands: 'Brands',
    ring: ['Creator', 'Intelligence'],
    creators: 'Creators',
    communities: 'Real communities',
  },
  values: ['Authenticity', 'Transparency', 'Real Engagement', 'Real Results'],

  // 2. What each side gets (18-dna, section 2, word for word).
  sidesTitle: 'What each side gets',
  sides: {
    brands: {
      title: 'Brands',
      gets: ['Access to real communities', 'Try before you buy', '50 for the price of one', 'Based on data, not opinions'],
    },
    creators: {
      title: 'Creators',
      gets: ['Education', 'Recurring revenue', 'Speed', 'Control', 'Less revisions', 'Access to trending ideas and templates'],
    },
    management: {
      title: 'Management',
      gets: ['Value added for their talent', 'Less input and effort', 'Visibility of new brands in the market'],
    },
  },

  // 3. Authority (18-dna, section 3).
  authority: {
    title: 'Authority',
    claim: 'Followers are not reach.',
    question: 'How relevant is this creator, really?',
    profiles: 'Example profiles',
    profile: 'Example profile',
    followers: 'Followers',
    chartLabel: 'Two example profiles: followers against Authority',
  },

  // 4. The demo film.
  film: {
    title: 'See it work',
    chapters: 'Chapters',
    label: 'Product walkthrough',
    pending: 'Recording in progress',
    play: 'Play',
    pause: 'Pause',
    unmute: 'Turn sound on',
    mute: 'Turn sound off',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    seek: 'Position in the film',
    // Working titles, shown until the recording brings its own.
    workingChapters: [
      'The brief',
      'The match',
      'The offer',
      'The inbox',
      'The counter',
      'The content plan',
      'Try before you buy',
      'The booking',
      'The studio',
      "The creator's view",
    ],
  },

  // 5. How it works (18-dna, sections 3 and 4).
  how: {
    title: 'How it works',
    core: [
      { key: 'metrics', title: 'Metrics and trends', who: 'Brands', marks: ['Followers', 'Engagement', 'Authority'] },
      { key: 'admin', title: 'Admin automation', who: 'Brands, management', marks: ['Briefs', 'Invoicing'] },
      { key: 'templates', title: 'Recommended templates', who: 'Creators', marks: ['Templates', 'Posting times'] },
    ],
    boltOn: 'Bolt-on extras',
    extras: [
      { key: 'ugc', title: 'AI UGC', who: 'For creators', note: null },
      { key: 'influencers', title: 'AI influencers', who: 'For restricted brands', note: 'Alcohol, gambling and the like.' },
    ],
  },

  // 6. Generated clips.
  clips: {
    title: 'From the studio',
    all: 'See all in the studio',
    play: (creator: string, brand: string | null) => (brand ? `Play the clip of ${creator} for ${brand}` : `Play the clip of ${creator}`),
    pause: (creator: string, brand: string | null) => (brand ? `Pause the clip of ${creator} for ${brand}` : `Pause the clip of ${creator}`),
  },

  // 7. Closing.
  closing: {
    title: 'Try it',
    brand: 'Write a brief',
    manager: 'Open the inbox',
    creator: 'See my offers',
    lockup: `${SHORT_NAME} × Hackstage`,
    note: 'Example data. Fictional profiles.',
    credits: 'Film sources',
    creditsTitle: 'What the film used',
  },
} as const;
