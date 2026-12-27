"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { MediaPhoto } from "@/components/media-photo";
import { mediaPreviewUrl } from "@/lib/site-content";
import styles from "@/app/properties/[id]/property-detail.module.css";

type ListingPhoto = { src: string; alt: string };
const tabs = ["photos", "floor-plans"] as const;
type MediaTab = typeof tabs[number];

export function ListingGallery({ photos, floorPlans }: { photos: ListingPhoto[]; floorPlans: string[] }) {
  const gallery = useRef<HTMLDialogElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const id = useId();
  const [tab, setTab] = useState<MediaTab>(photos.length || !floorPlans.length ? "photos" : "floor-plans");
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const active = photos[index];

  function openPhoto(next: number) {
    setIndex(next);
    setViewerOpen(true);
    gallery.current?.showModal();
  }

  function move(offset: number) {
    setIndex((current) => (current + offset + photos.length) % photos.length);
  }

  function navigateTabs(event: KeyboardEvent<HTMLDivElement>) {
    let next: MediaTab;
    switch (event.key) {
      case "Home": next = "photos"; break;
      case "End": next = "floor-plans"; break;
      case "ArrowLeft":
      case "ArrowRight": next = tab === "photos" ? "floor-plans" : "photos"; break;
      default: return;
    }
    event.preventDefault();
    setTab(next);
    tabList.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus();
  }

  return (
    <section className={styles.media} aria-label="Property media">
      <div className={styles.mediaTabs} role="tablist" aria-label="Property photos and floor plans" ref={tabList} onKeyDown={navigateTabs}>
        {tabs.map((item) => (
          <button type="button" key={item} role="tab" id={`${id}-${item}-tab`} data-tab={item} aria-selected={tab === item}
            aria-controls={`${id}-${item}`} tabIndex={tab === item ? 0 : -1} onClick={() => setTab(item)}>
            {item === "photos" ? "Photos" : "Floor plans"}
          </button>
        ))}
      </div>
      <div className={styles.mediaPanel} id={`${id}-photos`} role="tabpanel" aria-labelledby={`${id}-photos-tab`} hidden={tab !== "photos"} tabIndex={0}>
        {tab === "photos" && (photos.length ? (
          <>
            <div className={styles.gallery} data-photo-count={Math.min(photos.length, 3)}>
              {photos.slice(0, 3).map((photo, photoIndex) => (
                <button key={photo.src} type="button" className={styles.galleryPhoto} aria-label={`View photo ${photoIndex + 1} of ${photos.length}`} onClick={() => openPhoto(photoIndex)}>
                  <MediaPhoto src={photoIndex === 0 ? photo.src : mediaPreviewUrl(photo.src)} alt={photo.alt} eager={photoIndex === 0} mobilePreview={photoIndex === 0} />
                </button>
              ))}
            </div>
            <div className={styles.mediaActions}>
              <button className={styles.mediaButton} type="button" onClick={() => openPhoto(0)}>View {photos.length === 1 ? "photo" : `all ${photos.length} photos`}</button>
            </div>
          </>
        ) : <p className={styles.mediaEmpty}>Photos haven’t been added for this property yet.</p>)}
      </div>
      <div className={styles.mediaPanel} id={`${id}-floor-plans`} role="tabpanel" aria-labelledby={`${id}-floor-plans-tab`} hidden={tab !== "floor-plans"} tabIndex={0}>
        {tab === "floor-plans" && (floorPlans.length ? <FloorPlans plans={floorPlans} /> : <p className={styles.mediaEmpty}>A floor plan hasn’t been added for this property yet.</p>)}
      </div>
      {photos.length > 0 && (
        <dialog ref={gallery} className={styles.mediaDialog} aria-labelledby={`${id}-viewer`} onClose={() => setViewerOpen(false)} onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
          <div className={styles.dialogBar}>
            <h2 id={`${id}-viewer`}>Property photos</h2>
            <button type="button" className={styles.mediaButton} onClick={() => gallery.current?.close()}>Close</button>
          </div>
          {viewerOpen && active && <div className={styles.dialogImage}><MediaPhoto src={active.src} alt={active.alt} eager /></div>}
          {photos.length > 1 && <div className={styles.dialogBar}>
            <button type="button" className={styles.mediaButton} onClick={() => move(-1)}>Previous</button>
            <p aria-live="polite">{index + 1} of {photos.length}</p>
            <button type="button" className={styles.mediaButton} onClick={() => move(1)}>Next</button>
          </div>}
        </dialog>
      )}
    </section>
  );
}

function FloorPlans({ plans }: { plans: string[] }) {
  return (
    <div className={styles.planGrid}>
      {plans.map((source, index) => {
        const pdf = /\.pdf(?:[?#]|$)/i.test(source);
        return (
          <a key={source} href={source} target="_blank" rel="noreferrer" className={styles.planCard}>
            {!pdf && <span className={styles.planImage}><MediaPhoto src={mediaPreviewUrl(source)} alt="" /></span>}
            <span>{plans.length === 1 ? "Open floor plan" : `Open floor plan ${index + 1}`}{pdf ? " (PDF)" : ""} <span aria-hidden="true">↗</span></span>
          </a>
        );
      })}
    </div>
  );
}
