import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppraisalForm } from "@/components/appraisal-form";

export const metadata: Metadata = { title: "Property appraisal | NEXA" };

export default function AppraisalPage() {
  return (
    <main id="main" className="shell appraisal-page">
      <div className="appraisal-page-copy">
        <Link className="appraisal-back" href="/">← Back to NEXA</Link>
        <h1>Book a free property appraisal</h1>
        <p>Tell us a little about your Adelaide property and whether you’re thinking of selling or leasing.</p>
        <h2>What to bring to the conversation</h2>
        <ul>
          <li>The property address or suburb</li>
          <li>Recent improvements or features worth highlighting</li>
          <li>Your plans and any questions about timing</li>
        </ul>
      </div>
      <Suspense fallback={<p className="nexa-form appraisal-form">Loading appraisal form…</p>}>
        <AppraisalForm />
      </Suspense>
    </main>
  );
}
