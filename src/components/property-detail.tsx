import Image from "next/image";
import Link from "next/link";
import type { Property } from "@/lib/properties";
import { publicPath } from "@/lib/site-paths";
import styles from "@/app/properties/[id]/property-detail.module.css";

export function PropertyDetail({ property, live = false }: { property: Property; live?: boolean }) {
  const forSale = property.type === "buy";

  return (
    <main id="main" className={`shell ${styles.page}`}>
      <Link href="/#listings" className={styles.backLink}>
        <span aria-hidden="true">←</span> Back to properties
      </Link>

      <header className={styles.heading}>
        <div>
          <p className={styles.category}>
            <span className={styles.status}>{forSale ? "For sale" : "For rent"}</span>
            {property.category}
          </p>
          <h1>{property.address}</h1>
          <p className={styles.location}>{property.suburb}, South Australia</p>
        </div>
        <div className={styles.price}>
          <p>{forSale ? "Price" : "Rent"}</p>
          <strong>{property.price}</strong>
        </div>
      </header>

      {property.image && <div className={styles.photo}>
        <Image
          src={live ? property.image : publicPath(property.image)}
          alt={property.imageDescription}
          fill
          unoptimized={live || undefined}
          preload
          sizes="(max-width: 639px) calc(100vw - 24px), (max-width: 1328px) calc(100vw - 48px), 1280px"
        />
      </div>}

      <div className={styles.overview}>
        <section className={styles.description} aria-labelledby="about-property">
          <h2 id="about-property">About this property</h2>
          <p>{property.description}</p>
        </section>
        <section className={styles.features} aria-labelledby="property-features">
          <h2 id="property-features">Property features</h2>
          <dl>
            <div><dt>Bedrooms</dt><dd>{property.bedrooms}</dd></div>
            <div><dt>Bathrooms</dt><dd>{property.bathrooms}</dd></div>
            <div><dt>Car spaces</dt><dd>{property.carSpaces}</dd></div>
          </dl>
        </section>
      </div>
    </main>
  );
}
