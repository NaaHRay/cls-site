// The Editorial Board: the club newsletter as a shelf of books. The page in the frame is
// public/landing-pages/complete-shelf-v2.html, ThreeUI's Complete Shelf rebuilt by
// scripts/build-shelf.mjs from the issues the board adds in Decap CMS at /admin
// (content/newsletters/), with the design system's colours and fonts set inside it.
export default function EditorialBoard() {
  return (
    <section className="relative overflow-hidden bg-black h-[calc(100svh-72px)] min-h-[560px] max-md:min-h-0 [@media(max-height:500px)]:min-h-0 max-lg:h-[calc(100svh-64px)] max-md:h-[calc(100svh-56px)]">
      <h1 className="sr-only">Editorial Board: the club newsletter</h1>
      <iframe
        src="/landing-pages/complete-shelf-v2.html"
        title="The CLS newsletter shelf"
        sandbox="allow-downloads allow-forms allow-modals allow-popups allow-same-origin allow-scripts"
        className="absolute inset-0 block h-full w-full border-0 bg-black"
      />
    </section>
  );
}
