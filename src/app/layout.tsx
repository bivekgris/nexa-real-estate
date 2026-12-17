import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { NexaPromotions } from "@/components/nexa-promotions";
import { backendConfigured } from "@/lib/supabase";
import "./globals.css";
import "./information.css";

const siteName = "NEXA";

function BrandLink() {
  return (
    <Link href="/" className="wordmark" aria-label={`${siteName} home`}>
      <span className="brand-mark" aria-hidden="true" />
      {siteName}
    </Link>
  );
}

export const metadata: Metadata = {
  title: `${siteName} | Adelaide Real Estate`,
  description: backendConfigured
    ? "Browse homes for sale and rent across Adelaide, South Australia."
    : "Browse sample homes for sale and rent across Adelaide, South Australia.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU">
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <header className="site-header">
          <div className="shell header-content">
            <BrandLink />
            <nav aria-label="Main navigation" className="site-nav">
              <Link href="/?type=buy#listings">Buy</Link>
              <Link href="/?type=rent#listings">Rent</Link>
              <Link href="/#services" className="site-nav-extra">Services</Link>
              <Link href="/#about" className="site-nav-extra">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/#search" className="nav-action">
                <span className="nav-action-full">Find a home <span aria-hidden="true">↗</span></span>
                <span className="nav-action-compact">Search</span>
              </Link>
            </nav>
          </div>
          <NexaPromotions />
        </header>
        {children}
        <footer className="site-footer">
          <div className="shell footer-content">
            <BrandLink />
            <nav className="footer-information" aria-label="Property information">
              <Link href="/#guides">Property guides</Link>
              <Link href="/appraisal">Appraisals</Link>
              <Link href="/contact">Contact us</Link>
              {backendConfigured && <Link href="/staff">Staff sign-in</Link>}
            </nav>
            <p>{backendConfigured ? `${siteName} · Adelaide real estate` : `${siteName} · Demonstration listings and imagery`}</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
