// Copy for the Club Diary, in all its layouts. Every fact here is from the club's own papers: the "CLS HISTORY"
// document, the LitRapture '26 report, Crescent Line issue 33, and the dates and signs in the club's photos. Never invent
// club facts here; what they do not cover stays out, or [bracketed] (PH) where a page can't do without it.
// "Crescent Literary Society", the tagline and the four club names live in their components or content/clubs/index.ts.
//
// The story has one red thread, and it is a real one (Thread.tsx draws it, a little with every scroll): it starts in 2006,
// ties a big day together, snags on a word, runs through the four clubs, and stops, loose, on the reader's page. The
// narrator's lines (`say`, and most titles) read on from page to page as one short text, so change one with its neighbours.

/** Wrap a missing fact: "[the founding story]". */
export const PH = (what: string) => `[${what}]`;

/**
 * The club's own photos, from its shared Drive, cropped into public/diary as <name>-<width>.{avif,webp}.
 * `ratio`: width over height. `full`: shown large, so it comes in bigger sizes. The courtyard is one picture, split at the spine.
 */
export const DIARY_PHOTOS = {
  "courtyard-l": { ratio: 0.771, full: true, alt: "LitRapture 2023: a crowd packed between the pillars of the campus courtyard, seen from the floor above" },
  "courtyard-r": { ratio: 0.771, full: true, alt: "" }, // the other half of the same photo
  meraki: { ratio: 0.805, full: false, alt: "The cover of Meraki, the Writers Inc. magazine, July 2024" },
  write: { ratio: 0.769, full: false, alt: "A student holding a page they have just filled with handwriting" },
  yarn: { ratio: 1.333, full: false, alt: "A hand-painted sign: Featuring Spin a Yarn 2.0, LitRapture 26" },
  quizroom: { ratio: 1.667, full: false, alt: "A quiz about to start, the screen reading Les Quizerables" },
  ask: { ratio: 0.833, full: false, alt: "Three students at the quiz, one holding a Wanted poster above their head" },
  quiz2: { ratio: 0.926, full: false, alt: "Three students at their desks, stuck on a question" },
  moot: { ratio: 1.5, full: true, alt: "A debate in the wood-panelled moot court, the teams facing each other" },
  argue: { ratio: 1.071, full: false, alt: "A student speaking into a microphone from their notes" },
  popcorn: { ratio: 1.5, full: false, alt: "A student performing beside a golden gauntlet, in front of a blackboard that says Improv" },
  board: { ratio: 1.519, full: false, alt: "A blackboard: The Crescent Literary Society presents For the People, Of the People" },
  raised: { ratio: 1.481, full: false, alt: "Students with their hands up in a brick classroom" },
  auditions: { ratio: 1.44, full: false, alt: "Four members on a bench, listening to a student audition in front of a blackboard" },
  second: { ratio: 1.778, full: false, alt: "Members sitting on the campus steps around someone speaking" },
  plant: { ratio: 0.804, full: false, alt: "A student speaking into a microphone on the campus steps" },
  hall: { ratio: 1.54, full: true, alt: "A full hall facing a yellow stage, a red carpet running down the middle" },
  quiz26: { ratio: 1.333, full: false, alt: "A packed quiz room" },
  debate26: { ratio: 1.333, full: false, alt: "Debaters at a table, going over their notes" },
  everyone: { ratio: 1.985, full: true, alt: "Everyone on stage together at the end of LitRapture '26" },
  aud26: { ratio: 1.515, full: false, alt: "New students at their desks, writing" },
} as const;
export type DiaryPhoto = keyof typeof DIARY_PHOTOS;

