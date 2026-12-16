import PageHero from "@/components/PageHero";
import AdminLoginForm from "@/components/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <>
      <PageHero
        eyebrow="Private"
        title="Admin Login"
        intro="For Amelia and Drake only. Enter your approved email and we will send a one-time sign-in link."
      />
      <section className="section narrow">
        <AdminLoginForm />
      </section>
    </>
  );
}
