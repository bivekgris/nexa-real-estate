import { publicPath } from "./site-paths";

export type BannerInput = {
  eyebrow: string;
  headline: string;
  accent: string;
  description: string;
  media_type: "image" | "video";
  media_source: string;
  poster_source: string;
};

export type BannerRecord = BannerInput & { id: number; updated_at: string };

export type PageInput = { slug: string; title: string; summary: string; body: string; published: boolean };
export type PageRecord = PageInput & { id: string; updated_at: string };

export type MenuInput = {
  label: string;
  placement: "header" | "footer";
  position: number;
  highlighted: boolean;
  visible: boolean;
  page_id: string | null;
  href: string | null;
};

export type MenuRecord = MenuInput & { id: string; updated_at: string };

export const defaultBanner: BannerInput = {
  eyebrow: "Adelaide real estate",
  headline: "Find your place",
  accent: "in Adelaide.",
  description: "Browse homes for sale and rent across Adelaide, from the city to the coast.",
  media_type: "video",
  media_source: "/hero/home-interior.mp4",
  poster_source: "/hero/home-interior.webp",
};

export const defaultNavigation = {
  header: [
    { label: "Buy", href: "/?type=buy#listings" },
    { label: "Rent", href: "/?type=rent#listings" },
    { label: "Services", href: "/#services" },
    { label: "About", href: "/#about" },
    { label: "Contact", href: "/contact" },
    { label: "Find a home", href: "/#search", highlighted: true },
  ],
  footer: [
    { label: "Property guides", href: "/#guides" },
    { label: "Appraisals", href: "/appraisal" },
    { label: "Contact us", href: "/contact" },
  ],
} satisfies Record<MenuInput["placement"], PublicMenuLink[]>;

export type PublicMenuLink = { id?: string; label: string; href: string; highlighted?: boolean };
export const pageSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function contentHref(slug: string) {
  return `/content/?page=${encodeURIComponent(slug)}`;
}

function httpsUrl(value: string) {
  if (!value.startsWith("https://") || /[\s\\]/.test(value) || !URL.canParse(value)) return false;
  const parsed = new URL(value);
  return Boolean(parsed.hostname && !parsed.username && !parsed.password);
}

export function isMenuHref(value: string) {
  return (value.startsWith("/") && !value.startsWith("//") && !/[\s\\]/.test(value)) || httpsUrl(value);
}

export const mediaBucket = "nexa-media";
export const photoBucket = "nexa-photos";
export type MediaFolder = "banner" | "listings" | "agents" | "floor-plans";
export type MediaKind = "image" | "video" | "floor plan";
const mediaReference = /^nexa-media\/(banner|listings|agents|floor-plans)\/[a-f0-9-]+\.(jpg|png|webp|mp4|pdf)$/;
const photoReference = /^nexa-photos\/(banner|listings|agents|floor-plans)\/[a-f0-9-]+\/full\.webp$/;
const storageBase = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const publicStorage = storageBase && `${storageBase}/storage/v1/object/public/`;

export const maxGalleryPhotos = 24;

export function isMediaSource(value: string, folder: MediaFolder, kind: MediaKind) {
  if (httpsUrl(value)) return true;
  if (folder === "banner" && value === (kind === "video" ? defaultBanner.media_source : defaultBanner.poster_source)) return true;
  if (photoReference.test(value)) return kind !== "video" && value.startsWith(`${photoBucket}/${folder}/`);
  if (!mediaReference.test(value) || !value.startsWith(`${mediaBucket}/${folder}/`)) return false;
  if (kind === "video") return value.endsWith(".mp4");
  return !value.endsWith(".mp4") && (kind === "floor plan" || !value.endsWith(".pdf"));
}

export function mediaUrl(value: string) {
  if (value === defaultBanner.media_source || value === defaultBanner.poster_source) return publicPath(value);
  if (publicStorage && (mediaReference.test(value) || photoReference.test(value))) return `${publicStorage}${value}`;
  return httpsUrl(value) ? value : "";
}

export function mediaPreviewUrl(url: string) {
  if (!publicStorage || !url.startsWith(publicStorage) || !photoReference.test(url.slice(publicStorage.length))) return url;
  return url.replace(/full\.webp$/, "preview.webp");
}
