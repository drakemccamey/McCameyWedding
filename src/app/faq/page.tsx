import PageHero from "@/components/PageHero";
import { faqs, site } from "@/lib/site";

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="Frequently Asked Questions" title="FAQ" />
      <section className="section narrow">
        <div className="faq-list">
          {faqs.map((faq) => (
            <article className="faq-item" key={faq.q}>
              <h3>{faq.q}</h3>
              <p>{faq.a}</p>
            </article>
          ))}
        </div>
        <p className="section-copy">
          Still have a question? Email us at{" "}
          <a href={`mailto:${site.weddingEmail}`}>{site.weddingEmail}</a>.
        </p>
      </section>
    </>
  );
}
