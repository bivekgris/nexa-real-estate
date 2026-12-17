import Image from "next/image";
import Link from "next/link";
import { publicPath } from "@/lib/site-paths";

export function AboutNexa() {
  return (
    <section id="about" className="shell about-nexa" aria-labelledby="about-title">
      <div className="about-copy">
        <p className="eyebrow">Who we are</p>
        <h2 id="about-title">A new name in Adelaide real estate</h2>
        <p>
          We’re NEXA, a new real estate brand focused on Adelaide. We’re building a place to explore homes,
          find practical answers and work out what to do next. Start with a guide, look through the listings
          or see what to bring to your first appraisal conversation.
        </p>
        <div className="about-actions">
          <Link href="/#guides" className="about-link">Explore property guides <span aria-hidden="true">→</span></Link>
          <Link href="/#listings" className="nexa-text-link">Browse all properties</Link>
        </div>
      </div>
      <div className="about-photo">
        <Image
          src={publicPath("/properties/hero.jpg")}
          alt="Contemporary sandstone home with warmly lit windows"
          fill
          sizes="(max-width: 639px) calc(100vw - 60px), (max-width: 1328px) 40vw, 540px"
          className="object-cover"
        />
      </div>
    </section>
  );
}
