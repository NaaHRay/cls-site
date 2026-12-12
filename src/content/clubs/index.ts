import { writers } from "./writers";
import { quizzers } from "./quizzers";
import { debaters } from "./debaters";
import { improv } from "./improv";

export type { Club, Chapter } from "./types";
export { writers, quizzers, debaters, improv };

// The four sub-clubs, always in this order. Names are the club's own; descriptions come later.
export const CLUBS = [
  { slug: "writers-guild", name: "Writers' Guild" },
  { slug: "quizzers-circuit", name: "Quizzers' Circuit" },
  { slug: "house-of-debaters", name: "House of Debaters" },
  { slug: "order-of-improv", name: "Order of Improv" },
] as const;

/** The "Inside the club" section's data, one file per club, in the same order. */
export const CLUB_PAGES = [writers, quizzers, debaters, improv] as const;
