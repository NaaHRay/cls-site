// What ClubScroll shows. A club page and the 2025-26 story on Home both hand it one of these.
import type { Chapter, Club } from "@/content/clubs";
import { CLUB_PAGES } from "@/content/clubs";

export type Story = {
  id: string;
  /** The top bar's label: an optional number ("03") and the text ("House"). */
  label: { no?: string; text: string };
  eyebrow: string;
  chapters: Chapter[];
  slab: { heading: string; cta: string; href: string };
  /** Set only for a club's own page, where the label names that page. */
  currentPage?: boolean;
};

export const clubStory = (club: Club): Story => ({
  id: club.slug,
  label: { no: `0${CLUB_PAGES.findIndex((c) => c.slug === club.slug) + 1}`, text: club.navLabel },
  eyebrow: club.eyebrow,
  chapters: club.chapters,
  slab: club.slab,
  currentPage: true,
});
