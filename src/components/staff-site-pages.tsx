"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { CrmEmpty, CrmPager, CrmSearch, CrmTable, crmPageSize, crmSearch } from "@/components/crm-table";
import { formText } from "@/components/staff-media-field";
import { contentHref, type PageInput, type PageRecord } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

type PageRow = Omit<PageRecord, "body" | "summary">;

function PageForm({ entry, busy, onCancel, onSave }: {
  entry: PageRecord | null; busy: boolean; onCancel: () => void; onSave: (input: PageInput) => Promise<void>;
}) {
  const [slug, setSlug] = useState(entry?.slug ?? "");
  const [manualSlug, setManualSlug] = useState(Boolean(entry));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void onSave({ title: formText(form, "title"), slug: formText(form, "slug"), summary: formText(form, "summary"), body: formText(form, "body"), published: form.has("published") });
  }

  return (
    <form className="nexa-form staff-card" onSubmit={submit}>
      <h2>{entry ? "Edit page" : "Add page"}</h2>
      <fieldset className="cms-form-fields" disabled={busy}>
        <div className="staff-fields">
          <label>Page title<input name="title" maxLength={120} required defaultValue={entry?.title} onChange={(event) => {
            if (!manualSlug) setSlug(event.target.value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-|-$/g, ""));
          }} /></label>
          <label>Page slug<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} required value={slug} onChange={(event) => { setManualSlug(true); setSlug(event.target.value); }} aria-describedby="cms-page-url" /></label>
        </div>
        <p className="crm-field-hint" id="cms-page-url">{slug ? `Page link ${contentHref(slug)}` : "Use lowercase letters, numbers and hyphens in the slug."}{entry && " Changing the slug changes the public address."}</p>
        <label>Introduction <textarea name="summary" maxLength={350} rows={2} defaultValue={entry?.summary} /></label>
        <label>Page content<textarea name="body" maxLength={30000} rows={8} required defaultValue={entry?.body} aria-describedby="cms-body-help" /></label>
        <p className="crm-field-hint" id="cms-body-help">Use a blank line between paragraphs.</p>
        <label className="form-checkbox"><input type="checkbox" name="published" defaultChecked={entry?.published} /> Publish on the website</label>
      </fieldset>
      <div className="staff-actions">
        <button type="submit" className="nexa-button crm-primary" disabled={busy}>{busy ? "Saving…" : "Save page"}</button>
        <button type="button" className="staff-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function StaffSitePages({ client }: { client: NexaBackend }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const [list, setList] = useState<{ page: number; version: number; search: string; rows: PageRow[]; failed: boolean }>();
  const [editing, setEditing] = useState<PageRecord | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; slug?: string }>();
  const [errorMessage, setErrorMessage] = useState("");
  const active = list?.page === page && list.version === version && list.search === search ? list : undefined;
  const changed = () => setVersion((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const start = page * crmPageSize;
    const query = client.from("site_pages").select("id,title,slug,published,updated_at").order("title").order("id");
    if (search.trim()) query.ilike("title", crmSearch(search));
    void query.range(start, start + crmPageSize).abortSignal(controller.signal).then(({ data, error }) => {
      if (!controller.signal.aborted) setList({ page, version, search, rows: data ?? [], failed: Boolean(error) });
    });
    return () => controller.abort();
  }, [client, page, search, version]);

  async function edit(row: PageRow) {
    setBusy(true);
    setErrorMessage("");
    setNotice(undefined);
    const { data, error } = await client.from("site_pages").select("*").eq("id", row.id).maybeSingle();
    setBusy(false);
    if (error || !data) { setErrorMessage("This page could not be opened. The list has been refreshed."); changed(); return; }
    setEditing(data);
  }

  async function save(input: PageInput) {
    setBusy(true);
    setErrorMessage("");
    const { data, error } = editing
      ? await client.from("site_pages").update(input).eq("id", editing.id).eq("updated_at", editing.updated_at).select("id").maybeSingle()
      : await client.from("site_pages").insert(input).select("id").single();
    setBusy(false);
    if (error || !data) {
      setErrorMessage(error?.code === "23505" ? "This slug is in use. Enter a different slug." : error
        ? "The page could not be saved. Check the fields and try again." : "This page changed while you were editing it. Reopen the page to make your changes.");
      return;
    }
    setNotice(input.published ? { text: "Page published.", slug: input.slug } : { text: "Page saved as a draft." });
    if (!editing) { setPage(0); setSearch(""); }
    setEditing(undefined);
    changed();
  }

  async function remove(row: PageRow) {
    if (!window.confirm(`Delete “${row.title}” from the website?`)) return;
    setBusy(true);
    setErrorMessage("");
    setNotice(undefined);
    const { data, error } = await client.from("site_pages").delete().eq("id", row.id).eq("updated_at", row.updated_at).select("id").maybeSingle();
    setBusy(false);
    if (error?.code === "23503") setErrorMessage("Remove this page’s links in Navigation before deleting the page.");
    else if (error || !data) setErrorMessage("The page could not be deleted. The list has been refreshed.");
    else {
      setNotice({ text: "Page deleted." });
      if (active?.rows.length === 1 && page > 0) setPage(page - 1);
    }
    changed();
  }

  return (
    <section className="staff-panel">
      {notice && <p className="form-preview-status" role="status">{notice.text} {notice.slug && <Link className="staff-text-action" href={contentHref(notice.slug)} target="_blank">View page ↗</Link>}</p>}
      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
      {editing !== undefined && <PageForm entry={editing} busy={busy} onSave={save} onCancel={() => { setEditing(undefined); setErrorMessage(""); changed(); }} />}
      <CrmTable title="Website pages" controls={<>
        <CrmSearch value={search} label="Search by page title" onSearch={(value) => { setSearch(value); setPage(0); }} />
        <button className="nexa-button crm-primary crm-table-action" type="button" disabled={busy || editing !== undefined} onClick={() => { setEditing(null); setErrorMessage(""); setNotice(undefined); }}>+ Add page</button>
      </>}>
        <div className="crm-table-scroll"><table className="crm-table">
          <thead><tr><th scope="col">Page</th><th scope="col">Status</th><th scope="col" className="crm-align-end">Actions</th></tr></thead>
          <tbody>{active?.rows.slice(0, crmPageSize).map((row) => (
            <tr key={row.id}>
              <td><strong>{row.title}</strong><small>{row.slug}</small></td>
              <td><span className={`crm-chip crm-chip-${row.published ? "green" : "neutral"}`}>{row.published ? "Published" : "Draft"}</span></td>
              <td><div className="crm-row-actions">
                {row.published && <Link className="staff-text-action crm-row-button" href={contentHref(row.slug)} target="_blank" aria-label={`View ${row.title}`}>View ↗</Link>}
                <button type="button" className="staff-secondary crm-row-button" disabled={busy || editing !== undefined} aria-label={`Edit ${row.title}`} onClick={() => void edit(row)}>Edit</button>
                <button type="button" className="staff-text-action crm-row-button" disabled={busy || editing !== undefined} aria-label={`Delete ${row.title}`} onClick={() => void remove(row)}>Delete</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table></div>
        {!active && <CrmEmpty mark="▤" title="Loading pages…" />}
        {active?.failed && <CrmEmpty mark="▤" title="Pages could not be loaded"><button type="button" className="crm-link-button" onClick={changed}>Try again</button></CrmEmpty>}
        {active && !active.failed && !active.rows.length && <CrmEmpty mark="▤" title={search ? "No matching pages" : "No custom pages yet"} />}
        <CrmPager page={page} rows={active?.rows.length ?? 0} disabled={busy || editing !== undefined} onPage={setPage} />
      </CrmTable>
    </section>
  );
}
