import PageHero from "@/components/PageHero";

export default function StoryPage() {
  return (
    <>
      <PageHero eyebrow="Our Story" title="Amelia & Drake" />
      <section className="section narrow">
        <div className="photo-placeholder">
          <div>
            <p className="script-accent">Our Story</p>
            <p>Photos and story coming soon</p>
          </div>
        </div>
        <p className="section-copy">
          Our story will live here — how we met, the proposal, and the road to
          Puerto Vallarta.
        </p>
      </section>
    </>
  );
}
