// Every page's skeleton: grey blocks where the page's opening screen has its pieces. One list, four users: index.html
// before the app has loaded (vite.config.ts puts it there), <Skeleton> in the app, and the wheel (components/fly) for
// pages it has no picture of. No imports: vite.config.ts and the flight's worker both load this file.

/** x, y, width, height in % of the screen, and a corner radius in px (default 6). */
export type Box = [number, number, number, number, number?];
/** `bar`: the site's bar shows above it. `bg` / `fg`: a page with its own colours; without them, the theme's. */
export type Shape = { wide: Box[]; tall: Box[]; bar?: boolean; bg?: string; fg?: string };

const BAR: { wide: Box[]; tall: Box[] } = { wide: [[36.7, 2, 26.5, 4.2, 10], [91.2, 2, 5.5, 4, 99]], tall: [[71, 0.7, 25, 5.2, 99]] };
const text: Shape = {
  bar: true,
  wide: [[3.3, 19, 30.5, 7.5], [3.3, 31, 45.5, 2], [3.3, 37.5, 13.5, 5, 99], [19, 39.2, 12, 1.8], [3.3, 45, 28.5, 1.8], [3.3, 54.3, 68, 0.2, 0], [3.3, 57.5, 8.5, 4], [3.3, 64, 17, 1.8], [3.3, 68.3, 12, 1.8]],
  tall: [[4, 12.5, 74, 6.5], [4, 22.3, 88, 2.2], [4, 26.2, 78, 2.2], [4, 33, 50, 5.5, 99], [4, 40.5, 41, 2], [4, 45.5, 69, 2], [4, 48.6, 35, 2], [4, 58.5, 92, 0.2, 0], [4, 61.5, 26, 4], [4, 69.2, 59, 2.2], [4, 74, 47, 2.2]],
};

