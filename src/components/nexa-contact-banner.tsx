import Image from "next/image";
import Link from "next/link";
import { publicPath } from "@/lib/site-paths";

export function NexaContactBanner() {
  return (
    <section className="contact-banner" aria-labelledby="contact-banner-title">
      <Image src={publicPath("/properties/hero.jpg")} alt="" fill sizes="100vw" className="contact-photo object-cover" />
      <div className="shell contact-banner-copy">
        <h2 id="contact-banner-title">Let’s talk property.</h2>
        <p>Have a question about buying, selling, renting or managing a home in Adelaide?</p>
        <Link href="/contact" className="nexa-button">Contact us <span aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}
