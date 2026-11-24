import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { normalizeBangladeshPhone } from "@/lib/student-auth";

// Older accounts were created with a real email and only stored the phone in
// the profile. Phone-only login can't find them, so we resolve them here on the
// server without ever sending the email back to the browser.
export const legacyPhoneLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; password: string }) => {
    if (typeof d?.phone !== "string" || typeof d?.password !== "string" || d.password.length > 200) throw new Error("Invalid input");
    return { phone: normalizeBangladeshPhone(d.phone), password: d.password };
  })
  .handler(async ({ data }) => {
    // Legacy phone lookup requires a server-only service key. If it is not configured
    // (for example in a local checkout), skip this optional fallback instead of
    // crashing the app. Email/password and current phone auth continue to work.
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const local = "0" + data.phone.slice(4);
    const variants = [data.phone, data.phone.slice(1), local];
    const { data: profiles } = await supabaseAdmin.from("profiles").select("id").in("mobile", variants).limit(5);
    const url = process.env["SUPABASE_URL"]!;
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    for (const p of profiles ?? []) {
      const { data: u } = await supabaseAdmin.auth.admin.getUserById(p.id);
      const email = u.user?.email;
      if (!email) continue;
      const client = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
        global: { fetch: (i, init) => { const h = new Headers(init?.headers); if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization"); h.set("apikey", key); return fetch(i, { ...init, headers: h }); } },
      });
      const { data: s, error } = await client.auth.signInWithPassword({ email, password: data.password });
      if (!error && s.session) return { access_token: s.session.access_token, refresh_token: s.session.refresh_token };
    }
    return null;
  });

// Send a recovery email for older accounts that sign in with a phone stored in profiles.
export const sendLegacyPhonePasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => {
    if (typeof d?.phone !== "string") throw new Error("Invalid input");
    return { phone: normalizeBangladeshPhone(d.phone) };
  })
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return { sent: false };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const local = "0" + data.phone.slice(4);
    const variants = [data.phone, data.phone.slice(1), local];
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .in("mobile", variants)
      .limit(5);
    const url = process.env["SUPABASE_URL"]!;
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
      global: {
        fetch: (i, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(i, { ...init, headers: h });
        },
      },
    });
    for (const profile of profiles ?? []) {
      const { data: result } = await supabaseAdmin.auth.admin.getUserById(profile.id);
      const email = result.user?.email;
      if (!email || email.endsWith("@phone.ssc-exam-success.com")) continue;
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: "https://rakibeducation.vercel.app/login",
      });
      if (!error) return { sent: true };
    }
    return { sent: false };
  });
