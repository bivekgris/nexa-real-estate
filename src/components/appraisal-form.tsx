"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

export function AppraisalForm() {
  const query = useSearchParams();
  const [completed, setCompleted] = useState(false);
  const enquiryType = query.get("type") === "rental" ? "rental" : "sale";

  function previewRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setCompleted(true);
  }

  return (
    <form className="nexa-form appraisal-form" onSubmit={previewRequest} key={enquiryType}>
      <p className="form-preview-note">Preview only. Use sample details to try the appraisal form.</p>
      <label>
        Appraisal type
        <select defaultValue={enquiryType}>
          <option value="sale">Sales appraisal</option>
          <option value="rental">Rental appraisal</option>
        </select>
      </label>
      <label>Property address or suburb<input placeholder="e.g. Norwood, SA" maxLength={200} required /></label>
      <div className="appraisal-form-row">
        <label>Your name<input placeholder="Sam Taylor" maxLength={120} required /></label>
        <label>Email<input type="email" placeholder="sam@example.com" maxLength={200} required /></label>
      </div>
      <label><span>What would you like to discuss? <span className="form-optional">(optional)</span></span><textarea rows={4} maxLength={1000} /></label>
      <button className="nexa-button" type="submit">Preview appraisal request</button>
      {completed && <p role="status" className="form-preview-status">Appraisal preview complete. Your sample details stayed on this page.</p>}
    </form>
  );
}
