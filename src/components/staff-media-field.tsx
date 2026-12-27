"use client";

import { isMediaSource, mediaBucket, type MediaFolder, type MediaKind } from "@/lib/site-content";
import type { NexaBackend } from "@/lib/supabase";

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "application/pdf": "pdf" };
const images = ["image/jpeg", "image/png", "image/webp"];
const formats = {
  image: { types: images, description: "JPG, PNG or WebP", upload: "a photo", size: 8 },
  video: { types: ["video/mp4"], description: "MP4", upload: "an MP4", size: 20 },
  "floor plan": { types: [...images, "application/pdf"], description: "PDF, JPG, PNG or WebP", upload: "a floor plan", size: 8 },
};

export function StaffMediaField({ name, label, kind, value = "", optional = false }: {
  name: string; label: string; kind: MediaKind; value?: string; optional?: boolean;
}) {
  const format = formats[kind];
  return (
    <fieldset className="crm-media-field">
      <legend>{label} {optional && <span className="form-optional">(optional)</span>}</legend>
      <label>Upload {format.upload}<input type="file" name={`${name}_file`} accept={format.types.join(",")} /></label>
      <p className="crm-field-hint">{format.description} up to {format.size} MB. Uploaded files have public URLs.</p>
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

  const format = formats[kind];
  const extension = extensions[file.type];
  if (!format.types.includes(file.type) || file.size > format.size * 1024 * 1024) {
    throw new Error(`Choose a ${format.description} file up to ${format.size} MB.`);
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
