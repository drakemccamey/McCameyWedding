import Link from "next/link";
import Countdown from "@/components/Countdown";
import { faqs, site } from "@/lib/site";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <p className="the">The</p>
          <h1 className="hero-script">Wedding</h1>
          <p className="of">Of</p>
          <p className="hero-names">Amelia &amp;<br />Drake</p>
          <p className="hero-date">{site.weddingDateLabel}</p>
          <p className="hero-place">{site.venue}, {site.location}</p>
          <p className="hero-days"><Countdown compact /></p>
          <div className="hero-actions">
            <Link className="button primary" href="/rsvp">RSVP</Link>
            <Link className="button" href="/travel">Book Your Trip</Link>
          </div>
        </div>
      </section>

      <section className="section narrow">
        <p className="script-accent">Welcome</p>
        <h2>We can’t wait to celebrate with you</h2>
        <p className="section-copy">
          We are so excited to gather our favorite people in Puerto Vallarta for a
          black-tie celebration by the ocean. This website will have everything you
          need — travel details, the schedule, dress code, registry, and RSVP.
        </p>
        <Countdown />
      </section>

      <section className="section">
        <div className="photo-placeholder">
          <div>
            <p className="script-accent">Amelia &amp; Drake</p>
            <p>Engagement photos coming soon</p>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow">Wedding Day</p>
        <h2>{site.weddingDateLabel}</h2>
        <p className="section-copy">
          {site.venue} · {site.location}. Ceremony and reception details will be
          added here as they are finalized.
        </p>
        <div className="card-grid">
          <article className="card">
            <h3>Travel &amp; Stay</h3>
            <p>Book through our Funjet group with a $50-per-person deposit. Final payment is due October 17, 2027.</p>
            <Link className="button" href="/travel">Plan Your Trip</Link>
          </article>
          <article className="card">
            <h3>Attire</h3>
            <p>Black tie, in black — with accent colors saved for small touches.</p>
            <Link className="button" href="/attire">See Dress Code</Link>
          </article>
          <article className="card">
            <h3>Registry</h3>
            <p>Your presence is the gift. If you would like to give more, our cash funds are here.</p>
            <Link className="button" href="/registry">View Registry</Link>
          </article>
        </div>
      </section>

      <section className="section narrow">
        <p className="eyebrow">Good to Know</p>
        <h2>Questions</h2>
        <div className="faq-list">
          {faqs.slice(0, 4).map((faq) => (
            <article className="faq-item" key={faq.q}>
              <h3>{faq.q}</h3>
              <p>{faq.a}</p>
            </article>
          ))}
        </div>
        <div className="hero-actions">
          <Link className="button" href="/faq">All FAQs</Link>
        </div>
      </section>
    </>
  );
}
