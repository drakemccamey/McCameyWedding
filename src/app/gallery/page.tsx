import PageHero from "@/components/PageHero";

export default function GalleryPage() {
  return (
    <>
      <PageHero eyebrow="Engagement Gallery" title="Gallery" />
      <section className="section">
        <div className="card-grid">
          {["Engagement photos", "Favorite moments", "Puerto Vallarta"].map((label) => (
            <div className="photo-placeholder" key={label}>
              <p>{label}<br />Coming soon</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
