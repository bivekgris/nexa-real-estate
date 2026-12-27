"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CrmEmpty, CrmStatus, crmDate } from "@/components/crm-table";
import { StaffAppraisals } from "@/components/staff-appraisals";
import { StaffAgents } from "@/components/staff-agents";
import { StaffListings } from "@/components/staff-listings";
import { StaffHomeBanner } from "@/components/staff-home-banner";
import { StaffSiteNavigation } from "@/components/staff-site-navigation";
import { StaffSitePages } from "@/components/staff-site-pages";
import { StaffTransactions } from "@/components/staff-transactions";
import type { AppraisalRecord, NexaBackend, StaffRole } from "@/lib/supabase";

const panels = {
  overview: { title: "Overview", mark: "▦", description: "Your listings, appraisal inbox and recent activity." },
  listings: { title: "Listings", mark: "⌂", description: "Manage drafts and the properties shown on the NEXA website." },
  agents: { title: "Agents", mark: "♙", description: "Manage the agent profiles shown on property listings." },
  appraisals: { title: "Appraisals", mark: "▤", description: "Review enquiries and follow up on appraisal requests." },
  transactions: { title: "Transactions", mark: "⇄", description: "Track property sales and leases through to completion." },
  banner: { title: "Homepage banner", mark: "▣", description: "Update the homepage headline, background image or video." },
  navigation: { title: "Navigation", mark: "☰", description: "Add, edit and order the links in the header and footer." },
  pages: { title: "Pages", mark: "▤", description: "Create website pages, save drafts and publish when they’re ready." },
  accounts: { title: "Staff accounts", mark: "♙", description: "Create editor accounts for your team." },
} as const;

type Panel = keyof typeof panels;
const adminPanel = (panel: Panel) => panel !== "overview" && panel !== "listings" && panel !== "appraisals" && panel !== "agents";

function readPanel(admin: boolean): Panel {
  const name = window.location.hash.slice(1) as Panel;
  return Object.hasOwn(panels, name) && (admin || !adminPanel(name)) ? name : "overview";
}
type Summary = {
  published: number | null;
  drafts: number | null;
  newAppraisals: number | null;
  contacted: number | null;
  pending: number | null;
  recent: Pick<AppraisalRecord, "id" | "property_location" | "kind" | "status" | "created_at">[] | null;
};

