import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
import { boxesFor, skeletonHTML } from "./src/lib/skeletons";

// The first load's skeleton: the page's own (src/lib/skeletons.ts), drawn by index.html itself before any script or
// stylesheet has arrived. React clears it when the app renders into #root.
function skeletons(): Plugin {
  const file = (p: string) => fileURLToPath(new URL(p, import.meta.url));
  return {
    name: "skeletons",
    transformIndexHtml() {
      const paths = [...readFileSync(file("./src/lib/skeletons.ts"), "utf8").matchAll(/^ {2}"(\/[^"]*)":/gm)].map((m) => m[1]);
      const one = (p: string, phone: boolean) => { const { bg, fg, boxes } = boxesFor(p, phone); return [bg ?? "", fg ?? "", skeletonHTML(boxes)]; };
      const all = Object.fromEntries(paths.map((p) => [p, [one(p, false), one(p, true)]]));
      const js = `(function(S){var p=location.pathname.replace(/(.)\\/$/,"$1"),s=(S[p]||S["/join"])[matchMedia("(max-width: 767px)").matches?1:0],r=document.getElementById("root");r.innerHTML='<div class="skel" data-screen aria-hidden="true">'+s[2]+'</div>';if(s[0]){r.firstChild.style.setProperty("--sk-bg",s[0]);r.firstChild.style.setProperty("--sk-fg",s[1])}})(${JSON.stringify(all)})`;
      return [
        { tag: "style", children: readFileSync(file("./src/styles/skeleton.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " "), injectTo: "head-prepend" },
        // the theme's two colours, for the moment before the stylesheet
        { tag: "style", children: 'html{background:#000}html[data-theme="light"]{background:#f2efe6}html[data-theme="light"] .skel{--sk-bg:var(--ground,#f2efe6);--sk-fg:var(--ink,#111)}', injectTo: "head-prepend" },
        { tag: "script", children: js, injectTo: "body" },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), skeletons()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  worker: { format: "es" },
});
