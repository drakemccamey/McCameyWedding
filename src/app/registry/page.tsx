import PageHero from "@/components/PageHero";
import RegistryFunds from "@/components/RegistryFunds";

export default function RegistryPage() {
  return (
    <>
      <PageHero
        eyebrow="Registry"
        title="Cash Funds"
        intro="Celebrating with you in Puerto Vallarta is truly the greatest gift. If you would like to give something more, you can contribute to one of these funds in any amount."
      />
      <section className="section">
        <RegistryFunds />
      </section>
    </>
  );
}
