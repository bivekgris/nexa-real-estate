import { Readable } from "node:stream";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import { dirname, extname, join } from "node:path";
import { pipeline } from "node:stream/promises";

const mimeTypes = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".pdf": "application/pdf" };

export function localMediaStorage(root) {
  function location(bucket, key) {
    if (bucket === "nexa-media" && /^(banner|listings|agents|floor-plans)\/[a-f0-9-]+\.(jpg|png|webp|mp4|pdf)$/.test(key)) return join(root, key);
    if (bucket === "nexa-photos" && /^(banner|listings|agents|floor-plans)\/[a-f0-9-]+\/(full|preview)\.webp$/.test(key)) return join(root, bucket, key);
    throw new Error("Invalid local media path");
  }

  async function headObject(bucket, key) {
    const file = await stat(location(bucket, key));
    return {
      size: file.size, contentLength: file.size, mimetype: mimeTypes[extname(key)],
      lastModified: file.mtime, eTag: `"${file.size}-${file.mtimeMs}"`, cacheControl: "public, max-age=3600",
    };
  }

  async function getObject(bucket, key) {
    const metadata = await headObject(bucket, key);
    const body = Readable.toWeb(createReadStream(location(bucket, key)));
    return { metadata, httpStatusCode: 200, body };
  }

  return {
    driver: root,
    headObject,
    getObject,
    async uploadObject(bucket, key, _version, body) {
      const path = location(bucket, key);
      await mkdir(dirname(path), { recursive: true });
      try {
        await pipeline(body instanceof Uint8Array ? [body] : body, createWriteStream(path, { flags: "wx" }));
      } catch (error) {
        if (error.code !== "EEXIST") await rm(path, { force: true });
        throw error;
      }
      return headObject(bucket, key);
    },
    async deleteObject(bucket, key) {
      await rm(location(bucket, key), { force: true });
    },
  };
}
