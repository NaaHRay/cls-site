import { useLocation, useNavigation, useOutlet } from "react-router";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import SiteFooter from "@/components/SiteFooter";
import Skeleton from "@/components/Skeleton";
import SkipLink from "@/components/SkipLink";
import NavBar from "@/components/nav/NavBar";
import FlythroughProvider, { useFlying } from "@/components/fly/FlythroughProvider";
import { EASE } from "@/lib/motion";
import { resetScroll } from "@/lib/smooth";

// Every page: skip link, the bar, then the page. Between the society's pages the flythrough carries the
// change (components/fly); anywhere else pages cross-fade.
export default function Layout() {
  return (
    <FlythroughProvider>
      <Shell />
    </FlythroughProvider>
  );
}

// The cross-fade: the old page fades out quickly, the scroll returns to the top, and the new one rises in
// softly. During a flight both happen at once and unseen, under the flythrough's canvas.
function Shell() {
  const location = useLocation();
  const outlet = useOutlet();
  const flying = useFlying();
  const next = useNavigation().location;
  return (
    <MotionConfig reducedMotion="user">
      <SkipLink />
      <NavBar />
      {/* a page whose code is still on its way: its skeleton, under the bar (and under a flight, to land on) */}
      {next && <Skeleton key={next.pathname} path={next.pathname} screen bar={false} late={!flying} z={90} />}
      <AnimatePresence mode="wait" initial={false} onExitComplete={resetScroll}>
        <motion.main
          id="main"
          key={location.pathname}
          initial={flying ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE.page } }}
          exit={flying ? { opacity: 1, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.22, ease: EASE.leave } }}
        >
          {outlet}
          <SiteFooter />
        </motion.main>
      </AnimatePresence>
    </MotionConfig>
  );
}
