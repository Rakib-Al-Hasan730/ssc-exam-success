import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { studentAuthPassword, studentLoginEmail } from "@/lib/student-auth";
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
    <div className="mx-auto max-w-lg px-4 py-14">
      <form className={`${card} grid gap-4 p-7 sm:grid-cols-2`} onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const g = (k: string) => String(f.get(k) ?? "").trim();
        const studentId = g("student_id");
        const pin = g("password");
        if (!/^[A-Za-z0-9_-]{3,20}$/.test(studentId)) return void toast.error(t("Student ID must be 3–20 letters, numbers, - or _", "স্টুডেন্ট আইডি ৩–২০ অক্ষরের হতে হবে; ইংরেজি অক্ষর, সংখ্যা, - বা _ ব্যবহার করো"));
        if (!/^\d{5,10}$/.test(pin)) return void toast.error(t("PIN must be 5–10 digits", "পিন ৫–১০ সংখ্যার হতে হবে"));
        if (pin !== g("confirm")) return void toast.error(t("PINs do not match", "পিন মিলছে না"));
        setBusy(true);
        const { data, error } = await supabase.auth.signUp({
          email: studentLoginEmail(studentId),
          password: studentAuthPassword(pin),
          options: { data: { student_id: studentId.toUpperCase(), full_name: g("full_name"), mobile: g("mobile"), school: g("school"), student_group: g("group") } },
        });
        setBusy(false);
        if (error) return void toast.error(error.message.includes("duplicate") ? t("This Student ID is already registered", "এই স্টুডেন্ট আইডি আগে থেকেই রেজিস্টার করা আছে") : error.message);
        if (data.session) nav({ to: "/dashboard" });
        else toast.error(t("Email confirmation is still enabled in Supabase. Please ask the portal admin to disable it.", "Supabase-এ Email Confirmation এখনো চালু আছে। অ্যাডমিনকে এটি বন্ধ করতে বলো।"));
      }}>
        <h1 className="font-display text-2xl font-bold text-primary sm:col-span-2">{t("Student Registration", "শিক্ষার্থী রেজিস্ট্রেশন")}</h1>
        <input required name="full_name" className={`${input} sm:col-span-2`} placeholder={t("Full name", "পূর্ণ নাম")} />
        <input required name="student_id" className={input} placeholder={t("Student ID / Roll", "স্টুডেন্ট আইডি / রোল")} />
        <input required name="mobile" className={input} placeholder={t("Mobile number", "মোবাইল নম্বর")} />
        <input required name="school" className={input} placeholder={t("School name", "স্কুলের নাম")} />
        <select required name="group" className={input} defaultValue="">
          <option value="" disabled>{t("Group", "বিভাগ")}</option>
          <option value="Science">{t("Science", "বিজ্ঞান")}</option><option value="Business Studies">{t("Business Studies", "ব্যবসায় শিক্ষা")}</option><option value="Humanities">{t("Humanities", "মানবিক")}</option>
        </select>
        <input required name="password" className={input} type="password" inputMode="numeric" minLength={5} maxLength={10} pattern="[0-9]{5,10}" placeholder={t("5–10 digit PIN", "৫–১০ সংখ্যার পিন")} />
        <input required name="confirm" className={input} type="password" inputMode="numeric" minLength={5} maxLength={10} pattern="[0-9]{5,10}" placeholder={t("Confirm PIN", "পিন নিশ্চিত করো")} />
        <button disabled={busy} className={`${btn} sm:col-span-2 disabled:opacity-60`}>{busy ? t("Creating account…", "অ্যাকাউন্ট তৈরি হচ্ছে…") : t("Create Account", "অ্যাকাউন্ট তৈরি করো")}</button>
        <p className="text-center text-sm text-muted-foreground sm:col-span-2">{t("Already registered?", "আগে থেকেই রেজিস্টার্ড?")} <Link to="/login" className="font-semibold text-accent">{t("Login", "লগইন")}</Link></p>
      </form>
      <p className="mt-3 text-center text-xs text-muted-foreground">{t("Keep your Student ID and PIN safe. A 5–10 digit PIN is convenient but less secure than a longer password.", "স্টুডেন্ট আইডি ও পিন নিরাপদে রাখবে। ৫–১০ সংখ্যার পিন সহজ, তবে দীর্ঘ পাসওয়ার্ডের চেয়ে কম নিরাপদ।")}</p>
    </div>
  );
}
