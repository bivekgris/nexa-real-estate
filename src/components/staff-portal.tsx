"use client";

import { useEffect, useState, type FormEvent } from "react";
import { StaffAppraisals } from "@/components/staff-appraisals";
import { StaffListings } from "@/components/staff-listings";
import { backendConfigured, getSupabase, localBackend, type NexaBackend, type StaffRole } from "@/lib/supabase";
import { publicPath } from "@/lib/site-paths";

type AuthState = { userId: string; email: string } | null | undefined;
type RoleCheck = { userId: string; role: StaffRole | null; failed: boolean };

function StaffCredentials({ client, recovery, onPasswordSet }: {
  client: NexaBackend;
  recovery: boolean;
  onPasswordSet: () => void;
}) {
  const [reset, setReset] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setPending(true);
    setErrorMessage("");
    setNotice("");

    if (recovery) {
      const { error } = await client.auth.updateUser({ password });
      if (error) setErrorMessage("Your password could not be saved. Try a different password.");
      else onPasswordSet();
    } else if (reset) {
      const redirectTo = new URL(publicPath("/staff/"), window.location.origin).href;
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) setErrorMessage("A password link could not be requested. Try again shortly.");
      else setNotice("If this address is registered, check your inbox for a password link.");
    } else {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) setErrorMessage("Sign-in failed. Check your email and password.");
    }
    setPending(false);
  }

  const title = recovery ? "Set your password" : reset ? "Request a password link" : "Staff sign-in";
  return (
    <section className="staff-auth">
      <h1 className="information-heading">{title}</h1>
      <form className="nexa-form staff-card" onSubmit={submit}>
        {!recovery && <label>Email<input name="email" type="email" autoComplete="username" maxLength={200} required /></label>}
        {!reset && (
          <label>
            {recovery ? "New password" : "Password"}
            <input name="password" type="password" autoComplete={recovery ? "new-password" : "current-password"} minLength={recovery ? 12 : undefined} maxLength={72} required />
          </label>
        )}
        <div className="staff-actions">
          <button type="submit" className="nexa-button" disabled={pending}>{pending ? "Please wait…" : title}</button>
          {!recovery && !localBackend && (
            <button type="button" className="staff-text-action" disabled={pending} onClick={() => {
              setNotice("");
              setErrorMessage("");
              setReset(!reset);
            }}>
              {reset ? "Back to sign-in" : "Set or reset password"}
            </button>
          )}
        </div>
        {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
        {notice && <p role="status" className="form-preview-status">{notice}</p>}
      </form>
    </section>
  );
}

function StaffAccounts({ client }: { client: NexaBackend }) {
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function createEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("initial-password") ?? "");
    setPending(true);
    setNotice("");
    setErrorMessage("");
    const { error } = await client.functions.invoke("create-editor", { body: { email, password } });
    setPending(false);
    if (error) {
      const response = error.context instanceof Response ? await error.context.json().catch(() => null) : null;
      setErrorMessage(typeof response?.message === "string" ? response.message : "The editor account could not be created.");
      return;
    }
    form.reset();
    setNotice(password
      ? `Editor account created for ${email}. Share the initial password privately.`
      : `Editor account created for ${email}. They can use Set or reset password on the staff sign-in page.`);
  }

  return (
    <section className="staff-auth" aria-labelledby="staff-accounts-title">
      <h2 id="staff-accounts-title">Create an editor</h2>
      <form className="nexa-form staff-card" onSubmit={createEditor}>
        <label>Editor email<input name="email" type="email" maxLength={200} required /></label>
        <label>
          <span>Initial password {!localBackend && <span className="form-optional">(optional)</span>}</span>
          <input name="initial-password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required={localBackend} aria-describedby="editor-password-help" />
        </label>
        <p id="editor-password-help">{localBackend
          ? "The editor will use this password on the local staff site."
          : "Leave blank to let the editor set their password by email."}</p>
        <button className="nexa-button" type="submit" disabled={pending}>{pending ? "Creating…" : "Create editor"}</button>
        {errorMessage && <p role="alert" className="form-error">{errorMessage}</p>}
        {notice && <p role="status" className="form-preview-status">{notice}</p>}
      </form>
    </section>
  );
}

function StaffDashboard({ client, role }: { client: NexaBackend; role: StaffRole }) {
  const [panel, setPanel] = useState<"listings" | "appraisals" | "accounts">("listings");
  return (
    <>
      <nav className="staff-nav" aria-label="Staff tools">
        <button type="button" aria-pressed={panel === "listings"} onClick={() => setPanel("listings")}>Listings</button>
        <button type="button" aria-pressed={panel === "appraisals"} onClick={() => setPanel("appraisals")}>Appraisals</button>
        {role === "admin" && <button type="button" aria-pressed={panel === "accounts"} onClick={() => setPanel("accounts")}>Staff accounts</button>}
      </nav>
      {panel === "listings" && <StaffListings client={client} />}
      {panel === "appraisals" && <StaffAppraisals client={client} canManage={role === "admin"} />}
      {panel === "accounts" && role === "admin" && <StaffAccounts client={client} />}
    </>
  );
}

export function StaffPortal() {
  const client = getSupabase();
  const [auth, setAuth] = useState<AuthState>();
  const [roleCheck, setRoleCheck] = useState<RoleCheck>();
  const [recovery, setRecovery] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const userId = auth?.userId;

  useEffect(() => {
    if (!client) return;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      if (event === "SIGNED_OUT") {
        setRecovery(false);
        setRoleCheck(undefined);
      }
      setAuth(session ? { userId: session.user.id, email: session.user.email ?? "" } : null);
    });
    return () => subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    if (!client || !userId) return;
    const controller = new AbortController();
    void client.rpc("nexa_staff_role").abortSignal(controller.signal).then(({ data, error }) => {
      if (!controller.signal.aborted) setRoleCheck({ userId, role: data, failed: Boolean(error) });
    });
    return () => controller.abort();
  }, [client, userId]);

  if (!backendConfigured) return <><h1 className="information-heading">Staff area</h1><p>The NEXA backend has yet to be connected.</p></>;
  if (!client || auth === undefined) return <p role="status">Loading staff sign-in…</p>;
  if (!auth || recovery) return <StaffCredentials key={recovery ? "recovery" : "signin"} client={client} recovery={recovery} onPasswordSet={() => setRecovery(false)} />;

  const access = roleCheck?.userId === auth.userId ? roleCheck : undefined;
  return (
    <>
      <header className="staff-heading">
        <div>
          <h1 className="information-heading">Staff dashboard</h1>
          <p>{auth.email}{access?.role && ` · ${access.role === "admin" ? "Admin" : "Editor"}`}</p>
        </div>
        <button type="button" className="staff-secondary" onClick={async () => {
          const { error } = await client.auth.signOut({ scope: "local" });
          setSignOutError(Boolean(error));
        }}>Sign out</button>
      </header>
      {signOutError && <p role="alert" className="form-error">Sign-out failed. Please try again.</p>}
      {!access && <p role="status">Checking staff access…</p>}
      {access && !access.role && <p role="alert">{access.failed ? "Staff access could not be verified." : "This account does not have staff access."}</p>}
      {access?.role && <StaffDashboard key={auth.userId} client={client} role={access.role} />}
    </>
  );
}
