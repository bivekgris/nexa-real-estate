"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Property } from "@/lib/properties";
import { publicPath } from "@/lib/site-paths";

const rotationInterval = 6500;

export function HeroBanner({ slides }: { slides: readonly Property[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const slideCount = slides.length;

  useEffect(() => {
    if (!isPlaying || slideCount < 2) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) setActiveIndex((current) => (current + 1) % slideCount);
    }, rotationInterval);

    return () => window.clearInterval(timer);
  }, [isPlaying, slideCount]);

  if (!slideCount) return null;

  const currentIndex = activeIndex % slideCount;
  const property = slides[currentIndex];

  function showSlide(index: number) {
    setIsPlaying(false);
    setActiveIndex((index + slideCount) % slideCount);
  }

  return (
    <section className="hero" aria-label="Featured property photos" aria-roledescription="carousel">
      <div className="hero-images">
        {slides.map((slide, index) => (
          <Image
            key={slide.id}
            src={publicPath(slide.image)}
            alt={slide.imageDescription}
            fill
            preload={index === 0}
            sizes="(max-width: 639px) calc(100vw - 24px), (max-width: 1328px) calc(100vw - 48px), 1280px"
            className="hero-image object-cover"
            data-active={index === currentIndex}
            aria-hidden={index !== currentIndex}
          />
        ))}
      </div>

      <div className="hero-media-bar">
        <div className="hero-feature" aria-live={isPlaying ? "off" : "polite"} aria-atomic="true">
          <p className="hero-feature-location">
            <span className="sr-only">Photo {currentIndex + 1} of {slideCount}. </span>
            {property.suburb}, SA <span aria-hidden="true">·</span> {property.type === "buy" ? "For sale" : "For rent"}
          </p>
          <p className="hero-feature-address">
            <Link href={`/properties/${property.id}`} className="hero-feature-link" onFocus={() => setIsPlaying(false)}>
              {property.address} <span className="hero-feature-arrow" aria-hidden="true">→</span>
            </Link>
          </p>
          <p className="hero-feature-price">{property.price}</p>
        </div>

        {slideCount > 1 && <div className="hero-controls" role="group" aria-label="Photo controls">
          <button
            type="button"
            className="hero-control hero-play"
            onClick={() => setIsPlaying((playing) => !playing)}
            aria-label={isPlaying ? "Pause photo slideshow" : "Play photo slideshow"}
          >
            <span aria-hidden="true">{isPlaying ? "Ⅱ" : "▶"}</span>
          </button>
          <button type="button" className="hero-control" onClick={() => showSlide(currentIndex - 1)} aria-label="Previous photo">
            <span aria-hidden="true">←</span>
          </button>
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              className="hero-dot"
              onClick={() => showSlide(index)}
              aria-label={`Show ${slide.suburb} photo`}
              aria-current={index === currentIndex ? "true" : undefined}
            />
          ))}
          <button type="button" className="hero-control" onClick={() => showSlide(currentIndex + 1)} aria-label="Next photo">
            <span aria-hidden="true">→</span>
          </button>
        </div>}
      </div>
    </section>
  );
}
