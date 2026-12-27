"use client";

import { isMediaSource, mediaBucket, type MediaFolder, type MediaKind } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4" };
const images = "image/jpeg,image/png,image/webp";
const limits = { image: 8, video: 20 };

export function StaffMediaField({ name, label, kind, value = "", optional = false }: {
  name: string; label: string; kind: MediaKind; value?: string; optional?: boolean;
}) {
  return (
    <fieldset className="crm-media-field">
      <legend>{label} {optional && <span className="form-optional">(optional)</span>}</legend>
      <label>Upload {kind === "video" ? "an MP4" : "a photo"}<input type="file" name={`${name}_file`} accept={kind === "video" ? "video/mp4" : images} /></label>
      <p className="crm-field-hint">{kind === "video" ? "MP4" : "JPG, PNG or WebP"} up to {limits[kind]} MB. Uploaded files have public URLs.</p>
      <label>Or use a media URL<input name={name} type="text" maxLength={2048} defaultValue={value} placeholder="https://…" /></label>
    </fieldset>
  );
}

export function formText(fields: FormData, name: string) {
  return String(fields.get(name) ?? "").trim();
}

export function mediaUpload(form: HTMLFormElement, fields: FormData, name: string, folder: MediaFolder, kind: MediaKind, required = false) {
  const file = fields.get(`${name}_file`);
  const value = formText(fields, name);

  if (!(file instanceof File) || !file.size) {
    if ((!value && required) || (value && !isMediaSource(value, folder, kind))) {
      throw new Error(`Upload a valid ${kind} or use a public HTTPS URL.`);
    }
    return async () => value;
  }

  const extension = extensions[file.type];
  if (!extension || (kind === "video") !== (extension === "mp4") || file.size > limits[kind] * 1024 * 1024) {
    throw new Error(`Choose ${kind === "video" ? "an MP4" : "a JPG, PNG or WebP"} up to ${limits[kind]} MB.`);
  }

  return async (client: NexaBackend) => {
    const key = `${folder}/${crypto.randomUUID()}.${extension}`;
    const { error } = await client.storage.from(mediaBucket).upload(key, file, { contentType: file.type });
    if (error) throw new Error(`The ${kind} could not be uploaded. Try again shortly.`);
    const reference = `${mediaBucket}/${key}`;
    const urlField = form.elements.namedItem(name);
    const fileField = form.elements.namedItem(`${name}_file`);
    if (urlField instanceof HTMLInputElement) urlField.value = reference;
    if (fileField instanceof HTMLInputElement) fileField.value = "";
    return reference;
  };
}
