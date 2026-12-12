import ClubInfo from "@/components/club-scroll/ClubInfo";
import ClubScroll from "@/components/club-scroll/ClubScroll";
import { clubStory } from "@/components/club-scroll/story";
import ImprovHero from "@/components/improv-hero/ImprovHero";
import type { Club } from "@/content/clubs";

// A sub-club's page: a text hero, what the club is, then "Inside the club". Used by the clubs that
// have no scene of their own yet (House of Debaters, Order of Improv).
export default function ClubPage({ club }: { club: Club }) {
  return (
    <>
      {club.slug === "order-of-improv" ? <ImprovHero /> : (
      <section className="px-7 pt-9 max-md:px-4 max-md:pt-8">
        <h1 className="t-h1">{club.name}</h1>
        {club.page.subtitle && <p className="t-h3 text-ink-muted mt-2">{club.page.subtitle}</p>}
        <p className="t-body-hi mt-5 max-w-[62ch]">{club.page.identity}</p>
        <p className="t-label text-ink-muted mt-4">{club.eyebrow}</p>
      </section>
      )}
      {club.slug !== "order-of-improv" && <ClubInfo club={club} />}
      <ClubScroll story={clubStory(club)} />
    </>
  );
}
