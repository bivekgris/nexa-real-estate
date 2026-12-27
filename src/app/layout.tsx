import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { NexaPromotions } from "@/components/nexa-promotions";
import { FooterNavigation, HeaderNavigation, PublicNavigationProvider } from "@/components/public-site-navigation";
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
        <PublicNavigationProvider>
          <a href="#main" className="skip-link">Skip to content</a>
          <header className="site-header">
            <div className="shell header-content">
              <BrandLink />
              <HeaderNavigation />
            </div>
            <NexaPromotions />
          </header>
          {children}
          <footer className="site-footer">
            <div className="shell footer-content">
              <BrandLink />
              <FooterNavigation />
              <p>{backendConfigured ? `${siteName} · Adelaide real estate` : `${siteName} · Demonstration listings and imagery`}</p>
            </div>
          </footer>
        </PublicNavigationProvider>
      </body>
    </html>
  );
}
