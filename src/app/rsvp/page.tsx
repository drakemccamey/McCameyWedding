import PageHero from "@/components/PageHero";
import RsvpForm from "@/components/RsvpForm";

export default function RsvpPage() {
  return (
    <>
      <PageHero
        eyebrow="Répondez S’il Vous Plaît"
        title="RSVP"
        intro="Please respond for your entire household. You can return here to update your response before the RSVP deadline."
      />
      <section className="section narrow">
        <RsvpForm />
      </section>
    </>
  );
}
