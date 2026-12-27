"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import styles from "@/app/properties/[id]/property-detail.module.css";

type ListingPhoto = { src: string; alt: string };

export function ListingGallery({ photos, hasFloorPlans, live }: { photos: ListingPhoto[]; hasFloorPlans: boolean; live: boolean }) {
  const gallery = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const active = photos[index];

  function openPhoto(next: number) {
    setIndex(next);
    gallery.current?.showModal();
  }

  function move(offset: number) {
    setIndex((current) => (current + offset + photos.length) % photos.length);
  }

  if (!photos.length && !hasFloorPlans) return null;

  return (
    <section className={styles.media} aria-label="Property media">
      {photos.length > 0 && (
        <div className={styles.gallery} data-photo-count={Math.min(photos.length, 3)}>
          {photos.slice(0, 3).map((photo, photoIndex) => (
            <button key={photo.src} type="button" className={styles.galleryPhoto} aria-label={`View photo ${photoIndex + 1} of ${photos.length}`} onClick={() => openPhoto(photoIndex)}>
              <Image src={photo.src} alt={photo.alt} fill preload={photoIndex === 0} unoptimized={live} sizes={photoIndex ? "(max-width: 700px) 45vw, 400px" : "(max-width: 700px) 100vw, 900px"} />
            </button>
          ))}
        </div>
      )}
      <div className={styles.mediaActions}>
        {photos.length > 0 && <button className={styles.mediaButton} type="button" onClick={() => openPhoto(0)}>View {photos.length === 1 ? "photo" : `all ${photos.length} photos`}</button>}
        {hasFloorPlans && <a className={styles.mediaButton} href="#floor-plans">View floor plan <span aria-hidden="true">↓</span></a>}
      </div>
      {active && (
        <dialog ref={gallery} className={styles.mediaDialog} aria-labelledby={titleId} onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
          <div className={styles.dialogBar}>
            <h2 id={titleId}>Property photos</h2>
            <button type="button" className={styles.mediaButton} onClick={() => gallery.current?.close()}>Close</button>
          </div>
          <div className={styles.dialogImage}>
            <Image src={active.src} alt={active.alt} fill unoptimized={live} sizes="(max-width: 900px) 90vw, 900px" />
          </div>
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
