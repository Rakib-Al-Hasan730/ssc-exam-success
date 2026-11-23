import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { normalizeBangladeshPhone, phoneToAuthEmail } from "@/lib/student-auth";
import { legacyPhoneLogin } from "@/lib/legacy-login.functions";
import { btn, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/login")({
  head: () => meta("Student Login", "Log in to your SSC Exam Portal student account."),
  component: Login,
});

function Login() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  return (
    <div className="login-page min-h-[82vh] bg-[radial-gradient(ellipse_at_top_left,_rgba(29,78,216,0.10),_transparent_40%),var(--surface-muted)] px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_28px_90px_-38px_rgba(8,27,63,0.4)] md:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-9 text-white md:flex md:flex-col md:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-20 top-20 h-80 w-80 rounded-full border border-white/10"/><div className="pointer-events-none absolute -right-5 top-36 h-52 w-52 rounded-full border border-white/10"/>
        <div className="relative"><div className="mb-12 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold"><GraduationCap className="h-5 w-5"/> SSC Exam Success</div>
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10"><Sparkles className="h-7 w-7"/></div>
        <h2 className="font-display text-3xl font-extrabold leading-tight lg:text-4xl">Your next great result starts here.</h2>
        <p className="mt-4 max-w-sm text-sm leading-7 text-blue-100">Continue your preparation, review your progress and stay focused on your SSC goals.</p></div>
        <div className="relative flex items-center gap-3 border-t border-white/15 pt-5 text-xs text-blue-100"><ShieldCheck className="h-5 w-5"/> Your learning progress, all in one place</div>
      </aside>
      <div className="p-5 sm:p-9 lg:p-12">
      <div className="mb-7 flex items-center gap-2 text-sm font-extrabold text-primary md:hidden"><GraduationCap className="h-6 w-6"/> SSC Exam Success</div>
      <form className="mx-auto grid max-w-md gap-5" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const identifier = String(f.get("phone") ?? "").trim();
        const password = String(f.get("password") ?? "");
        const isEmail = identifier.includes("@");
        let phone = "";
        if (isEmail) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
            return void toast.error(t("Enter a valid email address", "সঠিক ইমেইল ঠিকানা লিখো"));
          }
        } else {
          try {
            phone = normalizeBangladeshPhone(identifier);
          } catch {
            return void toast.error(t("Enter a valid email address or Bangladeshi mobile number", "সঠিক ইমেইল অথবা বাংলাদেশি মোবাইল নম্বর লিখো"));
          }
        }
        setBusy(true);
        let { error } = isEmail
          ? await supabase.auth.signInWithPassword({ email: identifier.toLowerCase(), password })
          : await supabase.auth.signInWithPassword({ phone, password });
        if (error && !isEmail) {
          const fallback = await supabase.auth.signInWithPassword({ email: phoneToAuthEmail(phone), password });
          error = fallback.error;
        }
        if (error && !isEmail) {
          const legacy = await legacyPhoneLogin({ data: { phone, password } }).catch(() => null);
          if (legacy) ({ error } = await supabase.auth.setSession(legacy));
        }
        setBusy(false);
        if (error) return void toast.error(t("Phone number or password is incorrect", "ফোন নম্বর অথবা পাসওয়ার্ড ভুল"));
        nav({ to: "/dashboard" });
      }}>
        <div className="mb-1"><div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-primary/70"><ShieldCheck className="h-3.5 w-3.5"/> Secure student access</div><h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{t("Student Login", "শিক্ষার্থী লগইন")}</h1></div>
        <div className="grid gap-1.5">
          <label htmlFor="login-phone" className="text-sm font-semibold">{t("Enter your email or phone number", "ইমেইল অথবা ফোন নম্বর লিখো")}</label>
          <input id="login-phone" required name="phone" className={input+" h-12 rounded-xl"} type="text" inputMode="email" autoComplete="username" placeholder="you@example.com or 01XXXXXXXXX" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="login-password" className="text-sm font-semibold">{t("Enter your password", "তোমার পাসওয়ার্ড লিখো")}</label>
          <input id="login-password" required name="password" className={input} type="password" minLength={6} autoComplete="current-password" placeholder={t("Password", "পাসওয়ার্ড")} />
        </div>
        <button type="submit" disabled={busy} className={btn + " h-12 w-full justify-center rounded-xl text-sm font-extrabold shadow-lg shadow-primary/15 disabled:cursor-not-allowed disabled:opacity-60"}>
          {busy ? t("Logging in…", "লগইন হচ্ছে…") : t("Login", "লগইন")}
        </button>
        <p className="text-center text-sm text-muted-foreground">{t("New here?", "নতুন?")} <Link to="/register" className="font-semibold text-accent">{t("Register", "রেজিস্টার করো")}</Link></p>
      </form>
      </div>
      </div>
    </div>
  );
}
