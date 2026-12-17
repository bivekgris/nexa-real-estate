import { createClient } from "npm:@supabase/supabase-js@2.120.1";
import { handleCreateEditor } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL");
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = url && secret
  ? createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } })
  : null;

Deno.serve((request) => handleCreateEditor(request, supabase ? {
  async getRole(token) {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return typeof data.user.app_metadata.nexa_role === "string" ? data.user.app_metadata.nexa_role : "visitor";
  },
  async createEditor({ email, password }) {
    const { error } = await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      password,
      app_metadata: { nexa_role: "editor" },
    });
    if (error?.code === "email_exists" || error?.code === "user_already_exists") return "duplicate";
    return error ? "failed" : "created";
  },
} : undefined));
