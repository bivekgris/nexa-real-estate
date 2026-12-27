import Image from "next/image";
import Link from "next/link";
import { HomeLoanCalculator } from "@/components/home-loan-calculator";
import { ListingGallery } from "@/components/listing-gallery";
import { numericListingPrice } from "@/lib/home-loan";
import type { Property, PublicAgent } from "@/lib/properties";
import { publicPath } from "@/lib/site-paths";
import styles from "@/app/properties/[id]/property-detail.module.css";

export function PropertyDetail({ property, live = false }: { property: Property; live?: boolean }) {
  const forSale = property.type === "buy";
  const details = property.details;
  const mainPhoto = property.image && (live ? property.image : publicPath(property.image));
  const photos = [...new Set([mainPhoto, ...(details?.photos ?? [])].filter(Boolean))].map((src) => ({
    src,
    alt: src === mainPhoto ? property.imageDescription : `Additional view of ${property.address}`,
  }));
  const floorPlans = details?.floorPlans ?? [];
  const headline = details?.headline || "About this property";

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

      <ListingGallery photos={photos} hasFloorPlans={floorPlans.length > 0} live={live} />

      <div className={styles.overview}>
        <div className={styles.contentColumn}>
          <section className={styles.features} aria-label="Property features">
            <dl>
              <div><dt>Bedrooms</dt><dd>{property.bedrooms}</dd></div>
              <div><dt>Bathrooms</dt><dd>{property.bathrooms}</dd></div>
              <div><dt>Car spaces</dt><dd>{property.carSpaces}</dd></div>
              {details?.landArea && <div><dt>Land area</dt><dd>{details.landArea.toLocaleString("en-AU")} m²</dd></div>}
            </dl>
          </section>
          <section className={styles.description} aria-labelledby="about-property">
            <h2 id="about-property">{headline}</h2>
            {property.description.split(/\r?\n(?:[ \t]*\r?\n)+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </section>
          {floorPlans.length > 0 && <FloorPlans plans={floorPlans} address={property.address} />}
        </div>
        <aside className={styles.contactColumn} aria-label="Property enquiries">
          <AgentCard agent={details?.agent ?? null} address={`${property.address}, ${property.suburb}`} />
          {forSale && <a href="#loan-calculator" className={styles.calculatorLink}><span>Estimate your repayments</span><span aria-hidden="true">↓</span></a>}
        </aside>
      </div>
      {forSale && <HomeLoanCalculator propertyPrice={details?.calculatorPrice ?? numericListingPrice(property.price)} />}
    </main>
  );
}

function AgentCard({ agent, address }: { agent: PublicAgent | null; address: string }) {
  const subject = encodeURIComponent(`Property enquiry: ${address}`);
  const recipient = agent?.email.split("@").map(encodeURIComponent).join("@");
  return (
    <section className={styles.agent} aria-labelledby="contact-agent">
      <h2 id="contact-agent">{agent ? "Contact the agent" : "Ask about this property"}</h2>
      {agent ? (
        <>
          <div className={styles.agentProfile}>
            <div className={styles.agentPhoto} aria-hidden="true">
              {agent.photo_url
                ? <Image src={agent.photo_url} alt="" fill unoptimized sizes="68px" />
                : agent.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
            </div>
            <div><strong>{agent.name}</strong>{agent.job_title && <p>{agent.job_title}</p>}</div>
          </div>
          {agent.bio && <p className={styles.agentBio}>{agent.bio}</p>}
          <div className={styles.agentActions}>
            {agent.phone && <a href={`tel:${agent.phone.replace(/[^+\d]/g, "")}`}>Call agent</a>}
            {recipient && <a href={`mailto:${recipient}?subject=${subject}`}>Email agent</a>}
          </div>
        </>
      ) : (
        <div className={styles.agentActions}><Link href="/contact">Contact NEXA</Link></div>
      )}
    </section>
  );
}

function FloorPlans({ plans, address }: { plans: string[]; address: string }) {
  return (
    <section id="floor-plans" className={styles.floorPlans} aria-labelledby="floor-plans-title">
      <h2 id="floor-plans-title">{plans.length === 1 ? "Floor plan" : "Floor plans"}</h2>
      <div className={styles.planGrid}>
        {plans.map((source, index) => {
          const pdf = /\.pdf$/i.test(new URL(source).pathname);
          return (
            <a key={source} href={source} target="_blank" rel="noreferrer" className={styles.planCard}>
              {!pdf && <span className={styles.planImage}>
                <Image src={source} alt={`Floor plan ${index + 1} for ${address}`} fill unoptimized sizes="(max-width: 600px) 90vw, 420px" />
              </span>}
              <span>{plans.length === 1 ? "Open floor plan" : `Open floor plan ${index + 1}`}{pdf ? " (PDF)" : ""} <span aria-hidden="true">↗</span></span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
