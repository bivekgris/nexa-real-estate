"use client";

import { useSearchParams } from "next/navigation";
import { parsePropertyFilters } from "@/lib/properties";
import { PropertyDiscovery } from "./property-discovery";

export function PropertyDiscoveryFromUrl() {
  const query = useSearchParams();

  function readSingleValue(name: string) {
    const values = query.getAll(name);
    return values.length === 1 ? values[0] : undefined;
  }

  const filters = parsePropertyFilters({
    type: readSingleValue("type"),
    suburb: readSingleValue("suburb"),
    beds: readSingleValue("beds"),
  });

  return <PropertyDiscovery filters={filters} />;
}
