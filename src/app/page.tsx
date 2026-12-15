import { Suspense } from "react";
import { PropertyDiscovery } from "@/components/property-discovery";
import { PropertyDiscoveryFromUrl } from "@/components/property-discovery-from-url";
import { parsePropertyFilters, type PropertyQuery } from "@/lib/properties";

export default async function HomePage({ searchParams }: { searchParams: Promise<PropertyQuery> }) {
  if (process.env.NEXA_GITHUB_PAGES === "true") {
    return (
      <Suspense fallback={<PropertyDiscovery filters={parsePropertyFilters({})} />}>
        <PropertyDiscoveryFromUrl />
      </Suspense>
    );
  }

  return <PropertyDiscovery filters={parsePropertyFilters(await searchParams)} />;
}
