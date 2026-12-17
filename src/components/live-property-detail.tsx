"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PropertyDetail } from "@/components/property-detail";
import type { Property } from "@/lib/properties";
import { backendConfigured, getSupabase, toProperty } from "@/lib/supabase";

export function ListingMessage({ children }: { children: string }) {
  return (
    <main id="main" className="shell appraisal-page">
      <div className="appraisal-page-copy">
        <Link className="appraisal-back" href="/#listings">← Back to properties</Link>
        <h1>{children}</h1>
      </div>
    </main>
  );
}

function PublishedListing({ id }: { id: string }) {
  const [property, setProperty] = useState<Property | null | undefined>();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const controller = new AbortController();

    void supabase.from("listings").select("*").eq("id", id).eq("published", true)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) setHasError(true);
        else setProperty(data ? toProperty(data) : null);
      });

    return () => controller.abort();
  }, [id]);

  if (hasError) return <ListingMessage>This property is temporarily unavailable.</ListingMessage>;
  if (property === undefined) return <ListingMessage>Loading property…</ListingMessage>;
  if (property === null) return <ListingMessage>This property is no longer listed.</ListingMessage>;
  return <PropertyDetail property={property} live />;
}

export function LivePropertyDetail() {
  const id = useSearchParams().get("id");
  if (!backendConfigured || !id || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return <ListingMessage>This property is unavailable.</ListingMessage>;
  }
  return <PublishedListing key={id} id={id} />;
}
