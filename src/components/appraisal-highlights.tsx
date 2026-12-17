import Image from "next/image";
import Link from "next/link";
import { publicPath } from "@/lib/site-paths";

const appraisalOptions = [
  {
    type: "sale",
    title: "Thinking about selling?",
    description: "Start with the questions you want answered. An appraisal conversation can cover similar homes, the features that set yours apart and the timing that works for you.",
    photo: "/properties/norwood.jpg",
    link: "Explore a sales appraisal",
  },
  {
    type: "rental",
    title: "Getting a home ready to rent?",
    description: "Look at how your property compares with nearby rentals, which updates are worth discussing and what you’d want from day-to-day property management.",
    photo: "/properties/bowden.jpg",
    link: "Explore a rental appraisal",
  },
];

export function AppraisalHighlights() {
  return (
    <section id="appraisals" className="shell appraisal-highlights" aria-labelledby="appraisals-title">
      <h2 id="appraisals-title" className="information-heading">Plan your next property move</h2>
      <div className="appraisal-highlights-grid">
        {appraisalOptions.map((option) => (
          <article key={option.type} className="appraisal-highlight">
            <div className="appraisal-highlight-photo">
              <Image src={publicPath(option.photo)} alt="" fill sizes="(max-width: 639px) 95vw, (max-width: 1328px) 48vw, 620px" className="object-cover" />
            </div>
            <div className="appraisal-highlight-copy">
              <h3>{option.title}</h3>
              <p>{option.description}</p>
              <Link className="nexa-text-link" href={`/appraisal?type=${option.type}`}>
                {option.link} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
