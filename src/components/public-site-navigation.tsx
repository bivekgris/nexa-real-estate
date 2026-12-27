"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { contentHref, defaultNavigation, isMenuHref, type MenuInput, type PublicMenuLink } from "@/lib/site-content";
import { backendConfigured, getSupabase } from "@/lib/supabase";

type Navigation = Record<MenuInput["placement"], PublicMenuLink[]>;
const NavigationContext = createContext<Navigation>(defaultNavigation);

export function PublicNavigationProvider({ children }: { children: ReactNode }) {
  const [navigation, setNavigation] = useState<Navigation>(defaultNavigation);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    const controller = new AbortController();
    void client.from("site_menu_items").select("id,label,placement,href,page_id,highlighted,site_pages(slug,published)")
      .eq("visible", true).order("position").order("id").abortSignal(controller.signal).then(({ data, error }) => {
        if (controller.signal.aborted || error) return;
        const next: Navigation = { header: [], footer: [] };
        for (const item of data) {
          const href = item.page_id
            ? (item.site_pages?.published ? contentHref(item.site_pages.slug) : null)
            : item.href;
          if (href && isMenuHref(href)) next[item.placement].push({ id: item.id, label: item.label, href, highlighted: item.highlighted });
        }
        setNavigation(next);
      });
    return () => controller.abort();
  }, []);

  return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}

function NavigationLink({ item, onClick }: { item: PublicMenuLink; onClick?: () => void }) {
  const className = item.highlighted ? "nav-action" : undefined;
  const label = <>{item.label}{item.highlighted && <span aria-hidden="true">↗</span>}</>;
  return item.href.startsWith("/")
    ? <Link href={item.href} className={className} onClick={onClick}>{label}</Link>
    : <a href={item.href} className={className} onClick={onClick}>{label}</a>;
}

export function HeaderNavigation() {
  const { header } = useContext(NavigationContext);
  const [open, setOpen] = useState(false);
  if (!header.length) return null;

  return (
    <div className="site-navigation" onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        setOpen(false);
        event.currentTarget.querySelector("button")?.focus();
      }
    }}>
      <button className="site-menu-toggle" type="button" aria-controls="site-menu" aria-expanded={open} onClick={() => setOpen(!open)}>Menu <span aria-hidden="true">☰</span></button>
      <nav id="site-menu" aria-label="Main navigation" className={`site-nav${open ? " site-nav-open" : ""}`}>
        {header.map((item) => <NavigationLink key={item.id ?? item.href} item={item} onClick={() => setOpen(false)} />)}
      </nav>
    </div>
  );
}

export function FooterNavigation() {
  const { footer } = useContext(NavigationContext);
  if (!footer.length && !backendConfigured) return null;
  return (
    <nav className="footer-information" aria-label="Property information">
      {footer.map((item) => <NavigationLink key={item.id ?? item.href} item={item} />)}
      {backendConfigured && <Link href="/staff">Staff sign-in</Link>}
    </nav>
  );
}
