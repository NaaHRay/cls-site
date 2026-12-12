// The society's pages in flight order: the C-curve flythrough (components/fly) moves between these.
// No imports: the node check runs this file directly.

export type Section = { id: string; label: string; path: string; chapter?: string };

export const SECTIONS: readonly Section[] = [
  { id: "home", label: "Home", path: "/" },
  { id: "writers", label: "Writers' Guild", path: "/sub-clubs/writers-guild", chapter: "01" },
  { id: "quizzers", label: "Quizzers' Circuit", path: "/sub-clubs/quizzers-circuit", chapter: "02" },
  { id: "debaters", label: "House of Debaters", path: "/sub-clubs/house-of-debaters", chapter: "03" },
  { id: "improv", label: "Order of Improv", path: "/sub-clubs/order-of-improv", chapter: "04" },
  { id: "editorial", label: "Editorial", path: "/editorial-board", chapter: "05" },
  { id: "contact", label: "Contact", path: "/join" },
];

/** Index of the section a path belongs to (its own path, or below it after a "/"); -1 if none. */
export const sectionIndex = (pathname: string) =>
  SECTIONS.findIndex((s) => pathname === s.path || (s.path !== "/" && pathname.startsWith(s.path + "/")));

/** How many sections apart two paths are; null when either is unregistered or both are the same section. */
export function flightDistance(from: string, to: string): number | null {
  const i = sectionIndex(from), j = sectionIndex(to);
  return i < 0 || j < 0 || i === j ? null : Math.abs(i - j);
}
