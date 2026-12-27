import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const dataPath = process.env.NEXA_LOCAL_BACKEND_DATA ?? join(process.env.LOCALAPPDATA ?? homedir(), "NEXA", "LocalBackend");
const { publicKey } = JSON.parse(await readFile(join(dataPath, "settings.json"), "utf8"));
const adminDetails = await readFile(join(dataPath, "temporary-admin.txt"), "utf8");
const adminEmail = adminDetails.match(/^Email: (.+)$/m)?.[1];
const adminPassword = adminDetails.match(/^Password: (.+)$/m)?.[1];
const editorPath = join(dataPath, "temporary-test-editor.txt");
const editorEmail = "editor-test@nexa.example";

await writeFile(editorPath, `Email: ${editorEmail}\nPassword: ${randomBytes(24).toString("base64url")}Z9!\n`, {
  flag: "wx", mode: 0o600,
}).catch((error) => {
  if (error.code !== "EEXIST") throw error;
});
const editorPassword = (await readFile(editorPath, "utf8")).match(/^Password: (.+)$/m)?.[1];

const makeClient = () => createClient("http://127.0.0.1:54321", publicKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const admin = makeClient();
const editor = makeClient();
const visitor = makeClient();

const browserOrigin = "http://127.0.0.1:3000";
const preflight = await fetch("http://127.0.0.1:54321/auth/v1/token?grant_type=password", {
  method: "OPTIONS",
  headers: {
    Origin: browserOrigin,
    "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "apikey,content-type,x-supabase-api-version",
  },
});
assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), browserOrigin);
assert.match(preflight.headers.get("Access-Control-Allow-Headers") ?? "", /x-supabase-api-version/);

function successful(response, label) {
  assert.equal(response.error, null, `${label}: ${response.error?.message}`);
  return response.data;
}

successful(await admin.auth.signInWithPassword({ email: adminEmail, password: adminPassword }), "Admin signs in");
assert.equal(successful(await admin.rpc("nexa_staff_role"), "Admin role"), "admin");
const accounts = await admin.functions.invoke("create-editor", { body: { email: editorEmail, password: editorPassword } });
assert.ok(!accounts.error || accounts.error.context?.status === 409, "Admin can create an editor");
const editorSession = successful(await editor.auth.signInWithPassword({ email: editorEmail, password: editorPassword }), "Editor signs in");
assert.equal(successful(await editor.rpc("nexa_staff_role"), "Editor role"), "editor");
assert.equal((await editor.functions.invoke("create-editor", { body: { email: editorEmail, password: editorPassword } })).error?.context?.status, 403);
assert.equal((await visitor.functions.invoke("create-editor", { body: { email: editorEmail, password: editorPassword } })).error?.context?.status, 401);

