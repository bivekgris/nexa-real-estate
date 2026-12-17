import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = { title: "Contact us | NEXA" };

export default function ContactPage() {
  return (
    <main id="main" className="shell appraisal-page">
      <div className="appraisal-page-copy">
        <Link className="appraisal-back" href="/">← Back to NEXA</Link>
        <h1>Contact us</h1>
        <p>Have a question about buying, selling, renting or managing a home in Adelaide? Tell us a little about what you’re planning.</p>
        <h2>Looking for an appraisal?</h2>
        <p>See what to prepare for a <Link className="contact-inline-link" href="/appraisal?type=sale">sales appraisal</Link> or a <Link className="contact-inline-link" href="/appraisal?type=rental">rental appraisal</Link>.</p>
      </div>
      <ContactForm />
    </main>
  );
}
