import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "@/Layout";
import Home from "@/pages/Home";
import Skeleton from "@/components/Skeleton";
import * as page from "@/pages/routes";
import "@/styles/base.css";
import { startSmoothScroll } from "@/lib/smooth";
import { startGlassLight } from "@/lib/glass";
import { lowPower } from "@/lib/device";

document.documentElement.toggleAttribute("data-lowpower", lowPower); // CSS reads it: softer blurs
startSmoothScroll();
startGlassLight();

const stub = (title?: string) => ({
  Component: async () => {
    const { default: Stub } = await import("@/pages/Stub");
    return () => <Stub title={title} />;
  },
});

const router = createBrowserRouter([
  {
    Component: Layout,
    HydrateFallback: () => <Skeleton path={location.pathname} screen />, // takes over from the one in index.html
    children: [
      { path: "/", Component: Home },
      { path: "/sub-clubs", lazy: { Component: async () => (await page.SubClubs()).default } },
      { path: "/sub-clubs/quizzers-circuit", lazy: { Component: async () => (await page.PosterTunnel()).default } },
      { path: "/sub-clubs/quizzers-circuit/about", lazy: { Component: async () => (await page.QuizzersAbout()).default } },
      { path: "/sub-clubs/writers-guild", lazy: { Component: async () => (await page.WritersGuild()).default } },
      { path: "/sub-clubs/house-of-debaters", lazy: { Component: async () => { const [{ default: ClubPage }, { debaters }] = await Promise.all([page.ClubPage(), import("@/content/clubs")]); return () => <ClubPage club={debaters} />; } } },
      { path: "/sub-clubs/order-of-improv", lazy: { Component: async () => { const [{ default: ClubPage }, { improv }] = await Promise.all([page.ClubPage(), import("@/content/clubs")]); return () => <ClubPage club={improv} />; } } },
      { path: "/sub-clubs/:slug", lazy: stub() },
      { path: "/join", lazy: { Component: async () => (await page.Join()).default } },
      { path: "/editorial-board", lazy: { Component: async () => (await page.EditorialBoard()).default } },
      // Dev-only component review page.
      ...(import.meta.env.DEV
        ? [{ path: "/kit", lazy: { Component: async () => (await import("@/pages/Kit")).default } }]
        : []),
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
setTimeout(() => void page.preloadAll(), 3500);