const marker = randomBytes(6).toString("hex");
const address = `NEXA test ${marker}`;
let id;
let transactionId;
try {
  const listing = successful(await editor.from("listings").insert({
    address, suburb: "Norwood", type: "buy", category: "House", price: "Preview price",
    description: "Temporary verification record", bedrooms: 3, bathrooms: 2, car_spaces: 1,
    image_url: "", published: false, listed_on: "2026-12-17",
  }).select().single(), "Editor adds a draft");
  id = listing.id;
  assert.equal(successful(await visitor.from("listings").select("id").eq("id", id), "Public draft check").length, 0);
  assert.ok((await visitor.from("listings").insert({ address })).error, "Visitors cannot insert listings");
  successful(await editor.from("listings").update({ published: true, price: "Updated preview price" })
    .eq("id", id).eq("updated_at", listing.updated_at).select("id").single(), "Editor edits and publishes");
  assert.equal(successful(await visitor.from("listings").select("id").eq("id", id).single(), "Public published listing").id, id);
  successful(await editor.from("listings").delete().eq("id", id).select("id").single(), "Editor deletes");
  id = undefined;

  successful(await visitor.from("appraisals").insert({
    kind: "rental", property_location: address, requester_name: "NEXA verification",
    email: "verification@nexa.example", notes: "Temporary verification record",
  }), "Visitor submits an appraisal");
  assert.ok((await visitor.from("appraisals").select("id")).error, "Visitors cannot read appraisal requests");
  const request = successful(await editor.from("appraisals").select("id, status").eq("property_location", address).single(), "Editor reads appraisal");
  assert.equal(request.status, "new");
  const editorUpdate = await editor.from("appraisals").update({ status: "closed" }).eq("id", request.id).select("id").maybeSingle();
  assert.equal(editorUpdate.data, null, "Editors cannot update an appraisal");
  const editorDelete = await editor.from("appraisals").delete().eq("id", request.id).select("id").maybeSingle();
  assert.equal(editorDelete.data, null, "Editors cannot delete an appraisal");
  assert.equal(successful(await admin.from("appraisals").update({ status: "contacted" })
    .eq("id", request.id).select("status").single(), "Admin updates appraisal").status, "contacted");
  successful(await admin.from("appraisals").delete().eq("id", request.id).select("id").single(), "Admin deletes appraisal");

  const transactionInput = {
    client_name: "NEXA verification", property_address: address, kind: "sale", amount: 650000.25,
    transaction_date: "2026-12-18", status: "pending",
  };
  const transaction = successful(await admin.from("transactions").insert(transactionInput)
    .select("id,updated_at").single(), "Admin records a transaction");
  transactionId = transaction.id;
  assert.ok((await visitor.from("transactions").select("id")).error, "Visitors cannot read transactions");
  assert.equal(successful(await editor.from("transactions").select("id").eq("id", transactionId), "Editor transaction check").length,
    0, "Editors cannot view transactions");
  assert.ok((await editor.from("transactions").insert(transactionInput)).error, "Editors cannot create transactions");
  assert.equal(successful(await admin.from("transactions").update({ status: "completed" })
    .eq("id", transactionId).eq("updated_at", transaction.updated_at)
    .select("status").single(), "Admin completes transaction").status, "completed");
} finally {
  if (id) await admin.from("listings").delete().eq("id", id);
  if (transactionId) await admin.from("transactions").delete().eq("id", transactionId);
  await admin.from("appraisals").delete().eq("property_location", address);
}

const banner = successful(await admin.from("home_banner").select("*").eq("id", 1).single(), "Read banner");
let sitePageId;
let menuItemId;
try {
  const pageInput = { slug: `verification-${marker}`, title: address, body: "Temporary CMS verification" };
  assert.ok((await editor.from("site_pages").insert(pageInput)).error, "Editors cannot create pages");
  const page = successful(await admin.from("site_pages").insert(pageInput).select("id,updated_at").single(), "Admin saves a draft page");
  sitePageId = page.id;
  assert.equal(successful(await visitor.from("site_pages").select("id").eq("id", sitePageId), "Public page draft check").length, 0);
  assert.equal(successful(await editor.from("site_pages").select("id").eq("id", sitePageId), "Editor page draft check").length, 0);

  const menuInput = { label: address, placement: "header", position: 100, page_id: sitePageId };
  assert.ok((await editor.from("site_menu_items").insert(menuInput)).error, "Editors cannot make menu links");
  const menu = successful(await admin.from("site_menu_items").insert(menuInput).select("id").single(), "Admin links to a page");
  menuItemId = menu.id;
  assert.equal(successful(await visitor.from("site_menu_items").select("id").eq("id", menuItemId), "Draft page menu link check").length, 0);

  successful(await admin.from("site_pages").update({ published: true, title: `${address} updated` })
    .eq("id", sitePageId).eq("updated_at", page.updated_at).select("id").single(), "Admin edits and publishes a page");
  assert.equal(successful(await visitor.from("site_pages").select("title").eq("id", sitePageId).single(), "Public page check").title, `${address} updated`);
  const link = successful(await visitor.from("site_menu_items").select("label,site_pages(slug,published)")
    .eq("id", menuItemId).single(), "Visitor reads link to the published page");
  assert.equal(link.site_pages.slug, pageInput.slug);
  successful(await admin.from("site_menu_items").update({ label: `${address} revised`, position: 200, visible: false })
    .eq("id", menuItemId).select("id").single(), "Admin updates a menu link");
  assert.equal(successful(await visitor.from("site_menu_items").select("id").eq("id", menuItemId), "Hidden link check").length, 0);
  assert.equal((await admin.from("site_pages").delete().eq("id", sitePageId)).error?.code, "23503", "A linked page cannot be deleted");
  successful(await admin.from("site_menu_items").delete().eq("id", menuItemId).select("id").single(), "Admin removes a menu link");
  menuItemId = undefined;
  successful(await admin.from("site_pages").delete().eq("id", sitePageId).select("id").single(), "Admin deletes the page");
  sitePageId = undefined;

  const denied = await editor.from("home_banner").update({ headline: address }).eq("id", 1).select("id").maybeSingle();
  assert.equal(denied.data, null, "Editors cannot change the homepage banner");
  successful(await admin.from("home_banner").update({ headline: address }).eq("id", 1)
    .eq("updated_at", banner.updated_at).select("id").single(), "Admin updates the homepage banner");
  assert.equal(successful(await visitor.from("home_banner").select("headline").eq("id", 1).single(), "Visitor sees the updated banner").headline, address);
} finally {
  if (menuItemId) await admin.from("site_menu_items").delete().eq("id", menuItemId);
  if (sitePageId) await admin.from("site_pages").delete().eq("id", sitePageId);
  await admin.from("home_banner").update({ headline: banner.headline }).eq("id", 1).eq("headline", address);
}

