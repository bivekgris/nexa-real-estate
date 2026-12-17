"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { backendConfigured, getSupabase } from "@/lib/supabase";

export function AppraisalForm() {
  const query = useSearchParams();
  const [completed, setCompleted] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const enquiryType = query.get("type") === "rental" ? "rental" : "sale";

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const supabase = getSupabase();
    setErrorMessage("");
    setCompleted(false);

    if (supabase) {
      const value = (id: string) => {
        const input = form.elements.namedItem(id) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
        return input.value.trim();
      };
      setPending(true);
      const { error } = await supabase.from("appraisals").insert({
        kind: value("appraisal-kind") === "rental" ? "rental" : "sale",
        property_location: value("appraisal-location"),
        requester_name: value("appraisal-name"),
        email: value("appraisal-email"),
        notes: value("appraisal-notes"),
      });
      setPending(false);
      if (error) {
        setErrorMessage("Your request could not be saved. Check your details and try again.");
        return;
      }
    }

    form.reset();
    setCompleted(true);
  }

  return (
    <form className="nexa-form appraisal-form" onSubmit={submitRequest} key={enquiryType} aria-busy={pending}>
      {!backendConfigured && <p className="form-preview-note">Preview only. Use sample details to try the appraisal form.</p>}
      <label>
        Appraisal type
        <select id="appraisal-kind" defaultValue={enquiryType}>
          <option value="sale">Sales appraisal</option>
          <option value="rental">Rental appraisal</option>
        </select>
      </label>
      <label>Property address or suburb<input id="appraisal-location" placeholder="e.g. Norwood, SA" maxLength={200} required /></label>
      <div className="appraisal-form-row">
        <label>Your name<input id="appraisal-name" autoComplete="name" placeholder="Sam Taylor" maxLength={120} required /></label>
        <label>Email<input id="appraisal-email" type="email" autoComplete="email" placeholder="sam@example.com" maxLength={200} required /></label>
      </div>
      <label><span>What would you like to discuss? <span className="form-optional">(optional)</span></span><textarea id="appraisal-notes" rows={4} maxLength={1000} /></label>
      <button className="nexa-button" type="submit" disabled={pending}>
        {pending ? "Sending…" : backendConfigured ? "Request an appraisal" : "Preview appraisal request"}
      </button>
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      {completed && (
        <p role="status" className="form-preview-status">
          {backendConfigured ? "Your appraisal request has been received." : "Appraisal preview complete. Your sample details stayed on this page."}
        </p>
      )}
    </form>
  );
}
