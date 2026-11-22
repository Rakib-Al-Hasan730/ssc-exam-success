import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { btn, card, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/register")({
  head: () => meta("Student Registration", "Create your free SSC Exam Portal student account."),
  component: Register,
});

function Register() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (sent) return (
    <div className="mx-auto max-w-md px-4 py-14"><div className={`${card} p-7 text-center`}>
      <h1 className="font-display text-2xl font-bold text-primary">{t("Check your email", "ইমেইল চেক করো")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("Click the confirmation link we sent, then log in.", "পাঠানো লিংকে ক্লিক করে নিশ্চিত করো, তারপর লগইন করো।")}</p>
      <Link to="/login" className={`${btn} mt-5`}>{t("Go to Login", "লগইনে যাও")}</Link>
    </div></div>
  );
  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <form className={`${card} grid gap-4 p-7 sm:grid-cols-2`} onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const g = (k: string) => String(f.get(k) ?? "");
        if (g("password") !== g("confirm")) return void toast.error(t("Passwords do not match", "পাসওয়ার্ড মিলছে না"));
        setBusy(true);
        const { data, error } = await supabase.auth.signUp({
          email: g("email"), password: g("password"),
          options: { emailRedirectTo: window.location.origin, data: { full_name: g("full_name"), mobile: g("mobile"), school: g("school"), student_group: g("group") } },
        });
        setBusy(false);
        if (error) return void toast.error(error.message);
        if (data.session) nav({ to: "/dashboard" }); else setSent(true);
      }}>
        <h1 className="font-display text-2xl font-bold text-primary sm:col-span-2">{t("Student Registration", "শিক্ষার্থী রেজিস্ট্রেশন")}</h1>
        <input required name="full_name" className={`${input} sm:col-span-2`} placeholder={t("Full name", "পূর্ণ নাম")} />
        <input required name="mobile" className={input} placeholder={t("Mobile number", "মোবাইল নম্বর")} />
        <input required name="email" type="email" className={input} placeholder={t("Email", "ইমেইল")} />
        <input required name="school" className={input} placeholder={t("School name", "স্কুলের নাম")} />
        <select required name="group" className={input} defaultValue="">
          <option value="" disabled>{t("Group", "বিভাগ")}</option>
          <option value="Science">{t("Science", "বিজ্ঞান")}</option><option value="Business Studies">{t("Business Studies", "ব্যবসায় শিক্ষা")}</option><option value="Humanities">{t("Humanities", "মানবিক")}</option>
        </select>
        <input required minLength={6} name="password" className={input} type="password" placeholder={t("Password", "পাসওয়ার্ড")} />
        <input required name="confirm" className={input} type="password" placeholder={t("Confirm password", "পাসওয়ার্ড নিশ্চিত করো")} />
        <button disabled={busy} className={`${btn} sm:col-span-2 disabled:opacity-60`}>{t("Create Account", "অ্যাকাউন্ট তৈরি করো")}</button>
        <p className="text-center text-sm text-muted-foreground sm:col-span-2">{t("Already registered?", "আগে থেকেই রেজিস্টার্ড?")} <Link to="/login" className="font-semibold text-accent">{t("Login", "লগইন")}</Link></p>
      </form>
    </div>
  );
}
