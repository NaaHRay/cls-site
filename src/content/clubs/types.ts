// A club's content: the page's info block, the "Inside the club" chapters and the closing slab.
// Copy comes from the CLS website content brief. Chapters are numbered 01, 02... by position.
export type Chapter = {
  title: string;
  cadence: string;
  /** The main paragraph. */
  body: string;
  /** The muted line under it. */
  body2: string;
  format: string;
  youGet: string;
  /** How it works: three short steps. */
  steps: [string, string, string];
  /** What the club has posted so far, under a label ("Phrases so far"). */
  seen: { label: string; items: string[] };
  /** The full picture: two or three paragraphs on the format, no facts beyond the content brief. */
  story: string[];
  /** How to take part: three short pieces of advice. */
  tips: [string, string, string];
};

/** What the club page shows besides the scroll section: the intro, the "works on" table, skills, closing line. */
export type ClubPage = {
  /** Shown under the title where the club is also known by another name ("Improv & Theatre"). */
  subtitle?: string;
  identity: string;
  /** "What the Guild works on", "What the Circuit covers"... */
  areasHeading: string;
  intro: string;
  areas: { area: string; what: string }[];
  skills: string;
  purpose: string;
  /** The link beside the Join button. */
  secondary: { label: string; to: string };
};

export type Club = {
  slug: "writers-guild" | "quizzers-circuit" | "house-of-debaters" | "order-of-improv";
  name: string;
  /** Top-bar label: "Writers", "Quizzers", "House", "Order". */
  navLabel: string;
  /** The page's hook line. */
  eyebrow: string;
  page: ClubPage;
  chapters: Chapter[];
  /** heading: the line above the button; cta: the primary button. */
  slab: { heading: string; cta: string; href: string };
};
