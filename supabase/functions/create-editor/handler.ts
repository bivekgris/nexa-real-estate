type EditorAccount = { email: string; password: string };
type EditorServices = {
  requirePassword?: boolean;
  getRole: (token: string) => Promise<string | null>;
  createEditor: (account: EditorAccount) => Promise<"created" | "duplicate" | "failed">;
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(status: number, body: Record<string, string>) {
  return Response.json(body, { status, headers: cors });
}

export async function handleCreateEditor(request: Request, services?: EditorServices) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return reply(405, { message: "Use POST." });

  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply(401, { message: "Sign in to continue." });
  if (!services) return reply(503, { message: "Account creation is unavailable." });

  const role = await services.getRole(token);
  if (role === null) return reply(401, { message: "Sign in to continue." });
  if (role !== "admin") return reply(403, { message: "Only admins can create editors." });

  const input = await request.json().catch(() => null);
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return reply(400, { message: "Enter a valid email address." });
  }

  const password = typeof input?.password === "string" ? input.password : "";
  if (!password && services.requirePassword) return reply(400, { message: "Set an initial password for this local account." });
  if (password && (password.length < 12 || new TextEncoder().encode(password).length > 72)) {
    return reply(400, { message: "Use an initial password of at least 12 characters and no more than 72 bytes." });
  }

  const outcome = await services.createEditor({ email, password: password || crypto.randomUUID() + crypto.randomUUID() });
  if (outcome === "duplicate") return reply(409, { message: "An account already exists for that email address." });
  if (outcome !== "created") return reply(502, { message: "The editor account could not be created." });
  return reply(201, { email });
}
