import Link from "next/link";

export function AboutNexa() {
  return (
    <section id="about" className="about-nexa" aria-labelledby="about-title">
      <div id="our-approach" className="shell about-layout">
        <h2 id="about-title">A new name in Adelaide real estate.</h2>
        <div className="about-copy">
          <p>
            We’re NEXA, a new Adelaide real estate brand. We help you compare homes, prepare for
            an inspection or appraisal, and decide what makes sense for your next move.
          </p>
          <Link href="/#services" className="about-link">Explore our services <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  );
}
