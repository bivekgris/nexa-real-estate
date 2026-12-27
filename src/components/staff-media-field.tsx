"use client";

import { optimisePhoto } from "@/lib/optimise-photo";
import { isMediaSource, mediaBucket, photoBucket, type MediaFolder, type MediaKind } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const formats = {
  image: { types: photoTypes, hint: "JPG, PNG or WebP up to 24 MB. Photos are automatically resized and compressed.", upload: "a photo" },
  video: { types: ["video/mp4"], hint: "MP4 up to 20 MB.", upload: "an MP4" },
  "floor plan": { types: [...photoTypes, "application/pdf"], hint: "PDF up to 8 MB or an image up to 24 MB. Images are automatically compressed.", upload: "a floor plan" },
};

export function StaffMediaField({ name, label, kind, value = "", optional = false }: {
  name: string; label: string; kind: MediaKind; value?: string; optional?: boolean;
}) {
  const format = formats[kind];
  return (
    <fieldset className="crm-media-field">
      <legend>{label} {optional && <span className="form-optional">(optional)</span>}</legend>
      <label>Upload {format.upload}<input type="file" name={`${name}_file`} accept={format.types.join(",")} /></label>
      <p className="crm-field-hint">{format.hint} Uploaded files have public URLs.</p>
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

  if (!(file instanceof File) || !file.name) {
    if ((!value && required) || (value && !isMediaSource(value, folder, kind))) {
      throw new Error(`Upload a valid ${kind} or use a public HTTPS URL.`);
    }
    return async () => value;
  }

  const upload = prepareMediaUpload(file, folder, kind);
  return async (client: NexaBackend) => {
    const reference = await upload(client);
    const urlField = form.elements.namedItem(name);
    const fileField = form.elements.namedItem(`${name}_file`);
    if (urlField instanceof HTMLInputElement) urlField.value = reference;
    if (fileField instanceof HTMLInputElement) fileField.value = "";
    return reference;
  };
}

export function validateMediaFile(file: File, kind: MediaKind) {
  const size = file.type === "video/mp4" ? 20 : file.type === "application/pdf" ? 8 : 24;
  if (!formats[kind].types.includes(file.type) || !file.size || file.size > size * 1024 * 1024) {
    throw new Error(`“${file.name}” could not be added. ${formats[kind].hint}`);
  }
}

export function prepareMediaUpload(file: File, folder: MediaFolder, kind: MediaKind) {
  validateMediaFile(file, kind);

  return async (client: NexaBackend) => {
    const id = crypto.randomUUID();
    if (photoTypes.includes(file.type)) {
      const { full, preview } = await optimisePhoto(file, folder);
      const path = `${folder}/${id}`;
      const storage = client.storage.from(photoBucket);
      for (const [variant, photo] of [["preview", preview], ["full", full]] as const) {
        const { error } = await storage.upload(`${path}/${variant}.webp`, photo, { contentType: "image/webp", cacheControl: "31536000" });
        if (error) throw new Error(`“${file.name}” could not be uploaded. Try again shortly.`);
      }
      return `${photoBucket}/${path}/full.webp`;
    }

    const extension = file.type === "application/pdf" ? "pdf" : "mp4";
    const key = `${folder}/${id}.${extension}`;
    const { error } = await client.storage.from(mediaBucket).upload(key, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) throw new Error(`“${file.name}” could not be uploaded. Try again shortly.`);
    return `${mediaBucket}/${key}`;
  };
}