export const SKELETONS: Record<string, Shape> = {
  "/": {
    bar: true,
    wide: [[10, 49, 27.5, 10], [40, 49, 25, 10], [67.5, 49, 22.5, 10], [42.8, 91.3, 14.4, 5.2, 99]],
    tall: [[10, 30, 80, 9], [13, 49, 74, 9], [17, 68, 66, 9], [4, 90.8, 92, 5.4, 99]],
  },
  "/sub-clubs": {
    bar: true,
    wide: [[3.3, 19, 20.5, 7], [3.3, 32.7, 34.4, 14.2, 0], [38.7, 32.7, 34.4, 14.2, 0], [3.3, 48.6, 34.4, 14.2, 0], [38.7, 48.6, 34.4, 14.2, 0]],
    tall: [[4, 12, 51, 6.5], [4, 24.3, 92, 14.2, 0], [4, 40.2, 92, 14.2, 0], [4, 56.3, 92, 17.2, 0], [4, 75.5, 92, 14.2, 0]],
  },
  "/sub-clubs/writers-guild": {
    bg: "#c4baa2", fg: "#26231c",
    wide: [[20.7, 26.5, 59, 19], [30, 51, 38, 19]],
    tall: [[7.5, 40, 85, 9], [21, 50, 55, 8.5]],
  },
  "/sub-clubs/quizzers-circuit": {
    bar: true, bg: "#0b0a09", fg: "#efe6d2",
    wide: [
      [1.4, 10, 7.5, 1.6], [90, 10, 8.6, 1.6],
      [3, 17, 13, 19], [19, 15, 12, 17], [34, 14, 14, 14], [51, 14, 14, 14], [68, 15, 12, 17], [83, 17, 14, 19],
      [2, 41, 13, 21], [20, 37, 11, 18], [35, 34, 9, 13], [46, 34, 8, 12], [56, 34, 9, 13], [69, 37, 11, 18], [85, 41, 13, 21],
      [28, 61, 13, 19], [44, 58, 12, 16], [59, 61, 13, 19],
      [1.4, 88, 21, 6], [1.4, 96, 19, 1.4], [92.3, 91.5, 6.3, 3.6],
    ],
    tall: [
      [4, 8.8, 27, 1.8], [64, 8.8, 32, 1.8],
      [4, 14, 28, 15], [36, 13, 28, 13], [68, 14, 28, 15], [2, 33, 24, 16], [30, 30, 18, 12], [52, 30, 18, 12], [74, 33, 24, 16], [8, 54, 26, 16], [38, 50, 24, 13], [66, 54, 26, 16],
      [4, 89, 42, 4], [4, 94.5, 80, 1.8], [69, 87.7, 27, 5.2],
    ],
  },
  "/sub-clubs/quizzers-circuit/about": {
    bg: "#14110c", fg: "#f1e6cf",
    wide: [[46.5, 34, 7, 32], [92.6, 94.8, 6.2, 3.2]],
    tall: [[42, 42, 16, 14], [69.5, 93, 26.5, 5]],
  },
  "/sub-clubs/house-of-debaters": {
    bg: "#121110", fg: "#efe6d2",
    wide: [[7, 32, 17, 32, 999], [42, 33, 33, 30], [92.6, 94.8, 6.2, 3.2]],
    tall: [[7, 42, 19, 13, 999], [40, 43, 38, 11], [69.5, 93, 26.5, 5]],
  },
  "/sub-clubs/order-of-improv": {
    bar: true, bg: "#12110f", fg: "#f5f1ea",
    wide: [[0, 9, 14.5, 19.5, 14], [23.5, 12, 14, 22, 14], [47, 9, 14, 16, 14], [70, 13, 14.5, 21, 14], [94.5, 9, 9, 16, 14], [42, 40, 15.5, 25, 14]],
    tall: [[27, 4, 17, 8, 10], [45, 9.5, 17, 8, 10], [81, 7.5, 24, 8, 10], [47, 28, 17, 8, 10], [76, 29.5, 17, 8, 10], [21, 52, 20, 9, 10]],
  },
  "/editorial-board": {
    bar: true, bg: "#0f0f0f", fg: "#f2efe6",
    wide: [[2.3, 10.7, 15.7, 3.5], [2.3, 15, 18.5, 1], [86, 12, 11.7, 3.3], [5.5, 47, 15.5, 28.5], [24, 47, 14.5, 28.5], [42, 43.3, 16, 32.3], [61.3, 47, 14.5, 28.5], [80, 47, 15.5, 28.5], [7, 80, 31, 11.5], [7, 93, 28.5, 3], [47.3, 92.3, 5.4, 4.4, 99]],
    tall: [[4, 8.5, 25, 5], [53, 8.5, 43, 2], [-8, 38, 12, 31], [20, 35, 60, 36], [93, 38, 12, 31], [21, 83, 65, 8], [16, 92.5, 19, 5, 99]],
  },
  "/join": text,
  // Not a page: the Club Diary, while its scene loads (sections/home/About/Diary).
  diary: {
    wide: [[14, 10, 35.4, 80, 4], [50.6, 10, 35.4, 80, 4], [18, 20, 24, 9], [18, 34, 14, 15], [18, 56, 27, 2], [18, 60, 25, 2], [18, 64, 26, 2], [54.6, 24, 27, 2], [54.6, 28, 25, 2], [54.6, 32, 22, 2]],
    tall: [[4, 12, 92, 76, 4], [11, 20, 66, 9], [11, 34, 40, 11], [11, 52, 76, 2], [11, 56, 70, 2], [11, 60, 73, 2]],
  },
};

/** The page's boxes for a screen this wide, the bar's included. A page without its own skeleton gets the text one. */
export function boxesFor(path: string, phone: boolean, bar = true) {
  const s = SKELETONS[path.replace(/(.)\/$/, "$1")] ?? text;
  const side = phone ? "tall" : "wide";
  return { bg: s.bg, fg: s.fg, boxes: bar && s.bar ? [...BAR[side], ...s[side]] : s[side] };
}

export const skeletonHTML = (boxes: Box[]) =>
  boxes.map(([x, y, w, h, r = 6]) => `<i style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;border-radius:${r}px"></i>`).join("");
