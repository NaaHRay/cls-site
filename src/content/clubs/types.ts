// The "Inside the club" section: as many chapters as the club has (numbered 01, 02... by position) and a closing slab.
// Copy comes from "Crescent Literary Society Website Content.md" (each club page's scroll chapters).
export type Chapter = {
  title: string;
  /** "Weekly", "Monthly"... Left out where the content doc gives none. */
  cadence?: string;
  /** The chapter's first sentence. */
  body: string;
  /** The rest of its description, shown muted at the chapter's foot. */
  body2?: string;
  format?: string;
  youGet?: string;
};

export type Club = {
  slug: "writers-guild" | "quizzers-circuit" | "house-of-debaters" | "order-of-improv";
  name: string;
  /** Top-bar label: "Writers", "Quizzers", "House", "Order". */
  navLabel: string;
  /** The page's hook line. */
  eyebrow: string;
  chapters: Chapter[];
  /** heading: the line above the button; cta: the primary button. */
  slab: { heading: string; cta: string; href: string };
};
