import Image from "next/image";
import Link from "next/link";
import type { Property } from "@/lib/properties";
import { mediaPreviewUrl } from "@/lib/site-content";
import { publicPath } from "@/lib/site-paths";

export function PropertyCard({ property, live = false }: { property: Property; live?: boolean }) {
  const titleId = `listing-${property.id}`;

  return (
    <article className="property-card">
      <Link className="property-card-link" href={live ? `/listing?id=${property.id}` : `/properties/${property.id}`} aria-labelledby={titleId}>
        <div className="property-photo">
          {property.image && (
            <Image
              src={live ? mediaPreviewUrl(property.image) : publicPath(property.image)}
              alt={property.imageDescription}
              fill
              unoptimized={live || undefined}
              sizes="(max-width: 639px) 95vw, (max-width: 959px) 48vw, (max-width: 1280px) 33vw, 400px"
              className="object-cover"
            />
          )}
          <span className="listing-tag">
            {property.type === "buy" ? "For sale" : "For rent"}
          </span>
          <div className="property-copy">
            <p className="property-price">{property.price}</p>
            <h3 id={titleId}>
              {property.address} <span aria-hidden="true">→</span>
            </h3>
            <p className="property-location">{property.suburb}, SA</p>
          </div>
        </div>
        <p className="property-features">
          <span>{property.bedrooms} bed</span>
          <span>{property.bathrooms} bath</span>
          <span>{property.carSpaces} {property.carSpaces === 1 ? "car space" : "car spaces"}</span>
        </p>
      </Link>
    </article>
  );
}
