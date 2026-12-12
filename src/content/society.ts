// What the society did in 2025-26, from the CLS website content brief. Facts are copied as given;
// anything still missing is a bracketed PH() stand-in. Never add club facts here.
// Items the team must still confirm: the "Plant 'A' Thought" programme, the "Behind the Bylines" time and speaker,
// the 20th Year Celebration timings, LitRapture'26 sponsor and partner credits, the MERAKI release date,
// and everything in NEXT.

/** A bracketed stand-in for a missing fact, as PH() in placeholders.ts (not imported: node checks need plain relative imports). */
const PH = (what: string) => `[${what}]`;

export type Recap = { when: string; title: string; text: string };

export const RECAP_2025: Recap[] = [
  { when: "April 2025", title: "NaPoWriMo'25", text: "A month of daily poems from members, one poster per poem with the poet credited." },
  { when: "May 2025", title: "Orivelle", text: "The Writers' Guild's serialized fiction ran \"Season 2: The Hunter Within\", written by members and compiled by the Guild." },
  { when: "August 2025", title: "A new core team", text: "The 2025-26 office-bearers were introduced to the society." },
  { when: "13 August 2025", title: "Plant 'A' Thought", text: "An anti-ragging awareness event with CEC, with activities across improv and theatre, debate, writing and quiz." },
  { when: "August-September 2025", title: "Unapologetic", text: "The Writers' Guild's collective blog campaign for women's voices: \"Every word is here. Every story is ours.\" Open to blogs, stories and letters." },
  { when: "September 2025", title: "Auditions '25", text: "Open auditions across writing, debate, quiz and improv, with a registration drive, audition-day reels and a results announcement." },
  { when: "October 2025", title: "Diwali across the four clubs", text: "The Great Diwali Quiz, an improv piece on the spirit of Diwali, a debate on firecrackers, and a Writers' Guild greeting. Also Spin the Wheel, a debate game for CLS members." },
  { when: "7 November 2025", title: "Music Quiz", text: "A music quiz exclusively for CLS members, run by the Quizzers' Circuit." },
  { when: "November 2025", title: "Plot Twist", text: "A Writers' Guild writing competition with winners announced after." },
  { when: "15 November 2025", title: "Behind the Bylines: Editing", text: "A Saturday evening session on editing." },
];

export const YEAR_2026: Recap[] = [
  { when: "13 February 2026", title: "20th Year Celebration", text: "At the CIDC Seminar Hall: a guest panel discussion, an official book publishing, and a performance by Cres Crew and the Crescent Music Team." },
  { when: "13-14 February 2026", title: "LitRapture'26", text: "The society's fest, presented with ISTD-C: writing, quiz, improv and debate events, recreational events and a guest talk by Sudhir Srinivasan." },
  { when: "March 2026", title: "Ramadan and Eid", text: "A series including \"What Ramadan Taught Us\" and \"Eid Around the World: Flavors and Celebrations\"." },
  { when: "April 2026", title: "NaPoWriMo'26", text: "One poem a day for the month, with an invitation letter to guest writers and readers." },
  { when: "May-June 2026", title: "Farewell'26", text: "A series of memories and the 2025-26 recap, saying goodbye to the outgoing team." },
];

export const NEXT: string[] = [
  "Winter Edition '26 \"MERAKI\": the Writers' Guild's print project; the Instagram teaser says \"Under Construction\".",
  "2026-27 auditions and the new team: auditions have run; results are out.",
  "Motion Monday, One-Line Debate and Quick Quiz continue weekly and bi-weekly.",
  "Improv Wrapped: the Order of Improv's reel on improv in everyday life.",
  PH("next LitRapture or next big event"),
];

export const PAST_EVENTS = [
  { title: "20th Year Celebration", when: "13 Feb 2026", where: "CIDC Seminar Hall", text: "Twenty years of a literary society, marked with a guest panel, a book publishing and a music performance.", photo: null },
  { title: "LitRapture'26", when: "13-14 Feb 2026", where: "CIDC Seminar Hall", text: "Two days of writing, quiz, improv and debate, with recreational events and a guest talk.", photo: null },
  { title: "Plant 'A' Thought", when: "13 Aug 2025", where: PH("place"), text: "An anti-ragging awareness event with CEC, built around speaking up and standing together.", photo: null },
] as const;

/** The 2025-26 story: six scenes in order. `highlights` is the dated line shown muted under each. */
export const SCENES = [
  {
    title: "2025",
    cadence: "2025",
    body: "A new team takes over, auditions open, and the four rooms fill up with new voices.",
    highlights: "August 2025: a new core team. September 2025: Auditions '25. 13 August 2025: Plant 'A' Thought.",
  },
  {
    title: "Four rooms",
    cadence: "Every week",
    body: "Words in the Writers' Guild, answers in the Quizzers' Circuit, arguments in the House of Debaters, scenes in the Order of Improv. Every week something goes up.",
    highlights: "Phrase of the Week, Quick Quiz, Motion Monday and Crescently Speaking, among others.",
  },
  {
    title: "On stage",
    cadence: "February 2026",
    body: "The society takes its work off the page: the 20th Year Celebration and LitRapture'26, two days in February 2026.",
    highlights: "13 February 2026: 20th Year Celebration, CIDC Seminar Hall. 13-14 February 2026: LitRapture'26.",
  },
  {
    title: "In print",
    cadence: "Print",
    body: "Orivelle, Unapologetic, NaPoWriMo and the Winter Edition MERAKI turn members' writing into things you can hold.",
    highlights: "Orivelle (May 2025), Unapologetic (August-September 2025), NaPoWriMo'25 and '26, Winter Edition MERAKI.",
  },
  {
    title: "2026",
    cadence: "2026",
    body: "Eid, NaPoWriMo, farewells and a recap: a year summed up, and a team handing over.",
    highlights: "March 2026: Ramadan and Eid. April 2026: NaPoWriMo'26. May-June 2026: Farewell'26.",
  },
  {
    title: "Next",
    cadence: "2026-27",
    body: "A new team, new auditions and the same weekly rhythm.",
    highlights: "Winter Edition MERAKI, 2026-27 auditions, Motion Monday, One-Line Debate, Quick Quiz and Improv Wrapped.",
  },
] as const;
