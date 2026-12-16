"use client";

import Link from "next/link";
import { useState } from "react";
import { navItems, site } from "@/lib/site";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="site-header">
        <button
          className="menu-button"
          type="button"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>
        <Link className="monogram" href="/" aria-label="Amelia and Drake home">
          {site.monogram}
        </Link>
        <Link className="header-rsvp" href="/rsvp">
          RSVP
        </Link>
      </header>

      <div className={`nav-overlay ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav aria-label="Wedding website">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <p>{site.weddingDateLabel}</p>
        <p>{site.venue}, {site.location}</p>
      </div>
    </>
  );
}
