"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CrmEmpty, CrmPager, CrmSearch, CrmTable, crmDate, crmPageSize, crmSearch, crmToday } from "@/components/crm-table";
import { mediaUpload, StaffMediaField } from "@/components/staff-media-field";
import type { ListingInput, ListingRecord, NexaBackend } from "@/lib/supabase";

function ListingForm({ listing, busy, onSave, onCancel }: {
  listing: ListingRecord | null;
  busy: boolean;
  onSave: (data: ListingInput, form: HTMLFormElement, fields: FormData) => Promise<void>;
  onCancel: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const text = (name: string) => String(fields.get(name) ?? "").trim();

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
    }, form, fields);
  }

  return (
    <form className="nexa-form staff-card" onSubmit={submit}>
      <h3>{listing ? "Edit listing" : "Add listing"}</h3>
      <div className="staff-fields">
        <label>Street address<input name="address" maxLength={200} required defaultValue={listing?.address} /></label>
        <label>Suburb<input name="suburb" maxLength={80} required defaultValue={listing?.suburb} /></label>
        <label>Listing type<select name="type" defaultValue={listing?.type ?? "buy"}><option value="buy">For sale</option><option value="rent">For rent</option></select></label>
        <label>Property type<select name="category" defaultValue={listing?.category ?? "House"}><option>House</option><option>Apartment</option></select></label>
        <label>Display price<input name="price" maxLength={60} required defaultValue={listing?.price} placeholder="e.g. $650 per week" /></label>
        <label>Listing date<input name="listed_on" type="date" required defaultValue={listing?.listed_on ?? crmToday()} /></label>
      </div>
      <div className="staff-fields staff-counts">
        <label>Bedrooms<input name="bedrooms" type="number" min={0} max={30} required defaultValue={listing?.bedrooms ?? 0} /></label>
        <label>Bathrooms<input name="bathrooms" type="number" min={0} max={30} required defaultValue={listing?.bathrooms ?? 0} /></label>
        <label>Car spaces<input name="car_spaces" type="number" min={0} max={30} required defaultValue={listing?.car_spaces ?? 0} /></label>
      </div>
      <label>Description<textarea name="description" rows={5} maxLength={5000} required defaultValue={listing?.description} /></label>
      <StaffMediaField name="image_url" label="Listing photo" kind="image" value={listing?.image_url} optional />
      <label className="form-checkbox"><input name="published" type="checkbox" defaultChecked={listing?.published} /> Publish on the website</label>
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
  const [result, setResult] = useState<{ page: number; version: number; rows: ListingRecord[]; failed: boolean }>();
  const [editing, setEditing] = useState<ListingRecord | null | undefined>(startWithForm ? null : undefined);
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

  function edit(listing: ListingRecord | null) {
    setErrorMessage("");
    setMessage("");
    setEditing(listing);
  }

  async function save(input: ListingInput, form: HTMLFormElement, fields: FormData) {
    setBusy(true);
    setMessage("");
    setErrorMessage("");
    try {
      input.image_url = await mediaUpload(form, fields, "image_url", "listings", "image")(client);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The listing photo could not be saved.");
      setBusy(false);
      return;
    }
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

  async function remove(listing: ListingRecord) {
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
      {editing !== undefined && <ListingForm listing={editing} busy={busy} onSave={save} onCancel={() => {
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
