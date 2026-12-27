import type { Metadata } from "next";
import { Suspense } from "react";
import { ManagedPage } from "@/components/managed-page";

export const metadata: Metadata = { title: "NEXA | Adelaide Real Estate" };

export default function ContentPage() {
  return (
    <main id="main" className="shell managed-page">
      <Suspense fallback={<p role="status">Loading page…</p>}>
        <ManagedPage />
      </Suspense>
    </main>
  );
}
