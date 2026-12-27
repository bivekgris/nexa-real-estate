import { mediaPreviewUrl } from "@/lib/site-content";

export function MediaPhoto({ src, alt, className, mobilePreview = false, eager = false }: {
  src: string; alt: string; className?: string; mobilePreview?: boolean; eager?: boolean;
}) {
  const preview = mobilePreview ? mediaPreviewUrl(src) : src;
  return (
    <picture className="media-picture">
      {preview !== src && <source media="(max-width: 700px)" srcSet={preview} />}
      {/* The uploads already have responsive variants, including on GitHub Pages. */}
      <img className={className} src={src} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
    </picture>
  );
}
