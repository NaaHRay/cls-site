import ProjectCards from "@/components/ProjectCards";
import Diary from "@/sections/home/About/Diary";
import Hero from "@/sections/home/Hero";

// Home, built section by section. Now: the Club Diary (D1 to D6), then the Writers' Guild's recent projects.
export default function Home() {
  return (
    <>
      <Hero />
      <Diary />
      <ProjectCards heading="Recent projects" intro="The latest from the Writers' Guild." limit={4} more={{ label: "See all projects", to: "/sub-clubs/writers-guild" }} />
    </>
  );
}
