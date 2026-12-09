import type { Club } from "./types";

export const improv: Club = {
  slug: "order-of-improv",
  name: "Order of Improv",
  navLabel: "Order",
  eyebrow: "No script. Only the next line.",
  chapters: [
    {
      title: "Crescently Speaks",
      cadence: "Recurring",
      body: "A short-form video series where the club explores communication, expression, and ideas.",
      body2: "It shows the Order's identity through visual storytelling and gives members a way to take part in making and performing.",
    },
    {
      title: "Yes, and",
      body: "The core rule of improv: accept what your partner gives you and add to it.",
      body2: "Every scene is built from the line before.",
    },
    {
      title: "Behind the scenes",
      body: "Warm-ups, rehearsals, flops, and the moments the group cannot keep a straight face.",
    },
  ],
  slab: { heading: "You don't need a script. You need a partner.", cta: "Join the Order", href: "/join" },
};
