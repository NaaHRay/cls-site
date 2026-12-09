import type { Club } from "./types";

export const quizzers: Club = {
  slug: "quizzers-circuit",
  name: "Quizzers' Circuit",
  navLabel: "Quizzers",
  eyebrow: "One question at a time.",
  chapters: [
    {
      title: "Quick Quiz",
      cadence: "Weekly",
      body: "Short, interesting questions that keep members taking part.",
      body2: "Topics range from general knowledge and current affairs to science, history, literature, and popular culture. Small challenges, regular habit.",
    },
    {
      title: "Answer reveals",
      body: "Reminders go out while a quiz is open, and answers are revealed when it closes, so members can check themselves.",
    },
    {
      title: "The Circuit",
      body: "The club itself: quizzers meet to ask, guess, and get things wrong together, and to compete in quiz contests.",
    },
  ],
  slab: { heading: "You don't have to know everything. You just have to want the answer.", cta: "Join the Circuit", href: "/join" },
};
