import ClubScroll from "@/components/club-scroll/ClubScroll";
import { clubStory } from "@/components/club-scroll/story";
import ImprovHero from "@/components/improv-hero/ImprovHero";
import type { Club } from "@/content/clubs";
import DebatersPromo from "@/features/debaters/DebatersPromo";

// A sub-club's page: a hero, then "Inside the club". Used by House of Debaters (the full-screen promo intro)
// and Order of Improv.
export default function ClubPage({ club }: { club: Club }) {
  return (
    <>
      {club.slug === "order-of-improv" ? <ImprovHero /> : (
        <header><h1 className="sr-only">{club.name}</h1><DebatersPromo /></header>
      )}
      <ClubScroll story={clubStory(club)} />
    </>
  );
}
