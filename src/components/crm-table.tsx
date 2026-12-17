import type { ReactNode } from "react";

export const crmPageSize = 15;

export const appraisalStatusLabels = { new: "New", contacted: "Contacted", closed: "Closed" } as const;
export const transactionStatusLabels = { pending: "Pending", completed: "Completed", cancelled: "Cancelled" } as const;

const statusTones = {
  new: "blue", contacted: "amber", closed: "neutral",
  pending: "amber", completed: "green", cancelled: "red",
} as const;

const dateFormat = new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeZone: "Australia/Adelaide" });
const amountFormat = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
const adelaideDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Adelaide", year: "numeric", month: "2-digit", day: "2-digit" });

export function crmDate(value: string) {
  return dateFormat.format(new Date(value));
}

export function crmToday() {
  return adelaideDate.format(new Date());
}

export function crmAmount(value: number) {
  return amountFormat.format(value);
}

export function crmSearch(term: string) {
  return `%${term.trim().replaceAll("*", "").replace(/[\\%_]/g, "\\$&")}%`;
}

export function CrmStatus({ status }: { status: keyof typeof statusTones }) {
  const label = { ...appraisalStatusLabels, ...transactionStatusLabels }[status];
  return <span className={`crm-chip crm-chip-${statusTones[status]}`}>{label}</span>;
}

export function CrmTable({ title, controls, children }: { title: string; controls?: ReactNode; children: ReactNode }) {
  return (
    <section className="crm-card crm-table-card" aria-label={title}>
      {controls && <div className="crm-table-toolbar">{controls}</div>}
      {children}
    </section>
  );
}

export function CrmSearch({ label, value, onSearch }: { label: string; value: string; onSearch: (value: string) => void }) {
  return (
    <label className="crm-search">
      <span className="sr-only">{label}</span>
      <span className="crm-search-icon" aria-hidden="true" />
      <input type="search" placeholder={label} maxLength={100} value={value} onChange={(event) => onSearch(event.target.value)} />
    </label>
  );
}

export function CrmPager({ page, rows, disabled, onPage }: {
  page: number;
  rows: number;
  disabled?: boolean;
  onPage: (page: number) => void;
}) {
  if (page === 0 && rows <= crmPageSize) return null;
  return (
    <div className="crm-pager">
      <span>Page {page + 1}</span>
      <div className="staff-actions">
        <button type="button" className="staff-secondary" disabled={disabled || page === 0} onClick={() => onPage(page - 1)}>Previous</button>
        <button type="button" className="staff-secondary" disabled={disabled || rows <= crmPageSize} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function CrmEmpty({ mark, title, children }: { mark: string; title: string; children?: ReactNode }) {
  return (
    <div className="crm-empty">
      <span className="crm-empty-mark" aria-hidden="true">{mark}</span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
  );
}
