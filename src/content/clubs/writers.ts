import type { Club } from "./types";
// Writer's Nook and Obverse entries are edited in the CMS at /admin; their "so far" lists follow those files.
import nook from "../../../content/writers/writers-nook.json" with { type: "json" };
import obverse from "../../../content/writers/obverse.json" with { type: "json" };

/** "Title, by Writer", once per piece (a piece can run over several entries). */
const pieces = (es: { title: string; credit: string }[]) => [...new Set(es.map((e) => `${e.title}, by ${e.credit}`))];

export const writers: Club = {
  slug: "writers-guild",
  name: "Writers' Guild",
  navLabel: "Writers",
  eyebrow: "The page comes first.",
  page: {
    identity: "Literature, imagination, storytelling, and written expression.",
    areasHeading: "What the Guild works on",
    intro:
      "The Writers' Guild is the literary and creative writing sub-club of Crescent Literary Society. It is for anyone who wants to put thoughts, observations, or imagination into words. The Guild writes poetry, prose, short stories, essays, personal reflections, fiction, and experiments in form. The aim is not only to get people writing. It is to help them see what language can do, find their own style, and say what they mean. Writing here is a loop of noticing, trying, revising, and sharing.",
    areas: [
      { area: "Creative writing", what: "Turning original ideas into writing in different styles" },
      { area: "Poetry", what: "Structure, theme, emotion, and technique" },
      { area: "Storytelling", what: "Characters, settings, conflict, and an ending that matters" },
      { area: "Prose and fiction", what: "Longer narratives and new literary approaches" },
      { area: "Personal essays", what: "Observations, experiences, and perspectives in your own voice" },
      { area: "Language", what: "Vocabulary, sentences, grammar, and clarity" },
      { area: "Literary exploration", what: "Styles, devices, and forms of expression" },
      { area: "Editing", what: "Reviewing, revising, and improving a draft" },
    ],
    skills: "Writing proficiency, vocabulary, imagination, critical reading, storytelling, creativity, editing, and the ability to put complex thoughts into clear language.",
    purpose: "The Guild grows people who love language, value literature, and see writing as a way to share ideas and explore what it is to be human.",
    secondary: { label: "Read the latest from the Editorial Board", to: "/editorial-board" },
  },
  chapters: [
    {
      title: "Writer's Nook",
      cadence: "Stories",
      body: "The Nook is where members' short stories live. A story goes up with a few lines from it on a notebook page, enough to make you want the rest.",
      body2: "Every story carries its writer's name. So far the Nook has gone from a warning about the moon to a city that spends time like coin.",
      format: "A short story, with an excerpt on a poster",
      youGet: "Readers for your fiction, and credit for it",
      steps: ["A member writes a short story.", "A few lines from it are set on a Writer's Nook poster.", "The story goes out with the writer's name on it."],
      seen: { label: "Stories so far", items: pieces(nook.editions) },
      story: [
        "A short story asks for more than a good idea. It needs someone to want something, a reason they cannot simply have it, and an ending that changes how the beginning reads. The Writer's Nook is the Guild's shelf for that kind of work. Members bring a finished story, and a few of its lines are set on a notebook page so a passing reader has a reason to stop.",
        "The two stories there so far could hardly be further apart. In The Other Side of the Moon, a three in the morning alert warns a city not to look up, and a message arrives from a sister who vanished. In The Girl Who Borrowed Tomorrow, lifespans hang in glass vials around people's necks. Both start from one strange rule and follow it honestly to the end.",
      ],
      tips: ["Start where something has already gone wrong.", "Pick one strange rule for your world and keep to it.", "Choose the poster lines last, and do not give the ending away."],
    },
    {
      title: "Obverse",
      cadence: "Essays",
      body: "Obverse looks at the side of a subject that usually faces away. Members write essays on questions that matter to them, from artificial intelligence to the climate to money.",
      body2: "Each essay makes its case in the writer's own voice, and leaves the reader with something to answer.",
      format: "A long essay with a clear point of view",
      youGet: "Room to argue something properly",
      steps: ["Pick a question you keep returning to.", "Read around it and note where your facts come from.", "Make your case and leave the reader a question."],
      seen: { label: "Essays so far", items: pieces(obverse.editions) },
      story: [
        "An obverse is one face of a coin, and the name suits the work: every subject has more than the side we are used to seeing. These essays take something familiar and turn it over. One asks what we hand over in exchange for free artificial intelligence. Another asks how much of a life is chosen, and how much is simply the life a person can afford to have.",
        "The essays are longer than anything else the Guild puts out, and they ask more of their writers. An opinion has to be supported, sources have to be named, and the other side has to be taken seriously. They also do not need to settle the matter. Several of them end on a question, because a good essay should keep working after the reader has closed it.",
      ],
      tips: ["Say your question in one sentence before you start writing.", "Keep a list of your sources as you go, not afterwards.", "Read your draft as someone who disagrees with you."],
    },
    {
      title: "Phrase of the Week",
      cadence: "Weekly",
      body: "One phrase, picked apart every week: where it comes from, what it really means, and how to use it without sounding rehearsed. Short enough to read between lectures.",
      body2: "Each edition ends with a line you can use the same day, so the phrase leaves the page and joins your own vocabulary.",
      format: "A single poster, plus a short example sentence",
      youGet: "One new phrase and one line to use today",
      steps: ["A poster goes up with one phrase.", "It is picked apart: where it comes from and what it really means.", "Each edition ends with a line you can use the same day."],
      seen: { label: "Phrases so far", items: ["Catch-22", "Achilles' Heel", "Crepuscular", "Cryptomnesia", "Obsidian", "Bumbershoot", "Poisoned chalice", "Moot point", "In fine fettle", "Viscount", "Touch grass"] },
      story: [
        "Every language is full of phrases we use without ever looking at them. Phrase of the Week stops on one of them for a few days and asks the plain questions: where did it come from, what did it first mean, and why did it survive. The answer is often stranger than the phrase itself, and it is almost always something you can use in your own writing before the week is out.",
        "The format is deliberately small. One phrase, one poster, one short explanation, so it can be read in the time it takes to wait for a lift. That smallness is the point: a writer's vocabulary grows by single words and phrases noticed one at a time, and a weekly habit is far easier to keep than a big resolution. Over a term the posters add up to a small, shared notebook of the language.",
      ],
      tips: ["Read the phrase aloud and guess its origin before you read the explanation.", "Use it in a sentence of your own the same day.", "Keep a running list; a phrase learned and never used is soon forgotten."],
    },
  ],
  slab: { heading: "Bring a first line. We'll find the rest together.", cta: "Join the Guild", href: "/join" },
};
