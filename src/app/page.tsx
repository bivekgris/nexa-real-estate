import { Suspense } from "react";
import { PropertyDiscovery } from "@/components/property-discovery";
import { PropertyDiscoveryFromUrl } from "@/components/property-discovery-from-url";
import { parsePropertyFilters, type PropertyQuery } from "@/lib/properties";
import { backendConfigured } from "@/lib/supabase";

export default async function HomePage({ searchParams }: { searchParams: Promise<PropertyQuery> }) {
  if (process.env.NEXA_GITHUB_PAGES === "true" || backendConfigured) {
    return (
      <Suspense fallback={<PropertyDiscovery filters={parsePropertyFilters({})} listings={backendConfigured ? { status: "loading" } : undefined} />}>
        <PropertyDiscoveryFromUrl />
      </Suspense>
    );
  }

  return <PropertyDiscovery filters={parsePropertyFilters(await searchParams)} />;
}
