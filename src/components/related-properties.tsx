"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PropertyCard } from "@/components/property-card";
import { properties, type Property } from "@/lib/properties";
import { getSupabase, listingSummary, toProperty } from "@/lib/supabase";
import styles from "@/app/properties/[id]/property-detail.module.css";

type CurrentProperty = Pick<Property, "id" | "type" | "category" | "suburb" | "bedrooms">;

function sampleMatches(property: CurrentProperty) {
  return properties.filter((candidate) => candidate.type === property.type && candidate.id !== property.id).sort((first, second) =>
    Number(second.suburb.toLowerCase() === property.suburb.toLowerCase()) - Number(first.suburb.toLowerCase() === property.suburb.toLowerCase())
    || Number(second.category === property.category) - Number(first.category === property.category)
    || Math.abs(first.bedrooms - property.bedrooms) - Math.abs(second.bedrooms - property.bedrooms)
    || second.listedOn.localeCompare(first.listedOn),
  ).slice(0, 3);
}

export function RelatedProperties({ property, live }: { property: CurrentProperty; live: boolean }) {
  const [result, setResult] = useState<{ id: string; matches: Property[] }>();

  useEffect(() => {
    const client = live && getSupabase();
    if (!client) return;
    const controller = new AbortController();
    void client.rpc("nexa_related_listings", { target_listing_id: property.id }).select(listingSummary)
      .abortSignal(controller.signal).then(({ data }) => {
        if (!controller.signal.aborted) setResult({ id: property.id, matches: data?.map(toProperty) ?? [] });
      });
    return () => controller.abort();
  }, [live, property.id]);

  const matches = live ? (result?.id === property.id ? result.matches : undefined) : sampleMatches(property);

  return (
    <section className={styles.related} aria-labelledby="related-properties-title">
      <header className={styles.relatedHeader}>
        <h2 id="related-properties-title">Similar properties</h2>
        <Link href={`/?type=${property.type}#listings`}>{property.type === "buy" ? "Browse homes for sale" : "Browse rentals"} <span aria-hidden="true">→</span></Link>
      </header>
      {matches && (matches.length > 0
        ? <div className="property-grid">{matches.map((candidate) => <PropertyCard key={candidate.id} property={candidate} live={live} />)}</div>
        : <p className={styles.relatedEmpty}>There are no similar listings available right now.</p>)}
    </section>
  );
}
