"use client";

import { useState, type FormEvent } from "react";

export function ContactForm() {
  const [completed, setCompleted] = useState(false);

  function previewEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setCompleted(true);
  }

  return (
    <form className="nexa-form appraisal-form" aria-describedby="contact-preview" onSubmit={previewEnquiry}>
      <p className="form-preview-note" id="contact-preview">Demo only. Use sample details to try the enquiry form.</p>
      <div className="appraisal-form-row">
        <label>Your name<input autoComplete="name" maxLength={120} required /></label>
        <label>Email<input type="email" autoComplete="email" maxLength={200} required /></label>
      </div>
      <label>
        What can we help with?
        <select defaultValue="" required>
          <option value="" disabled>Choose a topic</option>
          <option>Buying</option>
          <option>Selling</option>
          <option>Renting</option>
          <option>Property management</option>
          <option>General enquiry</option>
        </select>
      </label>
      <label>Your message<textarea rows={5} maxLength={1000} required /></label>
      <button className="nexa-button" type="submit">Preview enquiry</button>
      {completed && <p role="status" className="form-preview-status">Enquiry preview complete. Your sample details stayed on this page.</p>}
    </form>
  );
}
