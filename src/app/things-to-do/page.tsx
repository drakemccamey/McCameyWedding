import PageHero from "@/components/PageHero";

export default function ThingsToDoPage() {
  return (
    <>
      <PageHero
        eyebrow="Puerto Vallarta"
        title="Things to Do"
        intro="Ideas for enjoying Puerto Vallarta before and after the wedding will be added here."
      />
      <section className="section">
        <div className="card-grid">
          <article className="card"><h3>Beach & Resort</h3><p>Slow mornings, ocean views, and time by the pool.</p></article>
          <article className="card"><h3>Old Town</h3><p>Explore the Malecón, local shops, galleries, and restaurants.</p></article>
          <article className="card"><h3>Excursions</h3><p>Boat trips and adventures to be added as we finalize recommendations.</p></article>
        </div>
      </section>
    </>
  );
}
