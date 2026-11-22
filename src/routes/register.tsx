import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { normalizeBangladeshPhone, phoneToAuthEmail } from "@/lib/student-auth";
import { btn, card, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/register")({
  head: () => meta("Student Registration", "Create your free SSC Exam Portal student account."),
  component: Register,
});

function Register() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <form className={card + " grid gap-4 p-7"} onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const fullName = String(f.get("full_name") ?? "").trim();
        const rawPhone = String(f.get("mobile") ?? "").trim();
        const password = String(f.get("password") ?? "");
        const confirm = String(f.get("confirm") ?? "");
        let phone: string;
        try {
          phone = normalizeBangladeshPhone(rawPhone);
        } catch {
          return void toast.error(t("Enter a valid Bangladeshi mobile number", "সঠিক বাংলাদেশি মোবাইল নম্বর দাও"));
        }
        if (!fullName) return void toast.error(t("Enter your name", "তোমার নাম দাও"));
        if (password.length < 6) return void toast.error(t("Password must be at least 6 characters", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"));
        if (password !== confirm) return void toast.error(t("Passwords do not match", "পাসওয়ার্ড মিলছে না"));
        setBusy(true);
        const { data, error } = await supabase.auth.signUp({
          email: phoneToAuthEmail(phone),
          password,
          options: { data: { full_name: fullName, mobile: phone } },
        });
        setBusy(false);
        if (error) return void toast.error(error.message);
        if (data.session) nav({ to: "/dashboard" });
        else toast.error(t("Turn off Confirm email in Supabase Auth settings, then register again.", "Supabase Auth settings থেকে Confirm email বন্ধ করে আবার রেজিস্টার করো।"));
      }}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Student Registration", "শিক্ষার্থী রেজিস্ট্রেশন")}</h1>

        <div className="grid gap-1.5">
          <label htmlFor="register-name" className="text-sm font-semibold">{t("Enter your name", "তোমার নাম লিখো")}</label>
          <input id="register-name" required name="full_name" className={input} autoComplete="name" placeholder={t("Your full name", "তোমার পুরো নাম")} />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="register-phone" className="text-sm font-semibold">{t("Enter your phone number", "তোমার ফোন নম্বর লিখো")}</label>
          <input id="register-phone" required name="mobile" className={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="register-password" className="text-sm font-semibold">{t("Create a password", "একটি পাসওয়ার্ড তৈরি করো")}</label>
          <input id="register-password" required name="password" className={input} type="password" minLength={6} autoComplete="new-password" placeholder={t("At least 6 characters", "কমপক্ষে ৬ অক্ষর")} />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="register-confirm" className="text-sm font-semibold">{t("Confirm your password", "পাসওয়ার্ড আবার লিখো")}</label>
          <input id="register-confirm" required name="confirm" className={input} type="password" minLength={6} autoComplete="new-password" placeholder={t("Re-enter your password", "পাসওয়ার্ড আবার দাও")} />
        </div>

        <button type="submit" disabled={busy} className={btn + " w-full disabled:cursor-not-allowed disabled:opacity-60"}>
          {busy ? t("Creating account…", "অ্যাকাউন্ট তৈরি হচ্ছে…") : t("Create Account", "অ্যাকাউন্ট তৈরি করো")}
        </button>
        <p className="text-center text-sm text-muted-foreground">{t("Already registered?", "আগে থেকেই রেজিস্টার্ড?")} <Link to="/login" className="font-semibold text-accent">{t("Login", "লগইন")}</Link></p>
      </form>
    </div>
  );
}
