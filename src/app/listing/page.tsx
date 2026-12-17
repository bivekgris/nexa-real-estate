import type { Metadata } from "next";
import { Suspense } from "react";
import { LivePropertyDetail, ListingMessage } from "@/components/live-property-detail";

export const metadata: Metadata = { title: "Property listing | NEXA" };

export default function ListingPage() {
  return (
    <Suspense fallback={<ListingMessage>Loading property…</ListingMessage>}>
      <LivePropertyDetail />
    </Suspense>
  );
}
