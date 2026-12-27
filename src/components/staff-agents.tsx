"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CrmEmpty, CrmPager, CrmSearch, CrmTable, crmPageSize, crmSearch } from "@/components/crm-table";
import { formText, mediaUpload, StaffMediaField } from "@/components/staff-media-field";
import type { AgentInput, AgentRecord, NexaBackend } from "@/lib/supabase";

type AgentEdit = { profile: AgentRecord | null; owner: string | null };

export function StaffAgents({ client, userId, admin }: { client: NexaBackend; userId: string; admin: boolean }) {
  const [result, setResult] = useState<{ page: number; search: string; version: number; items: AgentRecord[]; mine: AgentRecord | null; error: boolean }>();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<AgentEdit>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const active = result?.page === page && result.search === search && result.version === version ? result : undefined;
  const refresh = () => setVersion((value) => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    const mine = client.from("agent_profiles").select("*").eq("owner_id", userId).abortSignal(controller.signal).maybeSingle();
    const start = page * crmPageSize;
    const directory = client.from("agent_profiles").select("*").order("name").order("id").range(start, start + crmPageSize).abortSignal(controller.signal);
    if (search.trim()) directory.ilike("name", crmSearch(search));

    void Promise.all([mine, admin ? directory : null]).then(([personal, profiles]) => {
      if (!controller.signal.aborted) setResult({
        page, search, version, items: profiles?.data ?? [], mine: personal.data, error: Boolean(personal.error || profiles?.error),
      });
    });
    return () => controller.abort();
  }, [admin, client, page, search, userId, version]);

  function edit(profile: AgentRecord | null, owner: string | null) {
    setEditing({ profile, owner });
    setMessage("");
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = formText(fields, "email");
    const phone = formText(fields, "phone");
    if (!email && !phone) { setError("Enter a public work email or phone number for enquiries."); return; }
    if (phone && (!/^\+?[(0-9][\d ().-]{6,29}$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
      setError("Enter a valid work phone number including the area code.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const upload = mediaUpload(form, fields, "photo_url", "agents", "image");
      const input: AgentInput = {
        owner_id: editing.owner, name: formText(fields, "name"), job_title: formText(fields, "job_title"),
        email, phone, bio: formText(fields, "bio"), photo_url: await upload(client), published: fields.has("published"),
      };
      const current = editing.profile;
      const { data, error: saveError } = current
        ? await client.from("agent_profiles").update(input).eq("id", current.id).eq("updated_at", current.updated_at).select("id").maybeSingle()
        : await client.from("agent_profiles").insert(input).select("id").single();
      if (saveError?.code === "23505") throw new Error("This account already has a profile. Cancel and reopen your profile to edit it.");
      if (saveError) throw new Error("The agent profile could not be saved. Check the fields and try again.");
      if (!data) throw new Error("This profile changed while you were editing it. Cancel and reopen it to see the latest version.");
      setEditing(undefined);
      setMessage(input.published ? "Agent profile saved and ready to display on assigned listings." : "Agent profile saved as a draft.");
      if (!current) { setSearch(""); setPage(0); }
      refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The agent profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(profile: AgentRecord) {
    if (!window.confirm(`Delete ${profile.name}’s profile and remove it from all assigned listings?`)) return;
    setBusy(true);
    setMessage("");
    setError("");
    const { data, error: deleteError } = await client.from("agent_profiles").delete().eq("id", profile.id)
      .eq("updated_at", profile.updated_at).select("id").maybeSingle();
    setBusy(false);
    if (deleteError || !data) setError("The profile could not be removed. The directory has been refreshed.");
    else {
      setMessage("Agent profile removed.");
      if (active?.items.length === 1 && page > 0) setPage(page - 1);
    }
    refresh();
  }

  const profile = editing?.profile;

  return (
    <section className="staff-panel">
      {message && <p className="form-preview-status" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {editing && (
        <form className="nexa-form staff-card" onSubmit={save}>
          <h2>{editing.owner === userId ? "My agent profile" : profile ? "Edit agent profile" : "Add agent profile"}</h2>
          <fieldset className="cms-form-fields" disabled={busy}>
            <div className="staff-fields">
              <label>Full name<input name="name" maxLength={120} required defaultValue={profile?.name} /></label>
              <label>Job title <input name="job_title" maxLength={100} defaultValue={profile?.job_title} placeholder="e.g. Sales agent" /></label>
              <label>Public work email<input name="email" type="email" maxLength={200} defaultValue={profile?.email} /></label>
              <label>Public work phone<input name="phone" type="tel" maxLength={30} defaultValue={profile?.phone} placeholder="e.g. +61 8 7000 0000" /></label>
            </div>
            <label>Short bio<textarea name="bio" rows={3} maxLength={700} defaultValue={profile?.bio} /></label>
            <StaffMediaField name="photo_url" label="Profile photo" kind="image" value={profile?.photo_url} optional />
            <label className="form-checkbox"><input name="published" type="checkbox" defaultChecked={profile?.published} /> Show this profile on assigned listings</label>
          </fieldset>
          <div className="staff-actions">
            <button type="submit" className="nexa-button crm-primary" disabled={busy}>{busy ? "Saving…" : "Save agent profile"}</button>
            <button type="button" className="staff-secondary" disabled={busy} onClick={() => { setEditing(undefined); setError(""); refresh(); }}>Cancel</button>
          </div>
        </form>
      )}
      {admin ? (
        <CrmTable title="Agent directory" controls={<>
          <CrmSearch label="Search by agent name" value={search} onSearch={(value) => { setSearch(value); setPage(0); }} />
          <button type="button" className="staff-secondary" disabled={!active || active.error || busy || Boolean(editing)} onClick={() => edit(active?.mine ?? null, userId)}>My profile</button>
          <button type="button" className="nexa-button crm-primary crm-table-action" disabled={!active || active.error || busy || Boolean(editing)} onClick={() => edit(null, null)}>+ Add agent</button>
        </>}>
          <div className="crm-table-scroll"><table className="crm-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Contact</th><th scope="col">Status</th><th scope="col" className="crm-align-end">Actions</th></tr></thead>
            <tbody>{active?.items.slice(0, crmPageSize).map((item) => (
              <tr key={item.id}>
                <td><strong>{item.name}</strong>{item.job_title && <small>{item.job_title}</small>}</td>
                <td>{item.email || item.phone}{item.email && item.phone && <small>{item.phone}</small>}</td>
                <td><span className={`crm-chip crm-chip-${item.published ? "green" : "neutral"}`}>{item.published ? "Published" : "Draft"}</span></td>
                <td><div className="crm-row-actions">
                  <button type="button" className="staff-secondary crm-row-button" disabled={busy || Boolean(editing)} aria-label={`Edit ${item.name}`} onClick={() => edit(item, item.owner_id)}>Edit</button>
                  <button type="button" className="staff-text-action crm-row-button" disabled={busy || Boolean(editing)} aria-label={`Delete ${item.name}`} onClick={() => void remove(item)}>Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
          {!active && <CrmEmpty mark="♙" title="Loading agents…" />}
          {active?.error && <CrmEmpty mark="♙" title="Agent profiles could not be loaded"><button className="crm-link-button" type="button" onClick={refresh}>Try again</button></CrmEmpty>}
          {active && !active.error && !active.items.length && <CrmEmpty mark="♙" title={search ? "No matching agents" : "No agent profiles yet"} />}
          <CrmPager page={page} rows={active?.items.length ?? 0} disabled={busy || Boolean(editing)} onPage={setPage} />
        </CrmTable>
      ) : !editing && (
        <div className="staff-card">
          {!active && <p role="status">Loading your profile…</p>}
          {active?.error && <button className="crm-link-button" type="button" onClick={refresh}>Try loading your profile again</button>}
          {active && !active.error && <>
            <h2>{active.mine?.name ?? "Create your agent profile"}</h2>
            <p>{active.mine?.published ? "Your profile can appear on published listings assigned to you." : "Add your work contact details to appear on listings assigned to you."}</p>
            <button type="button" className="nexa-button crm-primary" onClick={() => edit(active.mine, userId)}>{active.mine ? "Edit my profile" : "Create my profile"}</button>
          </>}
        </div>
      )}
    </section>
  );
}
