import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import Layout from "@/Layout";
import Home from "@/pages/Home";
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
    HydrateFallback: () => null,
    children: [
      { path: "/", Component: Home },
      { path: "/sub-clubs", Component: () => <h1 className="sr-only">Sub-clubs</h1> }, // no section yet, just the nav
      { path: "/sub-clubs/quizzers-circuit", lazy: { Component: async () => (await import("@/features/quizzers/PosterTunnel")).default } },
      { path: "/sub-clubs/quizzers-circuit/about", lazy: { Component: async () => (await import("@/features/quizzers/QuizzersAbout")).default } },
      { path: "/sub-clubs/writers-guild", lazy: { Component: async () => (await import("@/features/writers/WritersGuild")).default } },
      { path: "/sub-clubs/house-of-debaters", lazy: { Component: async () => { const [{ default: ClubPage }, { debaters }] = await Promise.all([import("@/pages/ClubPage"), import("@/content/clubs")]); return () => <ClubPage club={debaters} />; } } },
      { path: "/sub-clubs/order-of-improv", lazy: { Component: async () => { const [{ default: ClubPage }, { improv }] = await Promise.all([import("@/pages/ClubPage"), import("@/content/clubs")]); return () => <ClubPage club={improv} />; } } },
      { path: "/sub-clubs/:slug", lazy: stub() },
      { path: "/join", lazy: { Component: async () => (await import("@/pages/Join")).default } },
      { path: "/editorial-board", lazy: { Component: async () => (await import("@/pages/EditorialBoard")).default } },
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
