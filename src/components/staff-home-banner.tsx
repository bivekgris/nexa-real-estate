"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { formText, mediaUpload, StaffMediaField } from "@/components/staff-media-field";
import { defaultBanner, type BannerRecord, type MediaKind } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

export function StaffHomeBanner({ client }: { client: NexaBackend }) {
  const [record, setRecord] = useState<BannerRecord | null>();
  const [reload, setReload] = useState(0);
  const [defaults, setDefaults] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void client.from("home_banner").select("*").eq("id", 1).abortSignal(controller.signal).maybeSingle().then(({ data }) => {
      if (!controller.signal.aborted) setRecord(data);
    });
    return () => controller.abort();
  }, [client, reload]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const mediaType = formText(fields, "media_type") === "image" ? "image" : "video";
    setBusy(true);
    setMessage("");
    setErrorMessage("");
    try {
      const source = mediaUpload(form, fields, "media_source", "banner", mediaType, true);
      const poster = mediaType === "video" ? mediaUpload(form, fields, "poster_source", "banner", "image") : null;
      const { data, error } = await client.from("home_banner").update({
        eyebrow: formText(fields, "eyebrow"), headline: formText(fields, "headline"), accent: formText(fields, "accent"),
        description: formText(fields, "description"), media_type: mediaType, media_source: await source(client),
        poster_source: poster ? await poster(client) : "",
      }).eq("id", record.id).eq("updated_at", record.updated_at).select("*").maybeSingle();
      if (error) throw new Error("The banner could not be saved. Check the fields and try again.");
      if (!data) throw new Error("The banner changed while you were editing it. Use Reload banner to get the latest version.");
      setRecord(data);
      setDefaults(false);
      setMessage("Homepage banner published.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The banner could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function reloadBanner() {
    setRecord(undefined);
    setDefaults(false);
    setErrorMessage("");
    setMessage("");
    setReload((value) => value + 1);
  }

  if (record === undefined) return <p role="status">Loading the homepage banner…</p>;
  if (!record) return <div className="staff-actions"><p role="alert">The banner could not be loaded.</p><button type="button" className="staff-secondary" onClick={reloadBanner}>Try again</button></div>;
  const banner = defaults ? defaultBanner : record;

  return (
    <section className="staff-panel cms-banner-panel">
      {message && <p role="status" className="form-preview-status">{message} <Link className="staff-text-action" href="/" target="_blank">View homepage ↗</Link></p>}
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      <form key={`${record.updated_at}-${defaults}`} className="nexa-form staff-card cms-banner-form" onSubmit={save}>
        <h2>Banner content</h2>
        <fieldset className="cms-form-fields" disabled={busy}>
          <div className="staff-fields">
            <label>Small heading<input name="eyebrow" required maxLength={60} defaultValue={banner.eyebrow} /></label>
            <label>Headline<input name="headline" required maxLength={100} defaultValue={banner.headline} /></label>
          </div>
          <label>Highlighted text <input name="accent" maxLength={80} defaultValue={banner.accent} /></label>
          <label>Description<textarea name="description" required rows={3} maxLength={260} defaultValue={banner.description} /></label>
          <BannerMedia initialKind={banner.media_type} source={banner.media_source} poster={banner.poster_source} />
        </fieldset>
        <div className="staff-actions">
          <button type="submit" className="nexa-button crm-primary" disabled={busy}>{busy ? "Saving…" : "Publish banner"}</button>
          <button type="button" className="staff-secondary" disabled={busy || defaults} onClick={() => setDefaults(true)}>Load default banner</button>
          <button type="button" className="staff-text-action" disabled={busy} onClick={reloadBanner}>Reload banner</button>
        </div>
      </form>
    </section>
  );
}

function BannerMedia({ initialKind, source, poster }: { initialKind: MediaKind; source: string; poster: string }) {
  const [kind, setKind] = useState(initialKind);
  return (
    <>
      <label>Banner format<select name="media_type" value={kind} onChange={(event) => setKind(event.target.value === "image" ? "image" : "video")}><option value="image">Image</option><option value="video">Video</option></select></label>
      <StaffMediaField key={kind} name="media_source" label={kind === "video" ? "Background video" : "Background image"} kind={kind} value={kind === initialKind ? source : ""} />
      {kind === "video" && <StaffMediaField name="poster_source" label="Still image before the video plays" kind="image" value={poster} optional />}
    </>
  );
}
