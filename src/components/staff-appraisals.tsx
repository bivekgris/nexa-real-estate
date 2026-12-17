"use client";

import { useEffect, useState } from "react";
import type { AppraisalRecord, AppraisalStatus, NexaBackend } from "@/lib/supabase";

const pageSize = 20;
const statusLabels = { new: "New", contacted: "Contacted", closed: "Closed" } as const;
const dateFormat = new Intl.DateTimeFormat("en-AU", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Australia/Adelaide",
});

export function StaffAppraisals({ client, canManage }: { client: NexaBackend; canManage: boolean }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ page: number; version: number; rows: AppraisalRecord[]; failed: boolean }>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const start = page * pageSize;
    void client.from("appraisals").select("*").order("created_at", { ascending: false }).order("id")
      .range(start, start + pageSize).abortSignal(controller.signal).then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ page, version, rows: data ?? [], failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [client, page, version]);

  const active = result?.page === page && result.version === version ? result : undefined;

  async function changeRequest(row: AppraisalRecord, status: AppraisalStatus | "delete") {
    if (status === "delete" && !window.confirm(`Delete the appraisal request for ${row.property_location}?`)) return;
    setBusy(true);
    setNotice("");
    setErrorMessage("");

    const mutation = status === "delete" ? client.from("appraisals").delete() : client.from("appraisals").update({ status });
    const { data, error } = await mutation.eq("id", row.id).eq("status", row.status).select("id").maybeSingle();
    setBusy(false);
    if (error || !data) {
      setErrorMessage("The request could not be changed. The list has been refreshed.");
    } else {
      setNotice(status === "delete" ? "Request deleted." : "Status updated.");
      if (status === "delete" && active?.rows.length === 1 && page > 0) setPage(page - 1);
    }
    setVersion((previous) => previous + 1);
  }

  return (
    <section className="staff-panel" aria-labelledby="staff-appraisals-title">
      <h2 id="staff-appraisals-title">Appraisal requests</h2>
      {notice && <p role="status" className="form-preview-status">{notice}</p>}
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      {!active && <p role="status">Loading requests…</p>}
      {active?.failed && <p role="alert">Appraisal requests could not be loaded.</p>}
      {active && !active.failed && active.rows.length === 0 && <p>There are no appraisal requests on this page.</p>}
      {active && (
        <ul className="staff-records">
          {active.rows.slice(0, pageSize).map((row) => (
            <li className="staff-card staff-appraisal" key={row.id}>
              <h3>{row.property_location}</h3>
              <p>{row.kind === "sale" ? "Sales appraisal" : "Rental appraisal"} · {dateFormat.format(new Date(row.created_at))}</p>
              <p>{row.requester_name} · {row.email}</p>
              {row.notes && <p className="staff-notes">{row.notes}</p>}
              {canManage ? (
                <div className="staff-actions">
                  <label className="staff-status">Status
                    <select value={row.status} disabled={busy} onChange={(event) => void changeRequest(row, event.target.value as AppraisalStatus)}>
                      {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <button className="staff-text-action" type="button" disabled={busy} aria-label={`Delete appraisal for ${row.property_location}`} onClick={() => void changeRequest(row, "delete")}>Delete</button>
                </div>
              ) : <p className="staff-status">{statusLabels[row.status]}</p>}
            </li>
          ))}
        </ul>
      )}
      {(page > 0 || (active?.rows.length ?? 0) > pageSize) && (
        <div className="staff-actions">
          <button type="button" className="staff-secondary" disabled={busy || page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1}</span>
          <button type="button" className="staff-secondary" disabled={busy || (active?.rows.length ?? 0) <= pageSize} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
