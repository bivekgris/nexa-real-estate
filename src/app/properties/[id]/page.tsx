import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { properties } from "@/lib/properties";
import { publicPath } from "@/lib/site-paths";
import styles from "./property-detail.module.css";

type PropertyPageProps = { params: Promise<{ id: string }> };

function getProperty(id: string) {
  const property = properties.find((listing) => listing.id === id);
  if (!property) notFound();
  return property;
}

export function generateStaticParams() {
  return properties.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PropertyPageProps): Promise<Metadata> {
  const { id } = await params;
  const property = getProperty(id);

  return {
    title: `${property.address}, ${property.suburb} | NEXA`,
    description: property.description,
  };
}

export default async function PropertyPage({ params }: PropertyPageProps) {
  const { id } = await params;
  const property = getProperty(id);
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

      <div className={styles.photo}>
        <Image
          src={publicPath(property.image)}
          alt={property.imageDescription}
          fill
          preload
          sizes="(max-width: 639px) calc(100vw - 24px), (max-width: 1328px) calc(100vw - 48px), 1280px"
        />
      </div>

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
