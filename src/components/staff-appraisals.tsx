"use client";

import { useEffect, useState } from "react";
import { appraisalStatusLabels, CrmEmpty, CrmPager, CrmSearch, CrmStatus, CrmTable, crmDate, crmPageSize, crmSearch } from "@/components/crm-table";
import type { AppraisalRecord, AppraisalStatus, NexaBackend } from "@/lib/supabase";

export function StaffAppraisals({ client, canManage }: { client: NexaBackend; canManage: boolean }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AppraisalStatus | "">("");
  const [result, setResult] = useState<{ page: number; version: number; rows: AppraisalRecord[]; failed: boolean }>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const start = page * crmPageSize;
    const query = client.from("appraisals").select("*").order("created_at", { ascending: false }).order("id");
    if (filter) query.eq("status", filter);
    if (search.trim()) query.ilike("property_location", crmSearch(search));
    void query.range(start, start + crmPageSize).abortSignal(controller.signal).then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ page, version, rows: data ?? [], failed: Boolean(error) });
      });
    return () => controller.abort();
  }, [client, page, version, search, filter]);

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
      if (active?.rows.length === 1 && page > 0 && (status === "delete" || filter)) setPage(page - 1);
    }
    setVersion((previous) => previous + 1);
  }

  return (
    <section className="staff-panel">
      {notice && <p role="status" className="form-preview-status">{notice}</p>}
      {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
      <CrmTable title="Appraisal requests" controls={<>
        <CrmSearch label="Search by property or suburb" value={search} onSearch={(value) => {
          setSearch(value); setPage(0); setVersion((previous) => previous + 1);
        }} />
        <label className="crm-filter">
          <span className="sr-only">Appraisal status filter</span>
          <select value={filter} onChange={(event) => {
            setFilter(event.target.value as AppraisalStatus | ""); setPage(0); setVersion((previous) => previous + 1);
          }}>
            <option value="">All statuses</option>
            {Object.entries(appraisalStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </>}>
        <div className="crm-table-scroll">
          <table className="crm-table">
            <thead><tr><th scope="col">Property</th><th scope="col">Client</th><th scope="col">Received</th><th scope="col">Status</th>{canManage && <th scope="col" className="crm-align-end">Actions</th>}</tr></thead>
            <tbody>{active?.rows.slice(0, crmPageSize).map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.property_location}</strong><small>{row.kind === "sale" ? "Sales appraisal" : "Rental appraisal"}</small>
                  {row.notes && <details className="crm-notes"><summary>Client notes</summary><p>{row.notes}</p></details>}
                </td>
                <td><strong>{row.requester_name}</strong><small>{row.email}</small></td>
                <td className="crm-nowrap">{crmDate(row.created_at)}</td>
                <td><CrmStatus status={row.status} /></td>
                {canManage && (
                  <td className="crm-align-end">
                    <div className="crm-row-actions">
                      <select className="crm-inline-select" aria-label={`Status for ${row.property_location}`} value={row.status} disabled={busy} onChange={(event) => void changeRequest(row, event.target.value as AppraisalStatus)}>
                        {Object.entries(appraisalStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      <button className="staff-text-action crm-row-button" type="button" disabled={busy} aria-label={`Delete appraisal for ${row.property_location}`} onClick={() => void changeRequest(row, "delete")}>Delete</button>
                    </div>
                  </td>
                )}
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!active && <CrmEmpty mark="▤" title="Loading appraisal requests…" />}
        {active?.failed && <CrmEmpty mark="▤" title="Appraisals could not be loaded"><button type="button" className="crm-link-button" onClick={() => setVersion((previous) => previous + 1)}>Try again</button></CrmEmpty>}
        {active && !active.failed && !active.rows.length && (
          <CrmEmpty mark="▤" title={search || filter ? "No matching appraisals" : "No appraisal requests yet"}>{search || filter ? "Try a different property or status." : "Appraisal enquiries from the website will appear here."}</CrmEmpty>
        )}
        <CrmPager page={page} rows={active?.rows.length ?? 0} disabled={busy} onPage={setPage} />
      </CrmTable>
    </section>
  );
}
