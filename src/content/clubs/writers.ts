import type { Club } from "./types";

export const writers: Club = {
  slug: "writers-guild",
  name: "Writers' Guild",
  navLabel: "Writers",
  eyebrow: "The page comes first.",
  chapters: [
    {
      title: "Phrase of the Week",
      cadence: "Weekly",
      body: "Introduces an interesting word or phrase every week.",
      body2: "It widens vocabulary and shows how words carry ideas, feelings, and points of view.",
    },
    {
      title: "Story Writing",
      cadence: "Monthly",
      body: "A monthly push to write an original story.",
      body2: "Members work on technique, character, plot, and narrative style.",
    },
    {
      title: "Obverse",
      cadence: "Monthly",
      body: "Members take a subject and look at the other side of it: a contrasting view, a different reading, an unexpected angle.",
      body2: "It is practice in looking past the obvious.",
    },
    {
      title: "Poetry Dump",
      cadence: "Every two months",
      body: "A society-wide project for sharing original poetry.",
      body2: "Anyone can contribute and show their work.",
    },
  ],
  slab: { heading: "Bring a first line. We'll find the rest together.", cta: "Join the Guild", href: "/join" },
};
