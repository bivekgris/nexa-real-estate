"use client";

import { useRef, useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import { photoTypes, validateMediaFile } from "@/components/staff-media-field";
import { isMediaSource, maxGalleryPhotos, mediaUrl } from "@/lib/site-content";

export type GalleryEntry = { id: number; source: string; file?: File };

export function StaffGalleryField({ photos, setPhotos }: { photos: GalleryEntry[]; setPhotos: Dispatch<SetStateAction<GalleryEntry[]>> }) {
  const nextId = useRef(photos.length);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const remaining = Math.max(0, maxGalleryPhotos - photos.length);

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    if (files.length > remaining) { setError(`Choose up to ${remaining} more ${remaining === 1 ? "photo" : "photos"}.`); return; }
    try {
      files.forEach((file) => validateMediaFile(file, "image"));
      const entries = files.map((file) => ({ id: nextId.current++, source: "", file }));
      setPhotos((current) => [...current, ...entries]);
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "These photos could not be added.");
    }
  }

  function addLink() {
    const source = url.trim();
    if (!isMediaSource(source, "listings", "image")) { setError("Enter a public HTTPS URL for the photo."); return; }
    if (photos.some((photo) => photo.source === source)) { setError("This link is already in the gallery."); return; }
    const id = nextId.current++;
    setPhotos((current) => [...current, { id, source }]);
    setUrl("");
    setError("");
  }

  function move(index: number, direction: number) {
    setPhotos((current) => {
      const next = current.slice();
      const destination = index + direction;
      [next[index], next[destination]] = [next[destination], next[index]];
      return next;
    });
  }

  return (
    <fieldset className="crm-media-field staff-gallery-field">
      <legend>Gallery photos ({photos.length}/{maxGalleryPhotos})</legend>
      <label>Choose gallery photos<input type="file" multiple accept={photoTypes.join(",")} disabled={!remaining} onChange={chooseFiles} /></label>
      <p className="crm-field-hint">Select several JPG, PNG or WebP files at once. Each photo is automatically resized and compressed when you save.</p>
      {photos.length > 0 && <ol className="staff-gallery-list">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            {photo.file ? <span title={photo.file.name}>{photo.file.name}</span> : <a href={mediaUrl(photo.source)} target="_blank" rel="noreferrer">View photo {index + 1} ↗</a>}
            <div className="staff-gallery-actions">
              <button className="staff-secondary" type="button" aria-label={`Move photo ${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
              <button className="staff-secondary" type="button" aria-label={`Move photo ${index + 1} down`} disabled={index === photos.length - 1} onClick={() => move(index, 1)}>↓</button>
              <button className="staff-text-action" type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => { setPhotos((current) => current.filter((entry) => entry.id !== photo.id)); setError(""); }}>Remove</button>
            </div>
          </li>
        ))}
      </ol>}
      {remaining > 0 && <div className="staff-gallery-link">
        <label>Or add a photo URL<input type="text" value={url} maxLength={2048} placeholder="https://…" onChange={(event) => setUrl(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter") { event.preventDefault(); addLink(); }
        }} /></label>
        <button className="staff-secondary" type="button" onClick={addLink}>Add photo link</button>
      </div>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </fieldset>
  );
}
