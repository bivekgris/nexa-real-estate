"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { publicPath } from "@/lib/site-paths";

const welcomeStorageKey = "nexa-updates-preview-seen";

function UpdatesDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(welcomeStorageKey)) return;
    } catch {
      // The dialog still works when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => {
      if (!dialog.current || dialog.current.open) return;
      dialog.current.showModal();
      try {
        localStorage.setItem(welcomeStorageKey, "1");
      } catch {
        // The preference is optional when storage is unavailable.
      }
    }, 2200);

    return () => window.clearTimeout(timer);
  }, []);

  function previewSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setCompleted(true);
  }

  return (
    <dialog ref={dialog} className="updates-dialog" aria-labelledby="updates-title" aria-describedby="updates-intro">
      <div className="updates-dialog-layout">
        <div className="updates-photo" aria-hidden="true">
          <Image src={publicPath("/properties/hero.jpg")} alt="" fill sizes="(max-width: 639px) 1px, 980px" className="object-cover" />
        </div>
        <div className="updates-content">
          <button className="promotion-close" type="button" onClick={() => dialog.current?.close()} aria-label="Close property updates">×</button>
          <h2 id="updates-title">Adelaide property updates</h2>
          <p id="updates-intro">Follow new listings and get practical guides for buying, selling and renting in Adelaide.</p>
          {completed ? (
            <p className="form-preview-status" role="status">Signup preview complete. Your sample details stayed on this page.</p>
          ) : (
            <form className="nexa-form updates-form" onSubmit={previewSignup}>
              <p className="form-preview-note">Preview only. Use sample details to try the signup.</p>
              <label>First name<input placeholder="Sam" maxLength={80} required /></label>
              <label>Email<input type="email" placeholder="sam@example.com" maxLength={200} required /></label>
              <label>
                What are you interested in?
                <select defaultValue="">
                  <option value="">Choose an interest (optional)</option>
                  <option>Buying</option><option>Selling</option><option>Renting</option><option>Investing</option><option>Letting out a property</option>
                </select>
              </label>
              <label className="form-checkbox"><input type="checkbox" required /> <span>I’d like to receive NEXA property updates.</span></label>
              <button className="nexa-button" type="submit">Preview signup</button>
            </form>
          )}
          <button className="updates-dismiss" type="button" onClick={() => dialog.current?.close()}>Continue browsing</button>
        </div>
      </div>
    </dialog>
  );
}

export function NexaPromotions() {
  const pathname = usePathname();
  const [ribbonDismissed, setRibbonDismissed] = useState(false);

  if (/\/(appraisal|contact|staff)\/?$/.test(pathname)) return null;

  return (
    <>
      {!ribbonDismissed && (
        <aside className="appraisal-ribbon" aria-label="Property appraisal">
          <div className="shell appraisal-ribbon-inner">
            <p>Thinking of selling or leasing?</p>
            <Link href="/appraisal" className="nexa-button appraisal-ribbon-link">Book a free appraisal</Link>
            <button className="promotion-close" type="button" aria-label="Dismiss appraisal banner" onClick={() => setRibbonDismissed(true)}>×</button>
          </div>
        </aside>
      )}
      <UpdatesDialog />
    </>
  );
}
