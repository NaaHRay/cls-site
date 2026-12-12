import type { Club } from "./types";

export const improv: Club = {
  slug: "order-of-improv",
  name: "Order of Improv",
  navLabel: "Order",
  eyebrow: "No script. Only the next line.",
  page: {
    subtitle: "Improv & Theatre",
    identity: "Performance, spontaneity, imagination, and expression.",
    areasHeading: "What the Order works on",
    intro:
      "Order of Improv is the performing arts sub-club of Crescent Literary Society. It builds skill in acting, improvisation, theatrical performance, character work, and creative storytelling. It is open to anyone curious about performance, whether scripted theatre, improvised scenes, dramatic pieces, or experimental acting. Improvisation is central to its identity. Without a fixed script, performers think on the spot, adapt to the unexpected, respond honestly, and build the scene together. Members try different characters, emotions, and stories, and grow in confidence and stage presence.",
    areas: [
      { area: "Improvisational theatre", what: "Making scenes, characters, and situations without a full script" },
      { area: "Acting", what: "Character behaviour, emotional expression, and technique" },
      { area: "Stage performance", what: "Confidence, presence, and engaging an audience" },
      { area: "Character development", what: "Personalities, motives, emotions, and behaviour" },
      { area: "Script interpretation", what: "Reading narratives, dialogue, and what a text intends" },
      { area: "Creative storytelling", what: "Telling stories through body and drama" },
      { area: "Voice and body language", what: "Clarity, modulation, gesture, and physical communication" },
      { area: "Comedy and satire", what: "Humour, timing, observation, and fresh takes on daily life" },
      { area: "Collaborative performance", what: "Building scenes and shows with other performers" },
    ],
    skills: "Spontaneity, confidence, adaptability, communication, teamwork, emotional expression, observation, and creative problem-solving. Members also learn to get past hesitation, feel at ease in front of an audience, and try new ways to tell a story.",
    purpose: "The Order turns creativity into performance, giving people the confidence and skill to bring characters, ideas, and stories to life.",
    secondary: { label: "Watch Crescently Speaking", to: "https://www.instagram.com/crescentlitsociety/" },
  },
  chapters: [
    {
      title: "Crescently Speaking",
      cadence: "Series",
      body: "Short videos from the Improv and Theatre team: quick takes, campus questions and unscripted moments, made to be watched in a minute.",
      body2: "It is how the Order introduces itself: voices first, no script.",
      format: "Short-form video, a new one every few weeks",
      youGet: "A camera, a voice and a team behind you",
      steps: ["The team films quick takes and campus questions.", "Unscripted moments stay in.", "Each video is made to be watched in a minute."],
      seen: { label: "Also from the Order", items: ["Improv Wrapped, a reel on improv in everyday life", "An improv piece on the spirit of Diwali, October 2025"] },
      story: [
        "Crescently Speaking is the Order's camera-facing side: short videos from the Improv and Theatre team, built from quick takes, campus questions and unscripted moments, each made to be watched in a minute. It gives the Order something the stage cannot, which is an audience that can watch at any hour, share a clip, and come back to it later. Past videos include Improv Wrapped, a reel on improv in everyday life, and a piece on the spirit of Diwali.",
        "A minute is a real constraint. It forces a clear idea, a fast start and an ending that lands, which are the same things improv asks of a scene. Because the moments are unscripted, the best ones are those where something unplanned happens and the team stays in it. Members who are not ready for a live stage can start here, in front of a camera with a partner and no script to forget.",
      ],
      tips: ["Start your answer before you know where it ends.", "Keep it under a minute and stop when the idea is done.", "React to your partner, not to the camera."],
    },
    {
      // Our own wording, to be confirmed with the club.
      title: "Yes, and...",
      cadence: "Sessions",
      body: "The first rule of improv is to accept what your partner gives you and build on it. In sessions we practise that, in scenes, games and chains of one-line moves.",
      body2: "You do not need to be funny. You need to listen.",
      format: "Practice sessions with games and scenes",
      youGet: "Confidence in front of people",
      steps: ["Accept what your partner gives you.", "Build on it.", "Repeat, in scenes, games and chains of one-line moves."],
      seen: { label: "In a session", items: ["Scenes", "Games", "Chains of one-line moves"] },
      story: [
        "The first rule of improv is to accept what your partner gives you and build on it. In sessions the Order practises exactly that, in scenes, games and chains of one-line moves. Saying yes means you take the offer as real; adding and means you bring something of your own, so the scene always has more in it than either person carried in.",
        "It sounds simple and is hard to do, because the instinct is to protect your own idea. Sessions are where that instinct gets retrained, a small move at a time. The skill reaches well beyond the stage: listening properly, building on someone else's point, and staying calm when the plan changes are useful in a conversation, an interview or a group project. Nobody needs experience to join a circle and begin.",
      ],
      tips: ["Accept the offer before you try to improve it.", "Add one new detail, not three.", "Look after your partner and make them look good."],
    },
    {
      title: "On stage",
      cadence: "Events",
      body: "The Order takes the stage at the society's events, from the 20th Year Celebration to LitRapture'26, in performances, theatre pieces and improv rounds.",
      body2: "Anyone who has auditioned and joined can be on that stage.",
      format: "Live performances and competitions",
      youGet: "A real audience",
      steps: ["Audition and join the Order.", "Perform in a piece or an improv round.", "Take the stage at a society event."],
      seen: { label: "Stages so far", items: ["20th Year Celebration, 13 February 2026", "LitRapture'26, 13-14 February 2026", "Plant 'A' Thought, 13 August 2025, with improv and theatre activities"] },
      story: [
        "The Order takes the stage at the society's events, from the 20th Year Celebration on 13 February 2026 to LitRapture'26 on 13 and 14 February 2026, in performances, theatre pieces and improv rounds. Earlier, Plant 'A' Thought on 13 August 2025 had improv and theatre activities of its own. Each one is a chance for what is practised in sessions to meet a real audience.",
        "Performing is a different kind of learning. The nerves are real, the audience gives instant feedback, and an unscripted moment that works in front of a crowd teaches more than a dozen in rehearsal. The Order treats the stage as the destination of everything else it does: the videos, the sessions and the games all exist so that a member can walk on with a partner they trust and enjoy the next line.",
      ],
      tips: ["Rehearse the ending, not only the start.", "Trust your partner with the unplanned moment.", "Take the bow together."],
    },
  ],
  slab: { heading: "You don't need a script. You need a partner.", cta: "Join the Order", href: "/join" },
};
