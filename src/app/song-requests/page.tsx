import PageHero from "@/components/PageHero";
import SongRequestForm from "@/components/SongRequestForm";

export default function SongRequestsPage() {
  return (
    <>
      <PageHero eyebrow="Reception" title="Song Requests" intro="What song will get you on the dance floor?" />
      <section className="section narrow">
        <SongRequestForm />
      </section>
    </>
  );
}
