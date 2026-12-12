// Copy for the Club Diary, in all its layouts. Club facts come from the club's "CLS HISTORY" document.
// Whatever it does not cover stays [bracketed] on screen as a stand-in; never invent club facts here.
// "Crescent Literary Society", the tagline and the four club names live in their components or content/clubs/index.ts.

/** Wrap a missing fact: "[the founding story]". */
export const PH = (what: string) => `[${what}]`;

export const PLACEHOLDER = {
  // Interface lines in the club's voice (replaceable, not facts)
  scrollHint: "Keep scrolling, the diary turns itself",
  /** The top bar's one-liner, one per beat (1 Founding … 6 Close). */
  topBar: [
    "Opened in 2006. Still being written.",
    "Some years were louder than others.",
    "Four clubs, one notebook.",
    "Evidence, pinned to the pages.",
    "Written by members, signed in ink.",
    "With Inclusion comes Strength.",
  ],
  progress: (pct: number) => `${pct}% of the diary read`,

  /** The six beats' readable text (phones show it under the book; the book's own pages are too small to read there). */
  beats: [
    { eyebrow: "The club, since 2006", title: "Founded 2006", body: "The Crescent Literary Society was established in 2006 under its founding faculty coordinator, Dr. P. Rathna. It was one of the earliest clubs formed under ISTD-C, set up that same year. Its aim was to nurture students' literary abilities while fostering leadership, creative expression and interpersonal communication. At first the club was made up of reporters, a Debate Head and a Literary Head." },
    { eyebrow: "Evolution", title: "Year by year", body: "2018 brought The Writers Inc. student magazine, and 2020 the Order of Improv and Quizzers' Circuit. The Society kept growing, adding festivals and events for members and others. Its milestones include Meraki, its biannual magazine; Crescent Line, the Dean of Student Affairs' monthly newsletter; the publication of Unapologetic; and its 20th anniversary celebrations." },
    { eyebrow: "The four clubs", title: "Four clubs, one society", body: "Writers' Guild, Quizzers' Circuit, House of Debaters and Order of Improv. Each has its own page." },
    { eyebrow: "Events", title: "Pinned to the pages", body: "LitFest welcomes freshers, LitRapture is our inter-collegiate festival, Minerva is a virtual literary festival and Last Word Standing is an inter-departmental debate." },
    { eyebrow: "Member writing", title: "In their own words", body: "Since 2018, members have published their work in The Writers Inc., the student magazine." },
    { eyebrow: "Close", title: "With Inclusion comes Strength", body: "" },
  ],
  readPiece: "Read the whole piece",

  // Beat 1 — Founding, 2006
  entry1: { label: "Entry 01", aside: "The club, since 2006" },
  founding: {
    penNote: "where it began",
    title: "A literary society",
    body: "The Crescent Literary Society was established in 2006 under its founding faculty coordinator, Dr. P. Rathna. It was one of the earliest clubs formed under ISTD-C, set up that same year.",
    margin: "est. 2006",
  },

  founding2: {
    body: "Its aim was to nurture students' literary abilities while fostering leadership, creative expression and interpersonal communication. At first the club was made up of reporters, a Debate Head and a Literary Head.",
  },

  // Beat 2 — Evolution
  entry2: { label: "Entry 02", aside: "Year by year" },
  evolution: {
    body: "The Society kept growing, adding festivals and events for members and others. Its milestones include Meraki, its biannual magazine; Crescent Line, the Dean of Student Affairs' monthly newsletter; and the publication of Unapologetic.",
    /** Exactly four rows: the pen line's nodes sit on them. */
    years: [
      { year: "2006", what: "Founded" },
      { year: "2018", what: "The Writers Inc. magazine" },
      { year: "2020", what: "Improv and Quizzers begin" },
      { year: "2020", what: "Four sub-clubs introduced" },
    ],
    margin: "kept going",
    /** The hanging tag: one number. */
    tag: { label: "Milestone", count: "20th", what: "anniversary" },
    tagAside: "celebrating twenty years",
  },

  // Beat 3 — The four clubs
  entry3: { label: "Entry 03", aside: "Four clubs" },
  clubs: {
    title: "Four clubs, one society",
    body: "CLS once worked as a single unit, with a Debate Head and a Literary Head. By 2020 it had four sub-clubs, introduced at that year's orientation.",
    stamp: "Four clubs",
    card: "Four clubs, one society",
    /** One line per club, in the fixed order. */
    lines: ["Creative writing and the written word", "Knowledge, trivia and discovery", "Public speaking, argument and critical thinking", "Spontaneous, creative performance"],
  },

  // Beat 4 — Events
  entry4: { label: "Entry 04", aside: "Events" },
  events: {
    polaroids: [
      { caption: "LitFest", note: "welcoming the freshers", tag: "Event" },
      { caption: "LitRapture", note: "inter-collegiate festival", tag: "Event" },
    ],
    /** Three counts, each in its own hand-made box. Numbers stay bracketed until real. */
    stats: [
      { n: PH("00"), label: PH("what it counts"), note: PH("a handwritten aside") },
      { n: PH("00"), label: PH("what it counts"), note: PH("a handwritten aside") },
      { n: PH("00"), label: PH("what it counts"), note: PH("a handwritten aside") },
    ],
  },

  // Beat 5 — Member writing
  entry5: { label: "Entry 05", aside: "Member writing" },
  writing: {
    title: PH("title of a piece"),
    /** The line that types itself; `mark` is the one highlighted word, taken from inside the line. */
    lineBefore: PH("a line of member writing with one"),
    mark: "word",
    lineAfter: PH("highlighted"),
    author: PH("author"),
    more: "Tap the page to read the whole piece",
    full: PH("the whole piece, with the author's permission"),
  },

  // Beat 6 — Close
  keepScrolling: "keep scrolling",
} as const;
