// The Writers' Guild's projects, newest first: one file each in content/projects/, added and edited in the CMS
// at /admin. The Writers' Guild page shows them all, Home the latest few. Undated ones go last.
export type Project = { title: string; credit: string; kind: string; date?: string; summary: string; image?: string; link?: string };

export const projects = Object.values(import.meta.glob<Project>("../../content/projects/*.json", { eager: true, import: "default" })).sort(
  (a, b) => (b.date ?? "").localeCompare(a.date ?? ""),
);
