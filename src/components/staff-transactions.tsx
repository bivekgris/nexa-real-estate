"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CrmEmpty, CrmPager, CrmSearch, CrmStatus, CrmTable, crmAmount, crmDate, crmPageSize, crmSearch, crmToday, transactionStatusLabels } from "@/components/crm-table";
import type { NexaBackend, TransactionInput, TransactionRecord, TransactionStatus } from "@/lib/supabase";

type Drawer = { mode: "view" | "edit"; row: TransactionRecord } | { mode: "create" };

function reference(id: string) {
  return `NX-${id.slice(0, 8).toUpperCase()}`;
}

function TransactionDrawer({ drawer, busy, error, onClose, onEdit, onSave, onDelete }: {
  drawer: Drawer;
  busy: boolean;
  error: string;
  onClose: () => void;
  onEdit: (row: TransactionRecord) => void;
  onSave: (input: TransactionInput) => Promise<void>;
  onDelete: (row: TransactionRecord) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    return () => modal?.close();
  }, []);

  const row = drawer.mode === "create" ? undefined : drawer.row;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (field: string) => String(form.get(field) ?? "").trim();
    void onSave({
      client_name: read("client"),
      property_address: read("property"),
      agent_name: read("agent"),
      amount: Number(read("amount")),
      kind: read("kind") === "lease" ? "lease" : "sale",
      transaction_date: read("date"),
      status: read("status") as TransactionStatus,
      notes: read("notes"),
    });
  }

  return (
    <dialog ref={dialog} className="crm-drawer" aria-labelledby="crm-transaction-detail" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <header className="crm-drawer-header">
        <div>
          <h2 id="crm-transaction-detail">{drawer.mode === "view" ? reference(drawer.row.id) : row ? "Edit transaction" : "New transaction"}</h2>
          {drawer.mode === "view" && <CrmStatus status={drawer.row.status} />}
        </div>
        <button className="staff-secondary" type="button" disabled={busy} onClick={onClose} aria-label="Close transaction">×</button>
      </header>
      {drawer.mode === "view" ? (
        <div className="crm-drawer-body">
          <dl className="crm-details">
            <div><dt>Client</dt><dd>{drawer.row.client_name}</dd></div>
            <div><dt>Property</dt><dd>{drawer.row.property_address}</dd></div>
            <div><dt>Assigned agent</dt><dd>{drawer.row.agent_name || "Unassigned"}</dd></div>
            <div><dt>Transaction type</dt><dd>{drawer.row.kind === "sale" ? "Sale" : "Lease"}</dd></div>
            <div><dt>Date</dt><dd>{crmDate(drawer.row.transaction_date)}</dd></div>
            <div><dt>Amount (AUD)</dt><dd>{crmAmount(drawer.row.amount)}</dd></div>
          </dl>
          {drawer.row.notes && <div className="crm-detail-notes"><h3>Notes</h3><p>{drawer.row.notes}</p></div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="staff-actions">
            <button type="button" className="nexa-button crm-primary" disabled={busy} onClick={() => onEdit(drawer.row)}>Edit transaction</button>
            <button type="button" className="staff-text-action crm-delete" disabled={busy} onClick={() => void onDelete(drawer.row)}>Delete transaction</button>
          </div>
        </div>
      ) : (
        <form className="nexa-form crm-drawer-body" onSubmit={submit}>
          {error && <p className="form-error" role="alert">{error}</p>}
          <label>Client name<input name="client" defaultValue={row?.client_name} maxLength={120} required /></label>
          <label>Property address<input name="property" defaultValue={row?.property_address} maxLength={250} required /></label>
          <label><span>Assigned agent <span className="form-optional">(optional)</span></span><input name="agent" defaultValue={row?.agent_name} maxLength={120} /></label>
          <div className="staff-fields">
            <label>Transaction type<select name="kind" defaultValue={row?.kind ?? "sale"}><option value="sale">Sale</option><option value="lease">Lease</option></select></label>
            <label>Status<select name="status" defaultValue={row?.status ?? "pending"}>{Object.entries(transactionStatusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label>Transaction date<input name="date" type="date" defaultValue={row?.transaction_date ?? crmToday()} required /></label>
            <label>Amount (AUD)<input name="amount" type="number" step="0.01" min="0" max="9999999999.99" defaultValue={row?.amount} required /></label>
          </div>
          <label><span>Notes <span className="form-optional">(optional)</span></span><textarea name="notes" maxLength={2000} rows={4} defaultValue={row?.notes} /></label>
          <div className="staff-actions">
            <button className="nexa-button crm-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save transaction"}</button>
            <button className="staff-secondary" type="button" disabled={busy} onClick={onClose}>Cancel</button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export function StaffTransactions({ client }: { client: NexaBackend }) {
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ page: number; version: number; rows: TransactionRecord[]; failed: boolean }>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TransactionStatus | "">("");
  const [drawer, setDrawer] = useState<Drawer>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const start = page * crmPageSize;
    const query = client.from("transactions").select("*").order("transaction_date", { ascending: false }).order("id");
    if (status) query.eq("status", status);
    if (search.trim()) query.ilike("client_name", crmSearch(search));
    void query.range(start, start + crmPageSize).abortSignal(controller.signal).then(({ data, error }) => {
      if (!controller.signal.aborted) setResult({ page, version, rows: data ?? [], failed: Boolean(error) });
    });
    return () => controller.abort();
  }, [client, page, version, search, status]);

  const active = result?.page === page && result.version === version ? result : undefined;

  function resetFilters() {
    setPage(0);
    setVersion((previous) => previous + 1);
  }

  async function save(input: TransactionInput) {
    if (!input.client_name || !input.property_address) {
      setError("Enter a client name and property address.");
      return;
    }
    setBusy(true);
    setError("");
    const existing = drawer?.mode === "edit" ? drawer.row : undefined;
    const response = existing
      ? await client.from("transactions").update(input).eq("id", existing.id).eq("updated_at", existing.updated_at).select("id").maybeSingle()
      : await client.from("transactions").insert(input).select("id").single();
    setBusy(false);
    if (response.error || !response.data) {
      setError(response.error ? "The transaction could not be saved. Check the fields and try again." : "This transaction changed. Reopen it to continue.");
      setVersion((previous) => previous + 1);
      return;
    }
    setNotice(existing ? "Transaction updated." : "Transaction added.");
    setDrawer(undefined);
    setVersion((previous) => previous + 1);
    if (!existing) {
      setPage(0);
      setStatus("");
      setSearch("");
    }
  }

  async function remove(row: TransactionRecord) {
    if (!window.confirm(`Delete transaction ${reference(row.id)}?`)) return;
    setBusy(true);
    setError("");
    const { data, error } = await client.from("transactions").delete().eq("id", row.id)
      .eq("updated_at", row.updated_at).select("id").maybeSingle();
    setBusy(false);
    setVersion((previous) => previous + 1);
    if (error || !data) {
      setError("The transaction could not be deleted. Reopen it to see its latest details.");
      return;
    }
    setDrawer(undefined);
    setNotice("Transaction deleted.");
    if (active?.rows.length === 1 && page > 0) setPage(page - 1);
  }

  return (
    <section className="staff-panel">
      {notice && <p role="status" className="form-preview-status">{notice}</p>}
      <CrmTable title="Transaction register" controls={<>
        <CrmSearch label="Search by client name" value={search} onSearch={(value) => { setSearch(value); resetFilters(); }} />
        <label className="crm-filter"><span className="sr-only">Transaction status filter</span>
          <select aria-label="Transaction status filter" value={status} onChange={(event) => { setStatus(event.target.value as TransactionStatus | ""); resetFilters(); }}>
            <option value="">All statuses</option>
            {Object.entries(transactionStatusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button className="nexa-button crm-primary crm-table-action" type="button" onClick={() => { setError(""); setDrawer({ mode: "create" }); }}><span aria-hidden="true">+</span> New transaction</button>
      </>}>
        <div className="crm-table-scroll">
          <table className="crm-table crm-transactions-table">
            <thead><tr><th scope="col">Reference</th><th scope="col">Client</th><th scope="col">Property</th><th scope="col">Date</th><th scope="col">Amount (AUD)</th><th scope="col">Status</th><th scope="col" className="crm-align-end">Action</th></tr></thead>
            <tbody>{active?.rows.slice(0, crmPageSize).map((row) => (
              <tr key={row.id}>
                <td className="crm-nowrap"><button className="crm-link-button" type="button" onClick={() => { setError(""); setDrawer({ mode: "view", row }); }}>{reference(row.id)}</button></td>
                <td><div className="crm-identity"><span className="crm-initials" aria-hidden="true">{row.client_name[0]?.toUpperCase()}</span><strong>{row.client_name}</strong></div></td>
                <td><strong>{row.property_address}</strong><small>{row.kind === "sale" ? "Sale" : "Lease"}{row.agent_name && ` · ${row.agent_name}`}</small></td>
                <td className="crm-nowrap">{crmDate(row.transaction_date)}</td>
                <td className="crm-nowrap"><strong>{crmAmount(row.amount)}</strong></td>
                <td><CrmStatus status={row.status} /></td>
                <td className="crm-align-end"><button type="button" className="staff-secondary crm-row-button" aria-label={`View ${reference(row.id)}`} onClick={() => { setError(""); setDrawer({ mode: "view", row }); }}>View</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {!active && <CrmEmpty mark="⇄" title="Loading transactions…" />}
        {active?.failed && <CrmEmpty mark="⇄" title="Transactions could not be loaded"><button type="button" className="crm-link-button" onClick={() => setVersion((previous) => previous + 1)}>Try again</button></CrmEmpty>}
        {active && !active.failed && !active.rows.length && (
          <CrmEmpty mark="⇄" title={search || status ? "No matching transactions" : "No transactions yet"}>{search || status ? "Try a different search or status." : "Add your first sale or lease to start tracking it here."}</CrmEmpty>
        )}
        <CrmPager page={page} rows={active?.rows.length ?? 0} onPage={setPage} />
      </CrmTable>
      {drawer && <TransactionDrawer key={drawer.mode} drawer={drawer} busy={busy} error={error} onClose={() => setDrawer(undefined)}
        onEdit={(row) => { setError(""); setDrawer({ mode: "edit", row }); }} onSave={save} onDelete={remove} />}
    </section>
  );
}
