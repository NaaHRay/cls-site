import { useEffect, useRef, useState } from "react";
import Skeleton from "@/components/Skeleton";
import { useFlying } from "@/components/fly/FlythroughProvider";

const SHELF = "/landing-pages/complete-shelf-v2.html";
const THREE = "https://cdn.jsdelivr.net/npm/three@0.165.0/build/three.module.js"; // the shelf's own (its importmap)

// The Editorial Board: the club newsletter as a shelf of books. The page in the frame is
// public/landing-pages/complete-shelf-v2.html, ThreeUI's Complete Shelf rebuilt by
// scripts/build-shelf.mjs from the issues the board adds in Decap CMS at /admin
// (content/newsletters/), with the design system's colours and fonts set inside it.
//
// Setting the shelf up keeps the graphics card busy for most of a second, which would freeze a page-change flight
// on any thread. So a flight only downloads it; it starts on landing, behind the skeleton.
export default function EditorialBoard() {
  const flying = useFlying();
  const [start, setStart] = useState(!flying);
  if (!flying && !start) setStart(true);
  const [ready, setReady] = useState(false);
  const watch = useRef<MutationObserver>(undefined);
  useEffect(() => () => watch.current?.disconnect(), []);

  // The shelf hides its own loading screen once the books are drawn, or its message is up. If its code never came, it
  // can do neither: the skeleton goes anyway after a while.
  const onLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    const loading = e.currentTarget.contentDocument?.getElementById("loading");
    const look = () => { if (!loading || loading.hidden) (setReady(true), watch.current?.disconnect()); };
    watch.current?.disconnect();
    if (loading) (watch.current = new MutationObserver(look)).observe(loading, { attributes: true });
    look();
    setTimeout(() => setReady(true), 12000);
  };

  return (
    <section className="relative overflow-hidden bg-black h-[calc(100svh-72px)] min-h-[560px] max-md:min-h-0 [@media(max-height:500px)]:min-h-0 max-lg:h-[calc(100svh-64px)] max-md:h-[calc(100svh-56px)]">
      <h1 className="sr-only">Editorial Board: the club newsletter</h1>
      <link rel="prefetch" href={SHELF} />
      <link rel="prefetch" href={THREE} as="script" crossOrigin="anonymous" />
      {start && (
        <iframe
          src={SHELF}
          onLoad={onLoad}
          title="The CLS newsletter shelf"
          sandbox="allow-downloads allow-forms allow-modals allow-popups allow-same-origin allow-scripts"
          className="absolute inset-0 block h-full w-full border-0 bg-black"
        />
      )}
      <Skeleton path="/editorial-board" belowBar gone={ready} />
    </section>
  );
}
