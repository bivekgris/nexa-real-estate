import Image from "next/image";
import Link from "next/link";
import { publicPath } from "@/lib/site-paths";

const services = [
  {
    title: "Buying a home",
    description: "Explore Adelaide homes for sale and start a shortlist for your next round of inspections.",
    image: "/services/buying.webp",
    action: "Browse homes for sale",
    href: "/?type=buy#listings",
  },
  {
    title: "Property management",
    description: "Start with a rental appraisal and discuss what it would take to prepare and manage your property.",
    image: "/services/managing.webp",
    action: "Explore a rental appraisal",
    href: "/appraisal?type=rental",
  },
  {
    title: "Finding a rental",
    description: "See Adelaide rentals and filter by suburb and bedrooms to narrow down your search.",
    image: "/services/renting.webp",
    action: "Browse rentals",
    href: "/?type=rent#listings",
  },
];

export function NexaServices() {
  return (
    <section id="services" className="shell nexa-services" aria-labelledby="services-title">
      <h2 id="services-title" className="information-heading">Our real estate services</h2>
      <div className="service-grid">
        {services.map((service) => (
          <article key={service.title} className="service-card">
            <div className="service-photo">
              <Image src={publicPath(service.image)} alt="" fill sizes="(max-width: 719px) 95vw, (max-width: 1328px) 32vw, 410px" className="object-cover" />
            </div>
            <div className="service-copy">
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <Link href={service.href} className="nexa-text-link">{service.action} <span aria-hidden="true">→</span></Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
