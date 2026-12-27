"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { defaultBanner, mediaUrl } from "@/lib/site-content";
import { getSupabase } from "@/lib/supabase";

function HeroVideo({ source, poster }: { source: string; poster: string }) {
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
        src={source}
        poster={poster || undefined}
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

export function HeroBanner({ children }: { children: ReactNode }) {
  const [banner, setBanner] = useState(defaultBanner);
  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    const controller = new AbortController();
    void client.from("home_banner").select("*").eq("id", 1).abortSignal(controller.signal).maybeSingle().then(({ data }) => {
      if (data && !controller.signal.aborted) setBanner(data);
    });
    return () => controller.abort();
  }, []);

  const source = mediaUrl(banner.media_source);
  return (
    <section className="discovery" aria-labelledby="hero-title">
      <div className="shell discovery-content">
        <header className="discovery-intro">
          <p className="eyebrow intro-location">{banner.eyebrow}</p>
          <h1 id="hero-title">{banner.headline}{banner.accent && <> <span>{banner.accent}</span></>}</h1>
          <p>{banner.description}</p>
        </header>
        {children}
      </div>
      {source && (banner.media_type === "video"
        ? <HeroVideo key={source} source={source} poster={mediaUrl(banner.poster_source)} />
        // Remote media is selected by staff at runtime and is served directly by its host.
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={source} className="hero-video" alt="" fetchPriority="high" />)}
    </section>
  );
}
