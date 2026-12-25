// The pages that load on demand, by path. The router (main.tsx) and the preloads share these.
const pages: Record<string, () => Promise<unknown>> = {};
const page = <T>(path: string, load: () => Promise<T>) => ((pages[path] = load), load);

export const SubClubs = page("/sub-clubs", () => import("@/pages/SubClubs"));
export const PosterTunnel = page("/sub-clubs/quizzers-circuit", () => import("@/features/quizzers/PosterTunnel"));
export const QuizzersAbout = page("/sub-clubs/quizzers-circuit/about", () => import("@/features/quizzers/QuizzersAbout"));
export const WritersGuild = page("/sub-clubs/writers-guild", () => import("@/features/writers/WritersGuild"));
export const ClubPage = page("/sub-clubs/house-of-debaters", () => import("@/pages/ClubPage"));
pages["/sub-clubs/order-of-improv"] = ClubPage;
export const Join = page("/join", () => import("@/pages/Join"));
export const EditorialBoard = page("/editorial-board", () => import("@/pages/EditorialBoard"));

/** Fetches a page's code (import() keeps it, so the router then has it at once). */
export const preload = (path: string) => void pages[path]?.().catch(() => {});

/** Once the first page has settled: every page's code, one at a time. Not for visitors saving data. */
export async function preloadAll() {
  const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || /2g/.test(c?.effectiveType ?? "")) return;
  for (const load of new Set(Object.values(pages))) {
    await load().catch(() => {});
    await new Promise((r) => (window.requestIdleCallback ?? setTimeout)(r));
  }
}
