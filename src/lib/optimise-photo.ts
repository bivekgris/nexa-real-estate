import type { MediaFolder } from "./site-content";

const propertyPhoto = { full: { edge: 1920, kib: 475 }, preview: { edge: 720, kib: 125 } };
const photoSizes = {
  banner: propertyPhoto,
  listings: propertyPhoto,
  agents: { full: { edge: 720, kib: 130 }, preview: { edge: 320, kib: 55 } },
  "floor-plans": { full: { edge: 2560, kib: 768 }, preview: { edge: 920, kib: 180 } },
} satisfies Record<MediaFolder, { full: PhotoSize; preview: PhotoSize }>;

type PhotoSize = { edge: number; kib: number };

async function encodePhoto(image: ImageBitmap, size: PhotoSize) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo for upload.");
  let scale = Math.min(1, size.edge / Math.max(image.width, image.height));

  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.9, 0.8, 0.7]) {
        const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
        if (photo?.type !== "image/webp") throw new Error("Use a browser that can create WebP images to upload photos.");
        if (photo.size <= size.kib * 1024) return photo;
      }
      scale *= 0.75;
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }

  throw new Error("The photo could not be made small enough. Choose a smaller image.");
}

export async function optimisePhoto(file: File, folder: MediaFolder) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(`“${file.name}” could not be opened. Choose a valid JPG, PNG or WebP image.`);
  });
  try {
    const sizes = photoSizes[folder];
    return { full: await encodePhoto(image, sizes.full), preview: await encodePhoto(image, sizes.preview) };
  } finally {
    image.close();
  }
}
