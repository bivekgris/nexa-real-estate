import Image from "next/image";
import Link from "next/link";
import { publicPath } from "@/lib/site-paths";

export function AboutNexa() {
  return (
    <section id="about" className="shell about-nexa" aria-labelledby="about-title">
      <div className="about-copy">
        <p className="eyebrow">Who we are</p>
        <h2 id="about-title">A clearer way to find your next home</h2>
        <p>
          We’re NEXA. We bring Adelaide homes for sale and rent together in one place, with clear prices,
          photos and the details that help you compare. From the city to the coast, explore the homes and
          neighbourhoods that suit you at your own pace.
        </p>
        <Link href="/#listings" className="about-link">
          Browse all properties <span aria-hidden="true">→</span>
        </Link>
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
