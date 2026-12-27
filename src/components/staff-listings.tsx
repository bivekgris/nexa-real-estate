"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CrmEmpty, CrmPager, CrmSearch, CrmTable, crmDate, crmPageSize, crmSearch, crmToday } from "@/components/crm-table";
import { formText, mediaUpload, prepareMediaUpload, StaffMediaField } from "@/components/staff-media-field";
import { StaffGalleryField, type GalleryEntry } from "@/components/staff-gallery-field";
import { maximumHomePrice } from "@/lib/home-loan";
import type { AgentRecord, FullListingRecord, ListingExtras, ListingInput, NexaBackend } from "@/lib/supabase";

type ListingFormInput = ListingInput & ListingExtras;

function AgentPicker({ client, assigned }: { client: NexaBackend; assigned?: string | null }) {
  const [agents, setAgents] = useState<Pick<AgentRecord, "id" | "name" | "published">[]>();
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(assigned ?? "");

  useEffect(() => {
    const controller = new AbortController();
    void client.from("agent_profiles").select("id,name,published").order("name").order("id").abortSignal(controller.signal)
      .then(({ data, error }) => {
        if (!controller.signal.aborted) { setAgents(data ?? []); setFailed(Boolean(error)); }
      });
    return () => controller.abort();
  }, [client]);

  return (
    <label>Assigned agent
      <select name="agent_id" value={selected} onChange={(event) => setSelected(event.target.value)} aria-describedby="agent-picker-help">
        <option value="">General NEXA enquiry</option>
        {assigned && !agents?.some((agent) => agent.id === assigned) && <option value={assigned}>Current agent</option>}
        {agents?.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}{agent.published ? "" : " (draft)"}</option>)}
      </select>
      <span className="crm-field-hint" id="agent-picker-help">{failed ? "The agent directory could not be loaded." : !agents ? "Loading agents…" : "A published agent profile appears on the public listing."}</span>
    </label>
  );
}

function ListingFloorPlanFields({ initial }: { initial: string[] }) {
  const [attachments, setAttachments] = useState(() => initial.map((value, id) => ({ id, value })));
  const nextId = useRef(initial.length);

  function add() {
    const id = nextId.current++;
    setAttachments((items) => [...items, { id, value: "" }]);
  }

  return (
    <fieldset className="crm-media-field">
      <legend>Floor plans ({attachments.length}/4)</legend>
      {attachments.map(({ id, value }, index) => (
        <div className="listing-attachment" key={id}>
          <input type="hidden" name="floor_plan_fields" value={`floor_plan_${id}`} />
          <StaffMediaField name={`floor_plan_${id}`} label={`Floor plan ${index + 1}`} kind="floor plan" value={value} />
          <button className="staff-text-action" type="button" aria-label={`Remove floor plan ${index + 1}`} onClick={() => setAttachments((items) => items.filter((item) => item.id !== id))}>Remove</button>
        </div>
      ))}
      {attachments.length < 4 && <div><button type="button" className="staff-secondary" onClick={add}>+ Add floor plan</button></div>}
    </fieldset>
  );
}

