"use client";

import { useEffect, useRef, useState } from "react";
import { publicPath } from "@/lib/site-paths";

export function HeroBanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasVideoError, setHasVideoError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!motion.matches) {
      // The play button stays available if the browser blocks autoplay.
      void video.play().catch(() => {});
    }

    function pauseForReducedMotion(event: MediaQueryListEvent) {
      if (event.matches) videoRef.current?.pause();
    }

    motion.addEventListener("change", pauseForReducedMotion);
    return () => motion.removeEventListener("change", pauseForReducedMotion);
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  return (
    <>
      <video
        ref={videoRef}
        className="hero-video"
        src={publicPath("/hero/home-interior.mp4")}
        poster={publicPath("/hero/home-interior.webp")}
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onError={() => setHasVideoError(true)}
      />
      <button
        type="button"
        className="hero-playback"
        data-playing={isPlaying}
        hidden={hasVideoError}
        onClick={togglePlayback}
      >
        <span aria-hidden="true" className="hero-playback-icon" />
        {isPlaying ? "Pause video" : "Play video"}
      </button>
    </>
  );
}
