// Page art, drawn once onto canvases: covers, title pages, edition pages and the loose glyph pages.
// Fonts must be loaded before any of this runs (Stage waits on document.fonts first).
import * as THREE from "three";
// Each book's entries are a file in content/writers/; Writer's Nook and Obverse are edited in the CMS at /admin.
import nook from "../../../content/writers/writers-nook.json";
import obverse from "../../../content/writers/obverse.json";
import phrases from "../../../content/writers/phrase-of-the-week.json";

export type Edition = { title: string; body: string; credit: string; example?: string };
export type Project = { slug: string; name: string; cadence: string; editions: Edition[]; cover: string; ink: string };

/** The books, in shelf order; entries print in the order their file lists them. Cover colours come from the
 *  site palette (src/styles/tokens.css): change a book's colour here. */
export const PROJECTS: Project[] = [
  { slug: "writers-nook", name: "Writer's Nook", cadence: "Story writing", editions: nook.editions, cover: "#1C2B8F", ink: "#F2EFE6" },
  { slug: "obverse", name: "Obverse", cadence: "Essays", editions: obverse.editions, cover: "#5D5956", ink: "#F2EFE6" },
  { slug: "phrase-of-the-week", name: "Phrase of the Week", cadence: "One phrase every week", editions: phrases.editions, cover: "#801F2C", ink: "#F2EFE6" },
];

const HAND = '"Handlee", "Segoe Print", cursive';
const SLAB = '"Antic Slab", Rockwell, serif';
export const PAPER = "#d9c8a6"; // warm cream, never pure white
const INK = "#2a2018";
const PW = 512, PH = 717; // page canvas, same ratio as the 1.75 x 2.45 page

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

function tex(draw: Draw, w = PW, h = PH) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const paper: Draw = (g, w, h) => {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, w, 0); // a touch of shading toward the spine
  grad.addColorStop(0, "rgba(90,60,30,.10)");
  grad.addColorStop(0.15, "rgba(90,60,30,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
};

/** Splits text into at most maxLines lines that fit maxWidth; cut text ends with an ellipsis. */
export function wrapText(g: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (g.measureText(next).width <= maxWidth || !line) line = next;
      else (out.push(line), (line = word));
    }
    out.push(line);
  }
  if (out.length <= maxLines) return out;
  const kept = out.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && g.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

const lines = (g: CanvasRenderingContext2D, rows: string[], x: number, y: number, step: number) =>
  rows.forEach((r, i) => g.fillText(r, x, y + i * step));

export const coverArt = (p: Project) =>
  tex((g, w, h) => {
    g.fillStyle = p.cover;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.45;
    g.strokeStyle = p.ink;
    g.lineWidth = 3;
    g.strokeRect(30, 30, w - 60, h - 60);
    g.globalAlpha = 1;
    g.fillStyle = p.ink;
    g.textAlign = "center";
    g.font = `64px ${HAND}`;
    lines(g, wrapText(g, p.name, w - 120, 2), w / 2, h * 0.44, 70);
    g.font = `20px ${SLAB}`;
    g.fillText("Writers' Guild", w / 2, h * 0.88);
  });

export const titlePage = (p: Project) =>
  tex((g, w, h) => {
    paper(g, w, h);
    g.fillStyle = INK;
    g.textAlign = "center";
    g.font = `54px ${HAND}`;
    lines(g, wrapText(g, p.name, w - 100, 2), w / 2, h * 0.3, 60);
    g.font = `22px ${SLAB}`;
    g.fillText(p.cadence, w / 2, h * 0.455);
    g.font = `16px ${SLAB}`;
    g.fillText("Writers' Guild · CLS", w / 2, h * 0.9);
  });

/** Left half of an edition: title and credit. */
export const editionLeft = (e: Edition, page: number) =>
  tex((g, w, h) => {
    paper(g, w, h);
    g.fillStyle = INK;
    g.font = `46px ${HAND}`;
    lines(g, wrapText(g, e.title, w - 112, 4), 56, h * 0.34, 54);
    g.font = `20px ${SLAB}`;
    g.fillText(`by ${e.credit}`, 56, h * 0.62);
    g.font = `14px ${SLAB}`;
    g.fillText(String(page), 56, h - 40);
  });

/** Right half of an edition: the body, cut at 14 lines. */
export const editionRight = (e: Edition, page: number) =>
  tex((g, w, h) => {
    paper(g, w, h);
    g.fillStyle = INK;
    g.font = `21px ${SLAB}`;
    lines(g, wrapText(g, e.body, w - 112, 14), 56, 100, 31);
    g.font = `14px ${SLAB}`;
    g.textAlign = "right";
    g.fillText(String(page), w - 56, h - 40);
  });

/** One phrase on one page: phrase, meaning, example, who sent it in. A missing entry is a bare page. */
const phrasePage = (e: Edition | undefined, page: number) =>
  tex((g, w, h) => {
    paper(g, w, h);
    g.fillStyle = INK;
    g.font = `14px ${SLAB}`;
    g.fillText(String(page), 56, h - 40);
    if (!e) return;
    let y = 104;
    const block = (text: string, size: number, font: string, step: number, gap: number) => {
      g.font = `${size}px ${font}`;
      const rows = wrapText(g, text, w - 112, 8);
      lines(g, rows, 56, y, step);
      y += rows.length * step + gap;
    };
    block(e.title, 44, HAND, 50, 22);
    block(e.body, 21, SLAB, 30, 26);
    block("Example", 24, HAND, 30, 6);
    block(e.example ?? "", 19, SLAB, 28, 24);
    block(e.credit, 18, SLAB, 24, 0);
  });

/** The eight pages after the title spread, left to right. Phrases take a page each, other entries a spread,
 *  so a book prints its first four stories or essays (or eight phrases); the rest are listed on the page only. */
export const bookPages = (p: Project) =>
  Array.from({ length: 8 }, (_, i) => {
    if (p.slug === "phrase-of-the-week") return phrasePage(p.editions[i], i + 2);
    const e = p.editions[i >> 1];
    if (!e) return phrasePage(undefined, i + 2); // fewer than four entries: a bare page
    return i % 2 ? editionRight(e, i + 2) : editionLeft(e, i + 2);
  });

// Loose pages for the cloud: one big Handlee glyph or a short word each.
const GLYPHS = ["A", "g", "Rr", "&", "6", "W", "q", "?", "ink", "verse", "draft", "Ss"];
export const glyphPage = (i: number) =>
  tex(
    (g, w, h) => {
      paper(g, w, h);
      const word = GLYPHS[i % GLYPHS.length];
      g.fillStyle = INK;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `${word.length > 2 ? 96 : 190}px ${HAND}`;
      g.fillText(word, w / 2, h * 0.48);
    },
    256,
    358,
  );
export const GLYPH_COUNT = GLYPHS.length;

/** Back of a loose page: faint lines of "text". */
export const backPage = (seed: number) =>
  tex(
    (g, w, h) => {
      paper(g, w, h);
      g.fillStyle = "rgba(60,45,30,.4)";
      for (let i = 0; i < 14; i++) {
        const r = Math.abs(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
        g.fillRect(w * 0.14, h * (0.14 + i * 0.05), w * (0.45 + r * 0.35), 3);
      }
    },
    256,
    358,
  );
