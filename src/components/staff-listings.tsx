"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { ListingInput, ListingRecord, NexaBackend } from "@/lib/supabase";

const pageSize = 20;

function ListingForm({ listing, busy, onSave, onCancel }: {
  listing: ListingRecord | null;
  busy: boolean;
  onSave: (data: ListingInput) => Promise<void>;
  onCancel: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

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
      published: form.has("published"),
      listed_on: text("listed_on"),
    });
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
        <label>Listing date<input name="listed_on" type="date" required defaultValue={listing?.listed_on ?? new Date().toISOString().slice(0, 10)} /></label>
      </div>
      <div className="staff-fields staff-counts">
        <label>Bedrooms<input name="bedrooms" type="number" min={0} max={30} required defaultValue={listing?.bedrooms ?? 0} /></label>
        <label>Bathrooms<input name="bathrooms" type="number" min={0} max={30} required defaultValue={listing?.bathrooms ?? 0} /></label>
        <label>Car spaces<input name="car_spaces" type="number" min={0} max={30} required defaultValue={listing?.car_spaces ?? 0} /></label>
      </div>
      <label>Description<textarea name="description" rows={5} maxLength={5000} required defaultValue={listing?.description} /></label>
      <label><span>HTTPS photo URL <span className="form-optional">(optional)</span></span><input name="image_url" type="url" pattern="https://.+" maxLength={2048} defaultValue={listing?.image_url} /></label>
      <label className="form-checkbox"><input name="published" type="checkbox" defaultChecked={listing?.published} /> Publish on the website</label>
      <div className="staff-actions">
        <button type="submit" className="nexa-button" disabled={busy}>{busy ? "Saving…" : "Save listing"}</button>
        <button type="button" className="staff-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export function StaffListings({ client }: { client: NexaBackend }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ page: number; version: number; rows: ListingRecord[]; failed: boolean }>();
  const [editing, setEditing] = useState<ListingRecord | null | undefined>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const start = page * pageSize;
    void client.from("listings").select("*").order("listed_on", { ascending: false }).order("id")
      .range(start, start + pageSize).abortSignal(controller.signal).then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ page, version, rows: data ?? [], failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [client, page, version]);

  const active = result?.page === page && result.version === version ? result : undefined;

  function edit(listing: ListingRecord | null) {
    setErrorMessage("");
    setMessage("");
    setEditing(listing);
  }

  async function save(input: ListingInput) {
    if (input.image_url) {
      const url = URL.canParse(input.image_url) ? new URL(input.image_url) : null;
      if (url?.protocol !== "https:" || url.username || url.password) {
        setErrorMessage("Enter a public HTTPS URL for the photo.");
        return;
      }
    }
    setBusy(true);
    setMessage("");
    setErrorMessage("");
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
    if (!editing) setPage(0);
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
    <section className="staff-panel" aria-labelledby="staff-listings-title">
      <header className="staff-heading">
        <h2 id="staff-listings-title">Listings</h2>
        {editing === undefined && <button className="nexa-button" type="button" disabled={busy} onClick={() => edit(null)}>Add listing</button>}
      </header>
      {message && <p role="status" className="form-preview-status">{message}</p>}
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      {editing !== undefined && <ListingForm listing={editing} busy={busy} onSave={save} onCancel={() => {
        setEditing(undefined);
        setErrorMessage("");
      }} />}
      {!active && <p role="status">Loading listings…</p>}
      {active?.failed && <p role="alert">Listings could not be loaded.</p>}
      {active && !active.failed && !active.rows.length && <p>There are no listings on this page.</p>}
      {active && active.rows.length > 0 && (
        <ul className="staff-records">
          {active.rows.slice(0, pageSize).map((listing) => (
            <li key={listing.id} className="staff-card staff-record">
              <div>
                <h3>{listing.address}</h3>
                <p>{listing.suburb} · {listing.type === "buy" ? "For sale" : "For rent"} · {listing.published ? "Published" : "Draft"}</p>
              </div>
              <div className="staff-actions">
                <button className="staff-secondary" type="button" disabled={busy || editing !== undefined} aria-label={`Edit ${listing.address}`} onClick={() => edit(listing)}>Edit</button>
                <button className="staff-text-action" type="button" disabled={busy || editing !== undefined} aria-label={`Delete ${listing.address}`} onClick={() => void remove(listing)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {(page > 0 || (active?.rows.length ?? 0) > pageSize) && (
        <div className="staff-actions">
          <button type="button" className="staff-secondary" disabled={busy || page === 0 || editing !== undefined} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1}</span>
          <button type="button" className="staff-secondary" disabled={busy || (active?.rows.length ?? 0) <= pageSize || editing !== undefined} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
