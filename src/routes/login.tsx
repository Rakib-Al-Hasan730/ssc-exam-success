import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { normalizeBangladeshPhone, phoneToAuthEmail } from "@/lib/student-auth";
import { btn, card, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/login")({
  head: () => meta("Student Login", "Log in to your SSC Exam Portal student account."),
  component: Login,
});

function Login() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <form className="${card} space-y-4 p-7" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const rawPhone = String(f.get("phone") ?? "").trim();
        const password = String(f.get("password") ?? "");
        let authEmail: string;
        try {
          authEmail = phoneToAuthEmail(normalizeBangladeshPhone(rawPhone));
        } catch {
          return void toast.error(t("Enter a valid Bangladeshi mobile number", "সঠিক বাংলাদেশি মোবাইল নম্বর দাও"));
        }
        setBusy(true);
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
        setBusy(false);
        if (error) return void toast.error(t("Phone number or password is incorrect", "ফোন নম্বর অথবা পাসওয়ার্ড ভুল"));
        nav({ to: "/dashboard" });
      }}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Student Login", "শিক্ষার্থী লগইন")}</h1>
        <input required name="phone" className={input} type="tel" inputMode="tel" placeholder={t("Phone number (01XXXXXXXXX)", "ফোন নম্বর (01XXXXXXXXX)")} />
        <input required name="password" className={input} type="password" minLength={6} placeholder={t("Password", "পাসওয়ার্ড")} />
        <button disabled={busy} className="${btn} w-full disabled:opacity-60">{busy ? t("Logging in…", "লগইন হচ্ছে…") : t("Login", "লগইন")}</button>
        <p className="text-center text-sm text-muted-foreground">{t("New here?", "নতুন?")} <Link to="/register" className="font-semibold text-accent">{t("Register", "রেজিস্টার করো")}</Link></p>
      </form>
    </div>
  );
}
