import Link from "next/link";
import { AboutNexa } from "@/components/about-nexa";
import { AppraisalHighlights } from "@/components/appraisal-highlights";
import { HeroBanner } from "@/components/hero-banner";
import { NexaContactBanner } from "@/components/nexa-contact-banner";
import { NexaServices } from "@/components/nexa-services";
import { PropertyCard } from "@/components/property-card";
import { PropertyGuides } from "@/components/property-guides";
import { bedroomOptions, filterProperties, type ListingType, type Property, type PropertyFilters } from "@/lib/properties";
import { publicPath } from "@/lib/site-paths";

const listingTypes = [
  { value: "", label: "All properties" },
  { value: "buy", label: "Buy" },
  { value: "rent", label: "Rent" },
];

function listingHref(type: ListingType | "", suburb: string, minBeds: number) {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (suburb) params.set("suburb", suburb);
  if (minBeds) params.set("beds", String(minBeds));

  const search = params.toString();
  return search ? `/?${search}#listings` : "/#listings";
}

export type ListingSource = { status: "loading" | "error" } | { status: "ready"; properties: Property[] };

export function PropertyDiscovery({ filters, listings }: { filters: PropertyFilters; listings?: ListingSource }) {
  const { type, suburb, minBeds } = filters;
  const showResults = !listings || listings.status === "ready";
  const results = showResults
    ? filterProperties(type, suburb, minBeds, listings?.status === "ready" ? listings.properties : undefined)
    : [];
  const isFiltered = Boolean(type || suburb || minBeds);
  const resultLabel = results.length === 1 ? "property" : "properties";

  return (
    <main id="main">
      <section className="discovery" aria-labelledby="hero-title">
        <div className="shell discovery-content">
          <header className="discovery-intro">
            <p className="eyebrow intro-location">Adelaide real estate</p>
            <h1 id="hero-title">Find your place <span>in Adelaide.</span></h1>
            <p>Browse homes for sale and rent across Adelaide, from the city to the coast.</p>
          </header>

          <form key={listingHref(type, suburb, minBeds)} id="search" className="search-form" action={publicPath("/#listings")} method="get" aria-label="Find a property">
            <fieldset className="search-types">
              <legend className="sr-only">Listing type</legend>
              {listingTypes.map((listingType) => (
                <label key={listingType.value} className="search-choice">
                  <input className="sr-only" type="radio" name="type" value={listingType.value} defaultChecked={type === listingType.value} />
                  <span>{listingType.label}</span>
                </label>
              ))}
            </fieldset>

            <div className="search-fields">
              <label className="search-field">
                <span>Suburb</span>
                <input type="search" name="suburb" defaultValue={suburb} placeholder="e.g. Norwood" maxLength={60} />
              </label>
              <label className="search-field">
                <span>Min. bedrooms</span>
                <select name="beds" defaultValue={minBeds ? String(minBeds) : ""}>
                  <option value="">Any</option>
                  {bedroomOptions.map((beds) => <option key={beds} value={beds}>{beds}+</option>)}
                </select>
              </label>
              <button type="submit" className="search-button">
                <span className="search-icon" aria-hidden="true" /> Search <span className="sr-only">properties</span>
              </button>
            </div>
          </form>
        </div>
        <HeroBanner />
      </section>

      <AboutNexa />
      <NexaServices />

      <section id="listings" className="listings" aria-labelledby="listings-title">
        <div className="shell">
          <div className="listings-heading">
            <div>
              <h2 id="listings-title" className="information-heading">{isFiltered ? "Search results" : "Latest properties"}</h2>
              {showResults && <p className="listings-count">{results.length} {resultLabel}{suburb && ` · ${suburb}`}{minBeds > 0 && ` · ${minBeds}+ beds`}</p>}
            </div>
            <div className="listing-filters" role="group" aria-label="Filter by listing type">
              <Link href={listingHref("", suburb, minBeds)} aria-current={!type ? "true" : undefined}>All</Link>
              <Link href={listingHref("buy", suburb, minBeds)} aria-current={type === "buy" ? "true" : undefined}>For sale</Link>
              <Link href={listingHref("rent", suburb, minBeds)} aria-current={type === "rent" ? "true" : undefined}>For rent</Link>
            </div>
          </div>

          {listings?.status === "loading" && <p className="empty-state" role="status">Loading properties…</p>}
          {listings?.status === "error" && <p className="empty-state" role="status">Properties are temporarily unavailable. Please try again shortly.</p>}
          {showResults && (results.length ? (
            <div className="property-grid">
              {results.map((property) => <PropertyCard key={property.id} property={property} live={Boolean(listings)} />)}
            </div>
          ) : (
            <div className="empty-state">
              <p>{isFiltered ? "No properties match this search. Try changing one of the filters." : "New properties will appear here when they’re listed."}</p>
              {isFiltered && <Link href="/#listings">Clear filters</Link>}
            </div>
          ))}
        </div>
      </section>

      <AppraisalHighlights />
      <PropertyGuides />
      <NexaContactBanner />
    </main>
  );
}
