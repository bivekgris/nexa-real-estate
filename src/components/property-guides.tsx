"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { publicPath } from "@/lib/site-paths";

const guidePhotos = [
  "/properties/henley.jpg",
  "/hero/home-interior.webp",
  "/services/managing.webp",
];

const guides = [
  {
    id: "buy", label: "Buy", intro: "Build a shortlist and know what to check when you see a home in person.",
    href: "/?type=buy#listings", action: "Browse homes for sale",
    topics: [
      { title: "Make a shortlist", points: ["Choose the suburbs and travel times that work for a typical week.", "Separate must-haves from features you could add later.", "Keep notes in the same format for each home so comparisons are easier."] },
      { title: "Walk through an inspection", points: ["Look at storage, natural light and whether your furniture would fit.", "Check the approach to the front door, stairs and parking.", "Write down what you want to revisit on a second look."] },
      { title: "Prepare your questions", points: ["Ask about recent repairs, what is included and the seller’s preferred timing.", "Make a list of questions to take to your conveyancer or inspector.", "Keep the answers with your notes for that property."] },
    ],
  },
  {
    id: "sell", label: "Sell", intro: "Think through your timing, the property’s condition and what you want from an agent.",
    href: "/appraisal?type=sale", action: "Explore a sales appraisal",
    topics: [
      { title: "Get ready for an appraisal", points: ["Note improvements, parking, storage and any features that photos might miss.", "Gather questions about nearby sales and how comparable they are.", "Think about your ideal sale timing before discussing a plan."] },
      { title: "Prepare for photos and viewings", points: ["Clear walkways and surfaces so visitors can see how rooms connect.", "Make a short list of maintenance jobs you can finish before the first viewing.", "Agree on viewing times that work for everyone living in the home."] },
      { title: "Compare agency proposals", points: ["Ask what each proposal includes and what would cost extra.", "Ask who will handle enquiries, inspections and updates.", "Compare the reasoning behind each suggested sale approach."] },
    ],
  },
  {
    id: "rent", label: "Rent", intro: "Compare rentals using the details that will matter after you move in.",
    href: "/?type=rent#listings", action: "Browse homes for rent",
    topics: [
      { title: "Check the everyday basics", points: ["Ask what is included, such as parking, appliances or storage.", "Check mobile reception and picture where you would work or study.", "Walk the route to shops or public transport if you’ll use it regularly."] },
      { title: "Get ready to apply", points: ["Ask the advertised contact what they need and where to submit it.", "Check that your references are happy to be contacted.", "Keep a record of the properties you’ve applied for and their move-in dates."] },
      { title: "Plan the move", points: ["Measure doorways and larger furniture before booking a mover.", "Confirm the key handover and ask who to contact about repairs.", "Make a list of services and address updates to organise."] },
    ],
  },
  {
    id: "invest", label: "Invest", intro: "Compare how properties might work as rentals and what each would take to manage.",
    href: "/appraisal?type=rental", action: "Explore a rental appraisal",
    topics: [
      { title: "Compare similar rentals", points: ["Look at nearby homes with similar bedrooms, condition and parking.", "Note the differences that could affect how renters use the home.", "Ask how recent the examples are and what was included in the rent."] },
      { title: "List the running costs", points: ["Make room for maintenance, insurance and periods between renters in your comparison.", "Flag upcoming repairs and ask for more detail where costs are unclear.", "Bring your assumptions to a qualified adviser before making a decision."] },
      { title: "Ask about property management", points: ["Find out who would coordinate repairs and how you’d be updated.", "Ask what is included in the management fee and what is charged separately.", "Discuss how the manager would prepare the property for its next renter."] },
    ],
  },
];

export function PropertyGuides() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const nextIndex = {
      ArrowLeft: (index + guides.length - 1) % guides.length,
      ArrowRight: (index + 1) % guides.length,
      Home: 0,
      End: guides.length - 1,
    }[event.key as "ArrowLeft" | "ArrowRight" | "Home" | "End"];

    if (nextIndex === undefined) return;
    event.preventDefault();
    setActiveIndex(nextIndex);
    tabs.current[nextIndex]?.focus();
  }

  return (
    <section id="guides" className="property-guides" aria-labelledby="guides-title">
      <div className="shell">
        <div className="guides-heading">
          <h2 id="guides-title" className="information-heading">Property guides for Adelaide</h2>
          <div className="guide-tabs" role="tablist" aria-label="Property guide topics">
            {guides.map((guide, index) => (
              <button
                key={guide.id}
                ref={(element) => { tabs.current[index] = element; }}
                id={`guide-tab-${guide.id}`}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-controls={`guide-${guide.id}`}
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={() => setActiveIndex(index)}
                onKeyDown={(event) => moveTab(event, index)}
              >{guide.label}</button>
            ))}
          </div>
        </div>
        {guides.map((guide, index) => (
          <div key={guide.id} id={`guide-${guide.id}`} role="tabpanel" aria-labelledby={`guide-tab-${guide.id}`} hidden={index !== activeIndex}>
            <p className="guide-intro">{guide.intro}</p>
            <div className="guide-topics">
              {guide.topics.map((topic, topicIndex) => (
                <details key={topic.title} className="guide-topic">
                  <summary>
                    <Image src={publicPath(guidePhotos[topicIndex])} alt="" fill sizes="(max-width: 719px) 95vw, (max-width: 1328px) 32vw, 410px" className="object-cover" />
                    <span>{topic.title}</span>
                  </summary>
                  <ul>{topic.points.map((point) => <li key={point}>{point}</li>)}</ul>
                </details>
              ))}
            </div>
            <Link href={guide.href} className="nexa-text-link guide-action">{guide.action} <span aria-hidden="true">→</span></Link>
          </div>
        ))}
      </div>
    </section>
  );
}
