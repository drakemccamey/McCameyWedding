import Link from "next/link";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="site-footer">
      <p className="footer-monogram">{site.monogram}</p>
      <p>{site.couple}</p>
      <p>{site.weddingDateLabel}</p>
      <p>{site.venue} · {site.location}</p>
      <p>
        Questions? <a href={`mailto:${site.weddingEmail}`}>{site.weddingEmail}</a>
      </p>
      <p className="footer-admin">
        <Link href="/admin">Admin</Link>
      </p>
    </footer>
  );
}
