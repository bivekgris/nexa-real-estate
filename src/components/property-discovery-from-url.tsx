"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { parsePropertyFilters, type Property } from "@/lib/properties";
import { backendConfigured, getSupabase, listingSummary, toProperty } from "@/lib/supabase";
import { PropertyDiscovery, type ListingSource } from "./property-discovery";

export function PropertyDiscoveryFromUrl() {
  const query = useSearchParams();
  const [listings, setListings] = useState<ListingSource | undefined>(
    backendConfigured ? { status: "loading" } : undefined,
  );

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    const controller = new AbortController();

    const loadListings = async () => {
      const rows: Property[] = [];
      const pageSize = 100;
      for (let start = 0; ; start += pageSize) {
        const { data, error } = await supabase.from("listings").select(listingSummary).eq("published", true)
          .order("listed_on", { ascending: false }).order("id")
          .range(start, start + pageSize - 1).abortSignal(controller.signal);
        if (controller.signal.aborted) return;
        if (error) {
          setListings({ status: "error" });
          return;
        }
        rows.push(...data.map(toProperty));
        if (data.length < pageSize) break;
      }
      setListings({ status: "ready", properties: rows });
    };

    void loadListings();
    return () => controller.abort();
  }, []);

  function readSingleValue(name: string) {
    const values = query.getAll(name);
    return values.length === 1 ? values[0] : undefined;
  }

  const filters = parsePropertyFilters({
    type: readSingleValue("type"),
    suburb: readSingleValue("suburb"),
    beds: readSingleValue("beds"),
  });

  return <PropertyDiscovery filters={filters} listings={listings} />;
}
