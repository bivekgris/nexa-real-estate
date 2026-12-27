import { randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { handleCreateEditor } from "../functions/create-editor/handler.ts";
import { localMediaStorage } from "./media-storage.mjs";

if (process.env.NODE_ENV === "production") throw new Error("Use a production Supabase deployment for a public site.");
process.env.EXPERIMENTAL_STORAGE = "1";
const { App } = await import("@supabase/lite");
const { createPgliteConnection } = await import("@supabase/lite/pglite");

const webUrl = "http://127.0.0.1:3000";
const apiAddress = "127.0.0.1:54321";
const apiUrl = `http://${apiAddress}`;
const root = fileURLToPath(new URL("../../", import.meta.url));
const dataPath = process.env.NEXA_LOCAL_BACKEND_DATA ?? join(process.env.LOCALAPPDATA ?? homedir(), "NEXA", "LocalBackend");
const credentialPath = join(dataPath, "temporary-admin.txt");
const settingsPath = join(dataPath, "settings.json");

async function readOrCreate(path, content) {
  await writeFile(path, content, { flag: "wx", mode: 0o600 }).catch((error) => {
    if (error.code !== "EEXIST") throw error;
  });
  return readFile(path, "utf8");
}

await mkdir(dataPath, { recursive: true, mode: 0o700 });
const settings = JSON.parse(await readOrCreate(settingsPath, JSON.stringify({
  publicKey: `sb_publishable_${randomBytes(24).toString("base64url")}`,
  jwtSecret: randomBytes(48).toString("base64url"),
})));
const connection = await createPgliteConnection({ url: join(dataPath, "postgres") });
const app = new App({
  connection,
  auth: {
    enabled: true,
    enable_signup: true,
    publishable_key: settings.publicKey,
    jwt_secret: settings.jwtSecret,
    site_url: webUrl,
    email: { enable_confirmations: false },
  },
  studio: { enabled: false },
  storage: { enabled: true, file_size_limit: "20MiB" },
});
app._storageAdapter = localMediaStorage(join(dataPath, "storage"));
await app.ensureSystemSchema();

const migrations = join(root, "supabase", "migrations");
await connection.driver.exec(`
  do $$
  begin
    if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  end;
  $$;
  create schema if not exists nexa_local;
  create table if not exists nexa_local.migrations (filename text primary key);
`);
for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
  const sql = await readFile(join(migrations, file), "utf8");
  await connection.driver.transaction(async (tx) => {
    const existing = await tx.query("select 1 from nexa_local.migrations where filename = $1", [file]);
    if (existing.rows.length) return;
    await tx.exec(sql);
    await tx.query("insert into nexa_local.migrations values ($1)", [file]);
  });
}

const makeClient = () => app.getClient({ auth: { persistSession: false, autoRefreshToken: false } });

// Lite applies broad development grants when it first detects RLS. Restore NEXA's grants before listening.
const warmup = await makeClient().from("listings").select("id").limit(1);
if (warmup.error) throw new Error(`Could not initialise local listing permissions: ${warmup.error.message}`);
for (const file of (await readdir(migrations)).filter((name) => name.endsWith("_grants.sql")).sort()) {
  await connection.driver.exec(await readFile(join(migrations, file), "utf8"));
}
await connection.driver.exec("alter default privileges in schema public revoke all on tables from anon, authenticated;");

async function createLocalAccount({ email, password }, role) {
  const existing = await connection.driver.query("select id from auth.users where lower(email) = $1", [email]);
  if (existing.rows.length) return "duplicate";

  const { data, error } = await makeClient().auth.signUp({ email, password });
  if (error || !data.user) return "failed";

  const changed = await connection.driver.query(`
    update auth.users
    set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('nexa_role', $1::text)
    where id = $2 and raw_app_meta_data ->> 'nexa_role' is null
    returning id
  `, [role, data.user.id]);
  return changed.rows.length ? "created" : "failed";
}

const adminEmail = "admin@nexa.example";
const adminPassword = (await readOrCreate(credentialPath, [
  "Temporary local NEXA admin",
  `Sign-in: ${webUrl}/staff`,
  `Email: ${adminEmail}`,
  `Password: ${randomBytes(24).toString("base64url")}Z9!`,
  "",
].join("\n"))).match(/^Password: (.+)$/m)?.[1];
if (!adminPassword) throw new Error("The temporary admin credentials file is incomplete.");
if (await createLocalAccount({ email: adminEmail, password: adminPassword }, "admin") === "failed") {
  throw new Error("The temporary NEXA admin could not be created.");
}

const localEnv = `NEXT_PUBLIC_SUPABASE_URL=${apiUrl}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${settings.publicKey}\n`;
const existingEnv = await readOrCreate(join(root, ".env.local"), localEnv);
if (existingEnv !== localEnv) console.log("The existing .env.local was preserved. Point the development site at the local backend to use it.");

const routes = new Set([
  "/auth/v1/token", "/auth/v1/logout", "/auth/v1/user",
  "/rest/v1/listings", "/rest/v1/appraisals", "/rest/v1/transactions", "/rest/v1/rpc/nexa_staff_role",
  "/rest/v1/home_banner", "/rest/v1/site_pages", "/rest/v1/site_menu_items",
  "/rest/v1/agent_profiles", "/rest/v1/rpc/nexa_listing_agent",
  "/rest/v1/rpc/nexa_related_listings",
]);
const allowedOrigins = new Set([webUrl, "http://localhost:3000"]);

const server = serve({
  port: 54321,
  hostname: "127.0.0.1",
  async fetch(request, env) {
    const { host, pathname } = new URL(request.url);
    const origin = request.headers.get("origin");
    if (host !== apiAddress || (origin && !allowedOrigins.has(origin))) return new Response(null, { status: 403 });
    const siteMedia = /^\/storage\/v1\/object\/(public\/)?nexa-media\/(banner|listings|agents|floor-plans)\/[a-f0-9-]+\.(jpg|png|webp|mp4|pdf)$/.test(pathname);
    const optimisedPhoto = /^\/storage\/v1\/object\/(public\/)?nexa-photos\/(banner|listings|agents|floor-plans)\/[a-f0-9-]+\/(full|preview)\.webp$/.test(pathname);
    if (!routes.has(pathname) && !siteMedia && !optimisedPhoto && pathname !== "/functions/v1/create-editor") return new Response(null, { status: 404 });

    const cors = new Headers();
    if (origin) {
      cors.set("Access-Control-Allow-Origin", origin);
      cors.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS, POST, PUT, PATCH, DELETE");
      cors.set("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info, x-supabase-api-version, prefer, accept-profile, content-profile, range, range-unit, x-upsert");
      cors.set("Access-Control-Expose-Headers", "content-range, range, preference-applied");
      cors.set("Vary", "Origin");
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    let response;
    if (pathname === "/functions/v1/create-editor") {
      response = await handleCreateEditor(request, {
        requirePassword: true,
        async getRole(token) {
          const { data, error } = await makeClient().auth.getUser(token);
          return !error && data.user ? data.user.app_metadata.nexa_role ?? "visitor" : null;
        },
        createEditor: (account) => createLocalAccount(account, "editor"),
      });
    } else {
      response = await app.fetch(request, { peerAddress: env.incoming.socket.remoteAddress ?? null });
    }
    if (!origin) return response;
    const headers = new Headers(response.headers);
    for (const [name, value] of cors) headers.set(name, value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
}, () => {
  console.log(`Temporary NEXA backend listening at ${apiUrl}.`);
  console.log(`Local admin details: ${credentialPath}`);
});

process.on("SIGINT", () => server.close(() => void connection.close()));
