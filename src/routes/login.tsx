import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { studentAuthPassword, studentLoginEmail } from "@/lib/student-auth";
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
      <form className={`${card} space-y-4 p-7`} onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const identity = String(f.get("identity") ?? "").trim();
        const isEmailLogin = identity.includes("@");
        const email = isEmailLogin ? identity : studentLoginEmail(identity);
        setBusy(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password: isEmailLogin ? String(f.get("password")) : studentAuthPassword(String(f.get("password"))) });
        setBusy(false);
        if (error) return void toast.error(error.message);
        nav({ to: "/dashboard" });
      }}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Student Login", "শিক্ষার্থী লগইন")}</h1>
        <input required name="identity" className={input} placeholder={t("Student ID / Roll", "স্টুডেন্ট আইডি / রোল")} />
        <input required name="password" className={input} type="password" inputMode="numeric" minLength={5} maxLength={10} pattern="[0-9]{5,10}" placeholder={t("5–10 digit PIN", "৫–১০ সংখ্যার পিন")} />
        <button disabled={busy} className={`${btn} w-full disabled:opacity-60`}>{busy ? t("Logging in…", "লগইন হচ্ছে…") : t("Login", "লগইন")}</button>
        <p className="text-center text-sm text-muted-foreground">{t("New here?", "নতুন?")} <Link to="/register" className="font-semibold text-accent">{t("Register", "রেজিস্টার করো")}</Link></p>
      </form>
    </div>
  );
}
