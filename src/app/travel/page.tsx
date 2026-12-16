import PageHero from "@/components/PageHero";
import { site } from "@/lib/site";

export default function TravelPage() {
  return (
    <>
      <PageHero
        eyebrow="Travel & Accommodations"
        title="Travel & Stay"
        intro="Join us at Barceló Puerto Vallarta, an all-inclusive resort in Puerto Vallarta, Mexico. Please book through our Funjet group so your stay is connected to the wedding."
      />
      <section className="section">
        <div className="photo-placeholder">
          <div>
            <p className="script-accent">Barceló</p>
            <p>Resort photos coming soon</p>
          </div>
        </div>

        <div className="card-grid two">
          <article className="card">
            <h3>Book with Funjet</h3>
            <p>
              Reserve your room with a <strong>$50-per-person deposit</strong>.
              Final payment is due <strong>October 17, 2027</strong>. Shorter
              stays, including two-night stays, can be booked individually.
            </p>
            {site.funjetUrl ? (
              <a className="button primary" href={site.funjetUrl} target="_blank" rel="noreferrer">
                Book Your Trip
              </a>
            ) : (
              <p className="form-note">Our direct Funjet booking link will be added here as soon as it is ready.</p>
            )}
          </article>

          <article className="card">
            <h3>Our Travel Agent</h3>
            <p>
              {site.travelAgentName} can help with rooms, flights, transfers, and
              payment questions.
            </p>
            <p><a href={`mailto:${site.travelAgentEmail}`}>{site.travelAgentEmail}</a></p>
            {site.travelAgentSubscribeUrl ? (
              <a className="button" href={site.travelAgentSubscribeUrl} target="_blank" rel="noreferrer">
                Get Travel Updates
              </a>
            ) : null}
          </article>

          <article className="card">
            <h3>Getting There</h3>
            <p>
              Fly into <strong>Licenciado Gustavo Díaz Ordaz International Airport
              (PVR)</strong> in Puerto Vallarta. Airport transfer details will be
              added here once booking opens.
            </p>
          </article>

          <article className="card">
            <h3>Passport Reminder</h3>
            <p>
              If you are flying to Mexico, you will need a valid passport book.
              Please check yours early so there is plenty of time to apply or renew.
            </p>
          </article>

          <article className="card">
            <h3>Recommended Dates</h3>
            <p>
              The wedding is Thursday, December 2, 2027. Recommended arrival and
              departure dates will be posted here with the room options.
            </p>
          </article>

          <article className="card">
            <h3>All-Inclusive Stay</h3>
            <p>
              Room options, resort amenities, dining, pools, beach access, and
              what is included in the all-inclusive experience will be detailed
              here before booking opens.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
