import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Strips invisible characters/spaces that come along when copying an email.
export function cleanEmail(v: string) {
  return v
    .replace(/[\u200B-\u200D\uFEFF\u00A0\s]/g, "")
    .replace(/^mailto:/i, "")
    .toLowerCase();
}

const input = z.object({
  email: z.preprocess(
    (v) => (typeof v === "string" ? cleanEmail(v) : v),
    z.string().email("Email inválido").max(255),
  ),
  password: z.string().max(72).optional().default(""),
  fullAccess: z.boolean(),
});

// Grants admin to an existing account without changing its password. Only full admins may call it.
export const createAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data, context }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: ok } = await (context.supabase as any).rpc("is_full_admin", {
      _user_id: context.userId,
    });
    if (!ok)
      throw new Error("Só administradores com acesso completo podem adicionar administradores.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email;

    const { data: prof } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();

    // Every account gets a profile via the on_auth_user_created trigger.
    const userId: string | null = prof?.id ?? null;
    const existed = true;

    // Never create accounts or set passwords: the person keeps their own login.
    if (!userId)
      throw new Error(
        "Esse email ainda não tem cadastro no app. Peça para a pessoa se cadastrar (email e senha ou Gmail) e depois torne admin.",
      );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const roles = supabaseAdmin.from("user_roles") as any;
    await roles.delete().eq("user_id", userId).eq("role", "admin");
    const { error: e2 } = await roles.insert({
      user_id: userId,
      role: "admin",
      full_access: data.fullAccess,
    });
    if (e2) throw new Error(e2.message);
    return { ok: true, existed };
  });