function ListingForm({ client, listing, busy, onSave, onCancel }: {
  client: NexaBackend;
  listing: FullListingRecord | null;
  busy: boolean;
  onSave: (data: ListingFormInput, form: HTMLFormElement, fields: FormData, gallery: GalleryEntry[], photoSaved: (id: number, source: string) => void) => Promise<void>;
  onCancel: () => void;
}) {
  const [type, setType] = useState(listing?.type ?? "buy");
  const [gallery, setGallery] = useState<GalleryEntry[]>(() => (listing?.gallery_urls ?? []).map((source, id) => ({ source, id })));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const text = (name: string) => formText(fields, name);

    void onSave({
      address: text("address"),
      suburb: text("suburb"),
      type: text("type") === "rent" ? "rent" : "buy",
      category: text("category") === "Apartment" ? "Apartment" : "House",
      price: text("price"),
      description: text("description"),
      bedrooms: Number(text("bedrooms")),
      bathrooms: Number(text("bathrooms")),
      car_spaces: Number(text("car_spaces")),
      image_url: text("image_url"),
      published: fields.has("published"),
      listed_on: text("listed_on"),
      headline: text("headline"),
      agent_id: text("agent_id") || null,
      land_area_sqm: Number(text("land_area_sqm")) || null,
      calculator_price: type === "buy" ? Number(text("calculator_price")) || null : null,
      gallery_urls: [],
      floor_plan_urls: [],
    }, form, fields, gallery, (id, source) => setGallery((current) => current.map((entry) => entry.id === id ? { id, source } : entry)));
  }

  return (
    <form className="nexa-form staff-card" onSubmit={submit}>
      <h3>{listing ? "Edit listing" : "Add listing"}</h3>
      <fieldset className="cms-form-fields" disabled={busy}>
      <div className="staff-fields">
        <label>Street address<input name="address" maxLength={200} required defaultValue={listing?.address} /></label>
        <label>Suburb<input name="suburb" maxLength={80} required defaultValue={listing?.suburb} /></label>
        <label>Listing type<select name="type" value={type} onChange={(event) => setType(event.target.value === "rent" ? "rent" : "buy")}><option value="buy">For sale</option><option value="rent">For rent</option></select></label>
        <label>Property type<select name="category" defaultValue={listing?.category ?? "House"}><option>House</option><option>Apartment</option></select></label>
        <label>Display price<input name="price" maxLength={60} required defaultValue={listing?.price} placeholder="e.g. $650 per week" /></label>
        <label>Listing date<input name="listed_on" type="date" required defaultValue={listing?.listed_on ?? crmToday()} /></label>
      </div>
      <div className="staff-fields staff-counts">
        <label>Bedrooms<input name="bedrooms" type="number" min={0} max={30} required defaultValue={listing?.bedrooms ?? 0} /></label>
        <label>Bathrooms<input name="bathrooms" type="number" min={0} max={30} required defaultValue={listing?.bathrooms ?? 0} /></label>
        <label>Car spaces<input name="car_spaces" type="number" min={0} max={30} required defaultValue={listing?.car_spaces ?? 0} /></label>
      </div>
      <div className="staff-fields">
        <AgentPicker client={client} assigned={listing?.agent_id} />
        <label>Land area (m²)<input name="land_area_sqm" type="number" min={1} max={100000000} step={1} defaultValue={listing?.land_area_sqm ?? undefined} /></label>
        {type === "buy" && <label>Public calculator price ($)<input name="calculator_price" type="number" min={1} max={maximumHomePrice} step={1} defaultValue={listing?.calculator_price ?? undefined} aria-describedby="calculator-price-help" />
          <span className="crm-field-hint" id="calculator-price-help">Optional. This amount pre-fills the visitor’s loan calculator.</span>
        </label>}
      </div>
      <label>Listing headline<input name="headline" maxLength={120} defaultValue={listing?.headline} /></label>
      <label>Description<textarea name="description" rows={5} maxLength={5000} required defaultValue={listing?.description} /></label>
      <StaffMediaField name="image_url" label="Cover photo" kind="image" value={listing?.image_url} optional />
      <StaffGalleryField photos={gallery} setPhotos={setGallery} />
      <ListingFloorPlanFields initial={listing?.floor_plan_urls ?? []} />
      <label className="form-checkbox"><input name="published" type="checkbox" defaultChecked={listing?.published} /> Publish on the website</label>
      </fieldset>
      <div className="staff-actions">
        <button type="submit" className="nexa-button" disabled={busy}>{busy ? "Saving…" : "Save listing"}</button>
        <button type="button" className="staff-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function StaffListings({ client, startWithForm = false }: { client: NexaBackend; startWithForm?: boolean }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ page: number; version: number; rows: FullListingRecord[]; failed: boolean }>();
  const [editing, setEditing] = useState<FullListingRecord | null | undefined>(startWithForm ? null : undefined);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const start = page * crmPageSize;
    const query = client.from("listings").select("*").order("listed_on", { ascending: false }).order("id");
    if (filter) query.eq("published", filter === "published");
    if (search.trim()) query.ilike("address", crmSearch(search));
    void query.range(start, start + crmPageSize).abortSignal(controller.signal).then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ page, version, rows: data ?? [], failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [client, page, version, search, filter]);

  const active = result?.page === page && result.version === version ? result : undefined;

  function edit(listing: FullListingRecord | null) {
    setErrorMessage("");
    setMessage("");
    setEditing(listing);
  }

  async function save(input: ListingFormInput, form: HTMLFormElement, fields: FormData, gallery: GalleryEntry[], photoSaved: (id: number, source: string) => void) {
    setBusy(true);
    setMessage("");
    setErrorMessage("");
    try {
      const cover = mediaUpload(form, fields, "image_url", "listings", "image");
      const photos = gallery.map((entry) => ({ ...entry, upload: entry.file && prepareMediaUpload(entry.file, "listings", "image") }));
      const floorPlans = fields.getAll("floor_plan_fields").map((name) => mediaUpload(form, fields, String(name), "floor-plans", "floor plan"));
      input.image_url = await cover(client);
      const uploadCount = photos.filter((photo) => photo.upload).length;
      let uploaded = 0;
      for (const photo of photos) {
        if (!photo.upload) { input.gallery_urls.push(photo.source); continue; }
        setMessage(`Preparing and uploading gallery photo ${++uploaded} of ${uploadCount}…`);
        const source = await photo.upload(client);
        input.gallery_urls.push(source);
        photoSaved(photo.id, source);
      }
      for (const upload of floorPlans) input.floor_plan_urls.push(await upload(client));
      input.gallery_urls = [...new Set(input.gallery_urls.filter(Boolean))];
      input.floor_plan_urls = [...new Set(input.floor_plan_urls.filter(Boolean))];
      if (!input.image_url) input.image_url = input.gallery_urls[0] ?? "";
    } catch (error) {
      setMessage("");
      setErrorMessage(error instanceof Error ? error.message : "The listing photo could not be saved.");
      setBusy(false);
      return;
    }
    setMessage("");
    const { data, error } = editing
      ? await client.from("listings").update(input).eq("id", editing.id)
        .eq("updated_at", editing.updated_at).select("id").maybeSingle()
      : await client.from("listings").insert(input).select("id").single();
    setBusy(false);

    if (error) {
      setErrorMessage("The listing could not be saved. Check the fields and try again.");
      return;
    }
    if (!data) {
      setErrorMessage("This listing changed while you were editing it. Cancel and reopen it to see the latest version.");
      setVersion((previous) => previous + 1);
      return;
    }
    setEditing(undefined);
    setMessage(editing ? "Listing updated." : "Listing added.");
    setVersion((previous) => previous + 1);
    if (!editing) {
      setPage(0);
      setSearch("");
      setFilter("");
    }
  }

  async function remove(listing: FullListingRecord) {
    if (!window.confirm(`Delete the listing for ${listing.address}?`)) return;
    setBusy(true);
    setMessage("");
    setErrorMessage("");
    const { data, error } = await client.from("listings").delete().eq("id", listing.id)
      .eq("updated_at", listing.updated_at).select("id").maybeSingle();
    setBusy(false);
    if (error || !data) {
      setErrorMessage("The listing could not be deleted. The list has been refreshed.");
    } else {
      setMessage("Listing deleted.");
      if (active?.rows.length === 1 && page > 0) setPage(page - 1);
    }
    setVersion((previous) => previous + 1);
  }

  return (
    <section className="staff-panel">
      {message && <p role="status" className="form-preview-status">{message}</p>}
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      {editing !== undefined && <ListingForm client={client} listing={editing} busy={busy} onSave={save} onCancel={() => {
        setEditing(undefined);
        setErrorMessage("");
      }} />}
      <CrmTable title="Property listings" controls={<>
        <CrmSearch label="Search by street address" value={search} onSearch={(value) => {
          setSearch(value); setPage(0); setVersion((previous) => previous + 1);
        }} />
        <label className="crm-filter">
          <span className="sr-only">Listing status filter</span>
          <select value={filter} onChange={(event) => {
            setFilter(event.target.value); setPage(0); setVersion((previous) => previous + 1);
          }}>
            <option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option>
          </select>
        </label>
        <button className="nexa-button crm-primary crm-table-action" type="button" disabled={busy || editing !== undefined} onClick={() => edit(null)}><span aria-hidden="true">+</span> Add listing</button>
      </>}>
        <div className="crm-table-scroll">
          <table className="crm-table">
            <thead><tr><th scope="col">Property</th><th scope="col">Type</th><th scope="col">Price</th><th scope="col">Listed</th><th scope="col">Status</th><th scope="col" className="crm-align-end">Actions</th></tr></thead>
            <tbody>{active?.rows.slice(0, crmPageSize).map((listing) => (
              <tr key={listing.id}>
                <td><strong>{listing.address}</strong><small>{listing.suburb}</small></td>
                <td>{listing.type === "buy" ? "For sale" : "For rent"}</td>
                <td>{listing.price}</td><td className="crm-nowrap">{crmDate(listing.listed_on)}</td>
                <td><span className={`crm-chip crm-chip-${listing.published ? "green" : "neutral"}`}>{listing.published ? "Published" : "Draft"}</span></td>
                <td className="crm-align-end">
                  <div className="crm-row-actions">
                    {listing.published && <Link className="staff-text-action crm-row-button" href={`/listing/?id=${listing.id}`} target="_blank" aria-label={`View ${listing.address}`}>View ↗</Link>}
                    <button className="staff-secondary crm-row-button" type="button" disabled={busy || editing !== undefined} aria-label={`Edit ${listing.address}`} onClick={() => edit(listing)}>Edit</button>
                    <button className="staff-text-action crm-row-button" type="button" disabled={busy || editing !== undefined} aria-label={`Delete ${listing.address}`} onClick={() => void remove(listing)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!active && <CrmEmpty mark="⌂" title="Loading listings…" />}
        {active?.failed && <CrmEmpty mark="⌂" title="Listings could not be loaded"><button type="button" className="crm-link-button" onClick={() => setVersion((previous) => previous + 1)}>Try again</button></CrmEmpty>}
        {active && !active.failed && !active.rows.length && (
          <CrmEmpty mark="⌂" title={search || filter ? "No matching properties" : "No listings yet"}>{search || filter ? "Try a different address or status." : "Add a property to start preparing your listings."}</CrmEmpty>
        )}
        <CrmPager page={page} rows={active?.rows.length ?? 0} disabled={busy || editing !== undefined} onPage={setPage} />
      </CrmTable>
    </section>
  );
}
