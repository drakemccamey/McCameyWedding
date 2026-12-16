import PageHero from "@/components/PageHero";

export default function AttirePage() {
  return (
    <>
      <PageHero
        eyebrow="Wedding Attire"
        title="Black Tie, in Black"
        intro="Please wear black. Think formal, elegant, and ocean-side in December."
      />
      <section className="section">
        <div className="card-grid two">
          <article className="card">
            <h3>For Her</h3>
            <p>A black formal gown or elegant black evening look. Accent colors are welcome in small touches — jewelry, a clutch, or shoes.</p>
          </article>
          <article className="card">
            <h3>For Him</h3>
            <p>A black tuxedo or black formal suit. A pocket square or other small accent is welcome.</p>
          </article>
        </div>
        <p className="section-copy">
          Accents, not outfits: emerald, navy, burgundy, mahogany, and other palette
          colors should stay to small details so the celebration reads beautifully in black.
        </p>
      </section>
    </>
  );
}