const agentInput = { name: `${address} agent`, email: "verification@nexa.example", phone: "+61 8 7000 0000" };
let adminAgentId;
let editorAgentId;
let propertyId;
try {
  const managed = successful(await admin.from("agent_profiles").insert(agentInput).select("id").single(), "Admin creates an agent profile");
  adminAgentId = managed.id;
  assert.ok((await visitor.from("agent_profiles").select("id")).error, "Visitors cannot browse the agent directory");
  assert.ok((await editor.from("agent_profiles").insert(agentInput)).error, "An editor cannot create a profile for someone else");
  const personal = successful(await editor.from("agent_profiles").insert({ ...agentInput, owner_id: editorSession.user.id })
    .select("id,updated_at").single(), "Editor creates their own agent profile");
  editorAgentId = personal.id;
  successful(await admin.from("agent_profiles").update({ published: true }).eq("id", adminAgentId).select("id").single(), "Admin publishes a managed profile");
  const otherEdit = await editor.from("agent_profiles").update({ name: "Unauthorised edit" }).eq("id", adminAgentId).select("id").maybeSingle();
  assert.equal(otherEdit.data, null, "An editor cannot edit another agent's profile");

  const listing = successful(await editor.from("listings").insert({
    address, suburb: "Norwood", type: "buy", category: "House", price: "Contact agent", description: "Temporary verification record",
    bedrooms: 3, bathrooms: 2, car_spaces: 1, agent_id: editorAgentId, headline: "Verification headline", land_area_sqm: 324,
    calculator_price: 865000, gallery_urls: ["https://example.com/photo.webp"], floor_plan_urls: ["https://example.com/plan.pdf"],
  }).select("id").single(), "Editor assigns an agent and adds listing information");
  propertyId = listing.id;
  async function publicAgent() {
    return successful(await visitor.rpc("nexa_listing_agent", { listing_id: propertyId }), "Public listing contact lookup");
  }
  successful(await editor.from("agent_profiles").update({ published: true }).eq("id", editorAgentId)
    .eq("updated_at", personal.updated_at).select("id").single(), "Editor publishes their own profile");
  assert.deepEqual(await publicAgent(), [], "Draft listings do not expose agent contacts");
  successful(await editor.from("listings").update({ published: true }).eq("id", propertyId).select("id").single(), "Editor publishes the listing");
  const contact = await publicAgent();
  assert.equal(contact[0].email, agentInput.email);
  assert.equal(contact[0].owner_id, undefined, "Public contact omits account metadata");
  const visible = successful(await visitor.from("listings").select("headline,gallery_urls,floor_plan_urls,calculator_price,land_area_sqm")
    .eq("id", propertyId).single(), "Read published listing details");
  assert.equal(visible.calculator_price, 865000);
  assert.equal(visible.floor_plan_urls[0], "https://example.com/plan.pdf");
  assert.ok((await editor.from("listings").update({ floor_plan_urls: ["javascript:alert(1)"] }).eq("id", propertyId)).error);
  successful(await editor.from("agent_profiles").update({ published: false }).eq("id", editorAgentId).select("id").single(), "Editor hides their own profile");
  assert.deepEqual(await publicAgent(), [], "Unpublished profiles stay private");
  successful(await admin.from("agent_profiles").delete().eq("id", editorAgentId).select("id").single(), "Admin removes an assigned agent profile");
  editorAgentId = undefined;
  assert.equal(successful(await visitor.from("listings").select("agent_id").eq("id", propertyId).single(), "Read listing after removing agent").agent_id, null);
} finally {
  if (propertyId) await admin.from("listings").delete().eq("id", propertyId);
  if (editorAgentId) await admin.from("agent_profiles").delete().eq("id", editorAgentId);
  if (adminAgentId) await admin.from("agent_profiles").delete().eq("id", adminAgentId);
}