export const PLACEHOLDER = {
  // Interface lines in the club's voice (replaceable, not facts)
  scrollHint: "Keep scrolling, the diary turns itself",
  /** The top bar's one-liner, one per beat (see BEAT_NAMES in beats.ts). */
  topBar: [
    "2006. The thread starts here.",
    "Twelve years go by in a flick.",
    "18 February 2023. Everyone, together.",
    "Every year, new hands.",
    "October 2025. It snags on a word.",
    "14 February 2026. Twenty years of thread.",
    "It runs through four clubs.",
    "The loose end is yours.",
    "With Inclusion comes Strength.",
  ],
  progress: (pct: number) => `${pct}% of the diary read`,

  // 1: the cover opens on 2006, and the thread starts
  first: {
    label: "Page one",
    aside: "2006",
    say: "Every story has a thread. Follow ours.",
    title: "It started with a blank book",
    body: "The Crescent Literary Society was established in 2006 under its founding faculty coordinator, Dr. P. Rathna. It was one of the earliest clubs under ISTD-C, which was set up that same year.",
    whoTitle: "A few people held the first end:",
    who: ["Reporters", "A Debate Head", "A Literary Head"],
    why: "Their plan was to help students write, and along the way to lead, to create, and to speak to one another.",
    next: "then the pages started turning",
  },

  // 2: the years riffle past, and the book falls open at 2018 and 2020
  years: {
    passing: ["2008", "2010", "2013", "2016"],
    magazine: {
      year: "2018",
      title: "The writing found pages of its own",
      body: "The Writers Inc. arrives: a student magazine where members publish their own work.",
      caption: "Meraki, July 2024",
    },
    four: {
      year: "2020",
      title: "Then it picked up two more clubs",
      body: "Improv and the Quizzers' Circuit begin. By that year's orientation there are four clubs to introduce:",
      note: "their pages are at the back",
    },
  },

  // 3: one slow turn, the one photo across both pages, and what went on in the rooms
  courtyard: {
    label: "LitRapture 2023",
    say: "One day in 2023 it tied us all together,",
    title: "and people came.",
    date: "18 February 2023",
    body: "LitRapture: debates, a quiz, a writing room, dance, and a band in the middle of it all.",
    quiz: "One room had a quiz called Les Quizerables.",
    debate: "Another had a debate, in the School of Law's moot court.",
  },

  // 4: 2024 and 2025
  hands: {
    label: "New hands",
    year: "2024",
    title: "But a thread only lasts if someone new takes hold",
    board: "For the People, Of the People, August 2024",
    auditions: "Auditions, September 2024",
    year2: "2025",
    say: "So every year, somebody does.",
    second: "On the steps, early 2025",
    plant: "Plant a Thought, August 2025",
    served: { date: "28 September 2025", body: "Some days we put the pens down. We helped serve meals at the Rajiv Gandhi Government Hospital, with the Oruma Charitable Trust." },
  },

  // 5: the page that lifts, falls back, and then turns
  unapologetic: {
    label: "Unapologetic",
    aside: "October 2025",
    say: "Once, it snagged on a word.",
    struck: "Sorry, but",
    title: "Unapologetic.",
    body: "For ten days in October the Writers' Guild asked its members to write, truthfully and fearlessly, about being a woman today. More than 38 pieces were published.",
    pieces: ["From Silence to Strength", "The Fire Beneath the Blanket", "Already Empowered", "Writing Your Own Story"],
    piecesNote: "four of them",
    free: "Then it pulled free.",
    quoteBefore: "“Sometimes, just to say, ‘this is who I am’ is the",
    quoteMark: "bravest",
    quoteAfter: "thing you can do.”",
    quoteBy: "one of the writers",
  },

  // 6: LitRapture '26, everyone in it, and the ones who came after
  twenty: {
    label: "Twenty years",
    date: "14 February 2026",
    title: "Twenty years in, it is still going",
    caption: "LitRapture '26",
    body: "Colleges came to write, quiz, debate and improvise. The writer and film critic Sudhir Srinivasan came to talk about how we read a story.",
    rooms: "The writing room was called Spin a Yarn. Improv had popcorn and a golden gauntlet.",
    after: "Look how many hands are holding it now",
    next: "And that October, the next ones sat down to write.",
    auditions: "Auditions, 5 October 2026",
  },

  // 7: the four clubs, in words only, a page each, in the fixed order of content/clubs. What they do is from content/clubs too.
  clubs: {
    label: "Four clubs",
    verbs: ["Write.", "Ask.", "Argue.", "Make it up."],
    say: [
      "Today it runs through four clubs. Here it turns to ink.",
      "Here it gets curious.",
      "Here it pulls back.",
      "And here, nobody knows where it is going.",
    ],
    about: [
      "Short stories go up in Writer's Nook, essays in Obverse. And every week, one phrase gets picked apart: where it comes from and what it really means.",
      "One question a week, wrapped in a poster. Polls with no right answer. Live quiz nights on music, nostalgia and Bollywood.",
      "A new motion every other Monday. Your case in one line. And a wheel that picks your topic and your side, whether you like it or not.",
      "The first rule is to take what your partner gives you and build on it. Scenes, games, chains of one-line moves, and no script.",
    ],
    /** One line per club, for the Sub Clubs page. */
    lines: ["Creative writing and the written word", "Knowledge, trivia and discovery", "Public speaking, argument and critical thinking", "Spontaneous, creative performance"],
  },

  // 8: the last page is the reader's
  yours: {
    label: "Next page",
    title: "This end is yours",
    body: "The thread stops here because the next page isn't written yet. Bring a poem, a question, an argument, or nothing at all.",
    sign: "your name here",
    join: "Join the society",
  },

  // 9: twenty years turn back at once, the cover shuts, and the thread ties it
  close: "With Inclusion comes Strength",
  keepScrolling: "keep scrolling",
} as const;
