import type { Club } from "./types";

export const debaters: Club = {
  slug: "house-of-debaters",
  name: "House of Debaters",
  navLabel: "House",
  eyebrow: "Every side has a seat.",
  chapters: [
    {
      title: "Motion Monday",
      cadence: "Every two weeks, on Monday",
      body: "A debate motion or statement goes out.",
      body2: "Members look at the topic, weigh the positions, and build arguments. It is an easy way into debating and a nudge to think critically about current subjects.",
    },
    {
      title: "One Line Debate",
      cadence: "Every two weeks",
      body: "Members make an argument in a few words.",
      body2: "It rewards clarity and precision: say what you mean, with nothing extra.",
    },
    {
      title: "The House",
      body: "The club itself: a room where disagreeing is the point, and listening to the other side matters as much as making your own case.",
    },
  ],
  slab: { heading: "Pick a side. Or take the one you were given.", cta: "Join the House", href: "/join" },
};