const area = `Verification ${marker}`;
const relatedInput = {
  suburb: area, type: "buy", category: "House", price: "$865,000", description: "Temporary related-listing test",
  bathrooms: 2, car_spaces: 1, published: true,
};
const relatedRows = [];
try {
  const photos = Array.from({ length: 24 }, (_, index) => `https://example.com/photo-${index + 1}.webp`);
  const created = successful(await editor.from("listings").insert([
    { ...relatedInput, address: `${address} target`, bedrooms: 3, gallery_urls: photos },
    { ...relatedInput, address: `${address} close match`, bedrooms: 3 },
    { ...relatedInput, address: `${address} more bedrooms`, bedrooms: 5 },
    { ...relatedInput, address: `${address} apartment`, bedrooms: 3, category: "Apartment" },
    { ...relatedInput, address: `${address} rental`, bedrooms: 3, type: "rent" },
    { ...relatedInput, address: `${address} draft`, bedrooms: 3, published: false },
  ]).select("id,address"), "Editor creates listings with up to 24 gallery photos");
  relatedRows.push(...created);
  const target = relatedRows.find((row) => row.address.endsWith(" target"));
  const draft = relatedRows.find((row) => row.address.endsWith(" draft"));
  const related = successful(await visitor.rpc("nexa_related_listings", { target_listing_id: target.id }).select("address"), "Read three related properties");
  assert.deepEqual(related.map((row) => row.address), [`${address} close match`, `${address} more bedrooms`, `${address} apartment`]);
  assert.deepEqual(successful(await editor.rpc("nexa_related_listings", { target_listing_id: draft.id }), "Draft listings get no public recommendations"), []);
  assert.ok((await editor.from("listings").update({ gallery_urls: [...photos, "https://example.com/photo-25.webp"] }).eq("id", target.id)).error, "The gallery cap is enforced by the database");

  const photoKey = `listings/${randomBytes(16).toString("hex")}/full.webp`;
  const webp = new Blob([new Uint8Array(768 * 1024 + 1)], { type: "image/webp" });
  assert.ok((await editor.storage.from("nexa-photos").upload(photoKey, webp, { contentType: "image/webp" })).error, "Storage rejects oversized photo uploads");
  const jpeg = new Blob([new Uint8Array([255, 216, 255, 217])], { type: "image/jpeg" });
  assert.ok((await editor.storage.from("nexa-photos").upload(photoKey, jpeg, { contentType: "image/jpeg" })).error, "Storage requires WebP images");
  const legacyKey = `listings/${randomBytes(16).toString("hex")}.jpg`;
  assert.ok((await editor.storage.from("nexa-media").upload(legacyKey, jpeg, { contentType: "image/jpeg" })).error, "The legacy upload endpoint cannot bypass photo optimisations");
} finally {
  if (relatedRows.length) await admin.from("listings").delete().in("id", relatedRows.map((row) => row.id));
}

console.log("Verified CRM permissions, listing contacts, similar-property ranking, gallery limits, and photo storage rules.");
