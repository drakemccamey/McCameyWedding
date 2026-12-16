import Link from "next/link";
import PageHero from "@/components/PageHero";

export default function SchedulePage() {
  return (
    <>
      <PageHero
        eyebrow="Wedding Schedule"
        title="Schedule"
        intro="Event times and locations will be finalized here. Some events may be visible only to invited guests once RSVP opens."
      />
      <section className="section narrow">
        <div className="timeline">
          <article className="timeline-item">
            <p className="timeline-date">Thursday<br />December 2, 2027</p>
            <div>
              <h3>Wedding Day</h3>
              <p>Barceló Puerto Vallarta, Mexico</p>
              <p>Ceremony and reception times coming soon.</p>
              <p><strong>Dress code:</strong> Black tie, in black.</p>
            </div>
          </article>
          <article className="timeline-item">
            <p className="timeline-date">More Events</p>
            <div>
              <h3>Coming Soon</h3>
              <p>Welcome events, rehearsal details, and any additional celebrations will be added here.</p>
            </div>
          </article>
        </div>
        <div className="hero-actions">
          <Link className="button" href="/rsvp">RSVP</Link>
        </div>
      </section>
    </>
  );
}
