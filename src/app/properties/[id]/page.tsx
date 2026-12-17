import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { properties } from "@/lib/properties";
import { PropertyDetail } from "@/components/property-detail";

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
  return <PropertyDetail property={property} />;
}
