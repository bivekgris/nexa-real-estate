"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CrmEmpty, CrmTable } from "@/components/crm-table";
import { formText } from "@/components/staff-media-field";
import { isMenuHref, type MenuInput, type MenuRecord, type PageRecord } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

type MenuPage = Pick<PageRecord, "id" | "title" | "published">;

function MenuForm({ item, pages, position, placement, busy, onSave, onCancel }: {
  item: MenuRecord | null; pages: MenuPage[]; position: number; placement: MenuInput["placement"];
  busy: boolean; onSave: (values: MenuInput) => Promise<void>; onCancel: () => void;
}) {
  const [location, setLocation] = useState(item?.placement ?? placement);
  const [customPage, setCustomPage] = useState(Boolean(item?.page_id));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void onSave({
      label: formText(fields, "label"), placement: location, position: Number(formText(fields, "position")),
      visible: fields.has("visible"), highlighted: location === "header" && fields.has("highlighted"),
      page_id: customPage ? formText(fields, "page_id") : null, href: customPage ? null : formText(fields, "href"),
    });
  }

  return (
    <form className="nexa-form staff-card" onSubmit={submit}>
      <h2>{item ? "Edit menu link" : "Add menu link"}</h2>
      <fieldset className="cms-form-fields" disabled={busy}>
        <div className="staff-fields">
          <label>Menu label<input name="label" required maxLength={45} defaultValue={item?.label} /></label>
          <label>Show in<select value={location} onChange={(event) => setLocation(event.target.value === "footer" ? "footer" : "header")}><option value="header">Header</option><option value="footer">Footer</option></select></label>
          <label>Link destination<select value={customPage ? "page" : "url"} onChange={(event) => setCustomPage(event.target.value === "page")}><option value="url">Site path or external URL</option><option value="page">A website page</option></select></label>
          <label>Display order<input name="position" type="number" min={0} max={9999} required defaultValue={item?.position ?? position} aria-describedby="menu-order-help" /></label>
        </div>
        <p className="crm-field-hint" id="menu-order-help">Lower numbers appear first.</p>
        {customPage ? (
          <label>Website page<select name="page_id" required defaultValue={item?.page_id ?? ""}>
            <option value="">Choose a page</option>
            {pages.map((page) => <option key={page.id} value={page.id}>{page.title}{page.published ? "" : " (draft)"}</option>)}
          </select></label>
        ) : <label>Link address<input name="href" required maxLength={2048} defaultValue={item?.href ?? ""} placeholder="/contact or https://…" /></label>}
        <label className="form-checkbox"><input name="visible" type="checkbox" defaultChecked={item?.visible ?? true} /> Show on the website</label>
        {location === "header" && <label className="form-checkbox"><input name="highlighted" type="checkbox" defaultChecked={item?.highlighted} /> Style as a button</label>}
      </fieldset>
      <div className="staff-actions">
        <button type="submit" className="nexa-button crm-primary" disabled={busy}>{busy ? "Saving…" : "Save menu link"}</button>
        <button type="button" className="staff-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function StaffSiteNavigation({ client }: { client: NexaBackend }) {
  const [placement, setPlacement] = useState<MenuInput["placement"]>("header");
  const [version, setVersion] = useState(0);
  const [list, setList] = useState<{ version: number; items: MenuRecord[]; pages: MenuPage[]; failed: boolean }>();
  const [editing, setEditing] = useState<MenuRecord | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const active = list?.version === version ? list : undefined;
  const items = active?.items.filter((item) => item.placement === placement) ?? [];
  const refresh = () => setVersion((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      client.from("site_menu_items").select("*").order("position").order("id").abortSignal(controller.signal),
      client.from("site_pages").select("id,title,published").order("title").order("id").abortSignal(controller.signal),
    ]).then(([links, pages]) => {
      if (!controller.signal.aborted) setList({ version, items: links.data ?? [], pages: pages.data ?? [], failed: Boolean(links.error || pages.error) });
    });
    return () => controller.abort();
  }, [client, version]);

  function edit(item: MenuRecord | null) {
    setMessage("");
    setErrorMessage("");
    setEditing(item);
  }

  async function save(input: MenuInput) {
    if (input.href !== null && !isMenuHref(input.href)) { setErrorMessage("Enter a site path starting with / or a public HTTPS URL."); return; }
    setBusy(true);
    setErrorMessage("");
    const { data, error } = editing
      ? await client.from("site_menu_items").update(input).eq("id", editing.id).eq("updated_at", editing.updated_at).select("id").maybeSingle()
      : await client.from("site_menu_items").insert(input).select("id").single();
    setBusy(false);
    if (error || !data) {
      setErrorMessage(error ? "The menu link could not be saved. Check the fields and try again." : "The menu link changed while you were editing it. Reopen the link to make your changes.");
      return;
    }
    setPlacement(input.placement);
    setEditing(undefined);
    setMessage("Menu link saved.");
    refresh();
  }

  async function remove(item: MenuRecord) {
    if (!window.confirm(`Remove “${item.label}” from the ${item.placement} menu?`)) return;
    setBusy(true);
    setErrorMessage("");
    setMessage("");
    const { data, error } = await client.from("site_menu_items").delete().eq("id", item.id).eq("updated_at", item.updated_at).select("id").maybeSingle();
    setBusy(false);
    if (error || !data) setErrorMessage("The menu link could not be removed. The list has been refreshed.");
    else setMessage("Menu link removed.");
    refresh();
  }

  return (
    <section className="staff-panel">
      {message && <p className="form-preview-status" role="status">{message}</p>}
      {errorMessage && <p className="form-error" role="alert">{errorMessage}</p>}
      {active && editing !== undefined && <MenuForm item={editing} pages={active.pages} placement={placement} position={Math.min(9999, (items.at(-1)?.position ?? 0) + 10)} busy={busy} onSave={save} onCancel={() => { setEditing(undefined); setErrorMessage(""); refresh(); }} />}
      <CrmTable title="Menu links" controls={<>
        <label className="crm-filter"><span className="sr-only">Choose a menu</span><select value={placement} disabled={busy || editing !== undefined} onChange={(event) => setPlacement(event.target.value === "footer" ? "footer" : "header")}><option value="header">Header menu</option><option value="footer">Footer menu</option></select></label>
        <button type="button" className="nexa-button crm-primary crm-table-action" disabled={!active || active.failed || busy || editing !== undefined} onClick={() => edit(null)}>+ Add menu link</button>
      </>}>
        <div className="crm-table-scroll"><table className="crm-table">
          <thead><tr><th scope="col">Menu label</th><th scope="col">Destination</th><th scope="col">Order</th><th scope="col">Visibility</th><th scope="col" className="crm-align-end">Actions</th></tr></thead>
          <tbody>{items.map((item) => {
            const page = active?.pages.find((entry) => entry.id === item.page_id);
            const visible = item.visible && (!item.page_id || page?.published);
            return (
              <tr key={item.id}>
                <td><strong>{item.label}</strong>{item.highlighted && <small>Button</small>}</td>
                <td className="cms-menu-address">{page?.title ?? item.href ?? "Website page"}</td><td>{item.position}</td>
                <td><span className={`crm-chip crm-chip-${visible ? "green" : "neutral"}`}>{visible ? "Visible" : item.visible ? "Page is a draft" : "Hidden"}</span></td>
                <td><div className="crm-row-actions">
                  <button type="button" className="staff-secondary crm-row-button" disabled={busy || editing !== undefined} aria-label={`Edit ${item.label}`} onClick={() => edit(item)}>Edit</button>
                  <button type="button" className="staff-text-action crm-row-button" disabled={busy || editing !== undefined} aria-label={`Delete ${item.label}`} onClick={() => void remove(item)}>Delete</button>
                </div></td>
              </tr>
            );
          })}</tbody>
        </table></div>
        {!active && <CrmEmpty mark="☰" title="Loading menu links…" />}
        {active?.failed && <CrmEmpty mark="☰" title="Navigation could not be loaded"><button type="button" className="crm-link-button" onClick={refresh}>Try again</button></CrmEmpty>}
        {active && !active.failed && !items.length && <CrmEmpty mark="☰" title="This menu has no links yet" />}
      </CrmTable>
    </section>
  );
}