function StaffOverview({ client, admin, selectPanel }: { client: NexaBackend; admin: boolean; selectPanel: (panel: Panel) => void }) {
  const [summary, setSummary] = useState<Summary>();
  useEffect(() => {
    const controller = new AbortController();
    const head = { count: "exact", head: true } as const;
    const options = controller.signal;
    const load = async () => {
      const [published, drafts, fresh, contacted, pending, recent] = await Promise.all([
        client.from("listings").select("id", head).eq("published", true).abortSignal(options),
        client.from("listings").select("id", head).eq("published", false).abortSignal(options),
        client.from("appraisals").select("id", head).eq("status", "new").abortSignal(options),
        client.from("appraisals").select("id", head).eq("status", "contacted").abortSignal(options),
        admin ? client.from("transactions").select("id", head).eq("status", "pending").abortSignal(options) : null,
        client.from("appraisals").select("id,property_location,kind,status,created_at")
          .order("created_at", { ascending: false }).limit(5).abortSignal(options),
      ]);
      if (!options.aborted) setSummary({
        published: published.count,
        drafts: drafts.count,
        newAppraisals: fresh.count,
        contacted: contacted.count,
        pending: pending?.count ?? null,
        recent: recent.data,
      });
    };
    void load();
    return () => controller.abort();
  }, [client, admin]);

  const metrics: { title: string; hint: string; value: number | null | undefined; panel: Panel }[] = [
    { title: "Published listings", hint: "Visible on the website", value: summary?.published, panel: "listings" },
    { title: "Listing drafts", hint: "Waiting to be published", value: summary?.drafts, panel: "listings" },
    { title: "New appraisals", hint: "Awaiting a response", value: summary?.newAppraisals, panel: "appraisals" },
    admin
      ? { title: "Pending transactions", hint: "Sales and leases in progress", value: summary?.pending, panel: "transactions" }
      : { title: "Contacted appraisals", hint: "Follow-up in progress", value: summary?.contacted, panel: "appraisals" },
  ];
  const listingTotal = (summary?.published ?? 0) + (summary?.drafts ?? 0);
  return (
    <div className="crm-overview" aria-busy={!summary}>
      <div className="crm-metrics">
        {metrics.map((metric, index) => (
          <button key={metric.title} type="button" className="crm-card crm-metric" onClick={() => selectPanel(metric.panel)}>
            <span className="crm-metric-title">
              <span>{metric.title}</span><span className={`crm-metric-mark crm-metric-mark-${index}`} aria-hidden="true">{panels[metric.panel].mark}</span>
            </span>
            <strong>{metric.value ?? "—"}</strong>
            <small>{metric.hint}</small>
          </button>
        ))}
      </div>
      <div className="crm-overview-grid">
        <section className="crm-card crm-table-card" aria-labelledby="crm-latest-appraisals">
          <header className="crm-card-header">
            <h2 id="crm-latest-appraisals">Recent appraisals</h2>
            <button type="button" className="crm-link-button" onClick={() => selectPanel("appraisals")}>Open inbox <span aria-hidden="true">→</span></button>
          </header>
          {!summary && <CrmEmpty mark="▤" title="Loading appraisals…" />}
          {summary?.recent === null && <CrmEmpty mark="▤" title="Appraisals could not be loaded" />}
          {summary?.recent?.length === 0 && <CrmEmpty mark="▤" title="No appraisal requests yet">Requests from the website will appear here.</CrmEmpty>}
          {summary?.recent && summary.recent.length > 0 && (
            <div className="crm-table-scroll">
              <table className="crm-table crm-overview-table">
                <thead><tr><th scope="col">Property</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead>
                <tbody>{summary.recent.map((row) => (
                  <tr key={row.id}>
                    <td><strong>{row.property_location}</strong><small>{row.kind === "sale" ? "Sales appraisal" : "Rental appraisal"}</small></td>
                    <td>{crmDate(row.created_at)}</td><td><CrmStatus status={row.status} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </section>
        <section className="crm-card crm-listing-health" aria-labelledby="crm-listing-health">
          <header className="crm-card-header">
            <h2 id="crm-listing-health">Listing activity</h2>
            <button type="button" className="crm-link-button" onClick={() => selectPanel("listings")}>View listings <span aria-hidden="true">→</span></button>
          </header>
          <div className="crm-listing-total"><strong>{summary?.published == null || summary.drafts == null ? "—" : listingTotal}</strong><span>Total listings</span></div>
          <div className="crm-listing-track" aria-hidden="true">
            <div style={{ width: `${listingTotal ? ((summary?.published ?? 0) / listingTotal) * 100 : 0}%` }} />
          </div>
          <dl className="crm-listing-legend">
            <div><dt>Published</dt><dd>{summary?.published ?? "—"}</dd></div>
            <div><dt>Draft</dt><dd>{summary?.drafts ?? "—"}</dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}

export function StaffCrm({ client, role, userId, email, accounts, signOut }: {
  client: NexaBackend;
  role: StaffRole;
  userId: string;
  email: string;
  accounts: ReactNode;
  signOut: () => Promise<void>;
}) {
  const admin = role === "admin";
  const [selected, setSelected] = useState(() => readPanel(admin));
  const [addListing, setAddListing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const panel = selected === "agents" && !admin ? { title: "My agent profile", description: "Manage the contact information visitors see on your listings." } : panels[selected];
  const roleName = admin ? "Administrator" : "Editor";

  useEffect(() => {
    function followLink() {
      setSelected(readPanel(admin));
      setAddListing(false);
      setMenuOpen(false);
    }
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, [admin]);

  function selectPanel(next: Panel, createListing = false) {
    setSelected(next);
    setAddListing(createListing);
    setMenuOpen(false);
    const hash = next === "overview" ? "" : `#${next}`;
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
  }

  return (
    <div className="crm-shell">
      <aside className={`crm-sidebar${menuOpen ? " crm-sidebar-open" : ""}`} id="crm-sidebar">
        <button type="button" className="crm-brand" onClick={() => selectPanel("overview")}>
          <span className="crm-brand-mark" aria-hidden="true">N</span>
          <span>NEXA<small>Real estate CRM</small></span>
        </button>
        <nav className="crm-nav" aria-label="CRM navigation">
          {(Object.keys(panels) as Panel[]).filter((name) => admin || !adminPanel(name)).map((name) => (
            <button type="button" key={name} aria-current={selected === name ? "page" : undefined} onClick={() => selectPanel(name)}>
              <span className="crm-nav-mark" aria-hidden="true">{panels[name].mark}</span>{name === "agents" && !admin ? "My agent profile" : panels[name].title}
            </button>
          ))}
        </nav>
        <Link className="crm-website-link" href="/">View public site <span aria-hidden="true">↗</span></Link>
      </aside>
      <div className="crm-main">
        <header className="crm-topbar">
          <div className="crm-breadcrumb">
            <button type="button" className="staff-secondary crm-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-controls="crm-sidebar" aria-expanded={menuOpen}>
              <span aria-hidden="true">≡</span> Menu
            </button>
            <span>Nexa CRM</span><span aria-hidden="true">/</span><strong>{panel.title}</strong>
          </div>
          <div className="crm-profile">
            <span className="crm-profile-avatar" aria-hidden="true">{(email.trim()[0] ?? "N").toUpperCase()}</span>
            <div className="crm-profile-copy">
              <strong>{roleName}</strong>
              <span title={email}>{email}</span>
            </div>
            <button type="button" className="staff-secondary crm-sign-out" onClick={() => void signOut()}>Sign out</button>
          </div>
        </header>
        <div className="crm-content">
          <header className="crm-page-heading">
            <div><h1>{panel.title}</h1><p>{panel.description}</p></div>
            {selected === "overview" && (
              <button type="button" className="nexa-button crm-primary" onClick={() => selectPanel("listings", true)}><span aria-hidden="true">+</span> Add listing</button>
            )}
          </header>
          {selected === "overview" && <StaffOverview client={client} admin={admin} selectPanel={selectPanel} />}
          {selected === "listings" && <StaffListings client={client} startWithForm={addListing} />}
          {selected === "agents" && <StaffAgents client={client} userId={userId} admin={admin} />}
          {selected === "appraisals" && <StaffAppraisals client={client} canManage={admin} />}
          {selected === "transactions" && admin && <StaffTransactions client={client} />}
          {selected === "banner" && admin && <StaffHomeBanner client={client} />}
          {selected === "navigation" && admin && <StaffSiteNavigation client={client} />}
          {selected === "pages" && admin && <StaffSitePages client={client} />}
          {selected === "accounts" && admin && accounts}
        </div>
      </div>
    </div>
  );
}
