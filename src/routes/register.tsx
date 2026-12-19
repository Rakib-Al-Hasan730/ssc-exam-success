import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { normalizeBangladeshPhone } from "@/lib/student-auth";
import { btn, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/register")({
  head: () => meta("Student Registration", "Create your free SSC Exam Portal student account."),
  component: Register,
});

function Register() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [pendingPhone, setPendingPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [registerMode, setRegisterMode] = useState<"email" | "phone">("email");
  return (
    <div className="register-page min-h-[82vh] bg-[radial-gradient(ellipse_at_top_left,_rgba(29,78,216,0.10),_transparent_40%),var(--surface-muted)] px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_28px_90px_-38px_rgba(8,27,63,0.4)] md:grid-cols-[0.9fr_1.1fr]">
      <aside className="rk-auth-panel relative hidden overflow-hidden bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-9 text-white md:flex md:flex-col md:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-20 top-20 h-80 w-80 rounded-full border border-white/10"/><div className="pointer-events-none absolute -right-5 top-36 h-52 w-52 rounded-full border border-white/10"/>
        <div className="relative"><div className="mb-12 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold"><GraduationCap className="h-5 w-5"/> RAKIB’S EDUCATION</div>
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10"><Sparkles className="h-7 w-7"/></div>
        <h2 className="rk-on-dark font-display text-3xl font-extrabold leading-tight lg:text-4xl">Build your confidence, one question at a time.</h2>
        <p className="mt-4 max-w-sm text-sm leading-7 text-blue-100">Create your student account and start practicing chapter-wise MCQs and creative questions.</p></div>
        <div className="relative flex items-center gap-3 border-t border-white/15 pt-5 text-xs text-blue-100"><ShieldCheck className="h-5 w-5"/> A focused space for smarter exam preparation</div>
      </aside>
      <div className="p-5 sm:p-9 lg:p-12">
      <div className="mb-7 flex items-center gap-2 text-sm font-extrabold text-foreground md:hidden"><GraduationCap className="h-6 w-6"/> RAKIB’S EDUCATION</div>
      <form aria-busy={busy} className="mx-auto grid max-w-md gap-5" onSubmit={async (e) => {
        e.preventDefault();
        if (awaitingOtp) {
          setBusy(true);
          const { error } = await supabase.auth.verifyOtp({ phone: pendingPhone, token: otp.trim(), type: "sms" });
          setBusy(false);
          if (error) return void toast.error(t("The verification code is invalid or expired", "যাচাইকরণ কোডটি ভুল অথবা মেয়াদ শেষ"));
          nav({ to: "/dashboard" });
          return;
        }
        const f = new FormData(e.currentTarget);
        const fullName = String(f.get("full_name") ?? "").trim();
        const email = String(f.get("email") ?? "").trim().toLowerCase();
        const rawPhone = String(f.get("phone") ?? "").trim();
        const password = String(f.get("password") ?? "");
        const confirm = String(f.get("confirm") ?? "");
        const isEmail = registerMode === "email";
        let phone = "";
        if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return void toast.error(t("Enter a valid email address", "সঠিক ইমেইল ঠিকানা দাও"));
        }
        if (rawPhone) {
          try {
            phone = normalizeBangladeshPhone(rawPhone);
          } catch {
            return void toast.error(t("Enter a valid Bangladeshi mobile number", "সঠিক বাংলাদেশি মোবাইল নম্বর দাও"));
          }
        }
        if (!isEmail && !phone) {
          return void toast.error(t("Enter your phone number", "তোমার ফোন নম্বর দাও"));
        }
        if (!fullName) return void toast.error(t("Enter your name", "তোমার নাম দাও"));
        if (password.length < 6) return void toast.error(t("Password must be at least 6 characters", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"));
        if (password !== confirm) return void toast.error(t("Passwords do not match", "পাসওয়ার্ড মিলছে না"));
        setBusy(true);
        const { data, error } = await supabase.auth.signUp({
          ...(isEmail ? { email } : { phone }),
          password,
          options: { data: { full_name: fullName, mobile: phone || null } },
        });
        setBusy(false);
        if (error) {
          if (/already/i.test(error.message)) return void toast.error(t("This email or phone number already has an account. Please log in.", "এই ইমেইল বা ফোন নম্বরে আগেই অ্যাকাউন্ট আছে। লগইন করো।"));
          return void toast.error(error.message);
        }
        if (data.session) nav({ to: "/dashboard" });
        else if (isEmail) {
          toast.success(t("Check your email to confirm your account, then log in.", "অ্যাকাউন্ট নিশ্চিত করতে ইমেইল দেখো, তারপর লগইন করো।"));
          nav({ to: "/login" });
        } else {
          setPendingPhone(phone);
          setAwaitingOtp(true);
          toast.success(t("A verification code has been sent to your phone.", "তোমার ফোনে যাচাইকরণ কোড পাঠানো হয়েছে।"));
        }
      }}>
        <div className="mb-1"><div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-foreground"><ShieldCheck className="h-3.5 w-3.5"/> Secure student access</div><h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{t("Student Registration", "শিক্ষার্থী রেজিস্ট্রেশন")}</h1></div>

        {awaitingOtp ? (
          <div className="grid gap-4">
            <p className="text-sm text-muted-foreground">{t("Enter the 6-digit SMS code sent to", "ফোনে পাঠানো ৬ সংখ্যার SMS কোডটি লিখো")} <span className="font-semibold text-foreground">{pendingPhone}</span></p>
            <label htmlFor="register-otp" className="text-sm font-semibold">{t("Verification code", "যাচাইকরণ কোড")}</label>
            <input id="register-otp" required value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={input+" h-12 rounded-xl text-center text-xl tracking-[.35em]"} placeholder="••••••" />
            <button type="submit" disabled={busy||otp.length!==6} className={btn+" h-12 w-full justify-center rounded-xl text-sm font-extrabold disabled:opacity-60"}>{busy?t("Verifying…","যাচাই হচ্ছে…"):t("Verify phone number","ফোন নম্বর যাচাই করো")}</button>
            <button type="button" disabled={busy} className="text-sm font-semibold text-accent" onClick={async()=>{setBusy(true);const {error}=await supabase.auth.resend({type:"sms",phone:pendingPhone});setBusy(false);if(error)toast.error(error.message);else toast.success(t("A new code has been sent.","নতুন কোড পাঠানো হয়েছে।"));}}>{t("Resend code","আবার কোড পাঠাও")}</button>
          </div>
        ) : (
        <>
        <div className="grid gap-1.5">
          <label htmlFor="register-name" className="text-sm font-semibold">{t("Enter your name", "তোমার নাম লিখো")}</label>
          <input id="register-name" required name="full_name" className={input+" h-12 rounded-xl"} autoComplete="name" placeholder={t("Your full name", "তোমার পুরো নাম")} />
        </div>

        <div role="group" aria-label={t("Registration method", "রেজিস্ট্রেশনের পদ্ধতি")} className="grid grid-cols-2 gap-2 rounded-xl bg-muted/70 p-1">
          <button type="button" aria-pressed={registerMode === "email"} onClick={() => setRegisterMode("email")} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${registerMode === "email" ? "bg-card text-foreground shadow-sm" : "text-foreground"}`}>{t("Email registration", "ইমেইল দিয়ে")}</button>
          <button type="button" aria-pressed={registerMode === "phone"} onClick={() => setRegisterMode("phone")} className={`rounded-lg px-3 py-2.5 text-sm font-bold transition ${registerMode === "phone" ? "bg-card text-foreground shadow-sm" : "text-foreground"}`}>{t("Phone registration", "ফোন দিয়ে")}</button>
        </div>
        {registerMode === "email" ? (
          <>
            <div className="grid gap-1.5">
              <label htmlFor="register-email" className="text-sm font-semibold">{t("Email address", "ইমেইল ঠিকানা")}</label>
              <input id="register-email" required name="email" className={input+" h-12 rounded-xl"} type="email" autoComplete="email" placeholder="name@example.com" />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="register-phone-optional" className="text-sm font-semibold">{t("Phone number (optional)", "ফোন নম্বর (ঐচ্ছিক)")}</label>
              <input id="register-phone-optional" name="phone" className={input+" h-12 rounded-xl"} type="tel" autoComplete="tel" inputMode="tel" placeholder="01XXXXXXXXX" />
              <p className="text-xs text-muted-foreground">{t("You can leave this blank and log in with your email.", "এটি খালি রাখতে পারো; ইমেইল দিয়ে লগইন করতে পারবে।")}</p>
            </div>
          </>
        ) : (
          <div className="grid gap-1.5">
            <label htmlFor="register-phone" className="text-sm font-semibold">{t("Phone number", "ফোন নম্বর")}</label>
            <input id="register-phone" required name="phone" className={input+" h-12 rounded-xl"} type="tel" autoComplete="tel" inputMode="tel" placeholder="01XXXXXXXXX" />
            <p className="text-xs text-muted-foreground">{t("We will send an SMS verification code. You can log in with this number.", "SMS যাচাইকরণ কোড পাঠানো হবে। এই নম্বর দিয়ে লগইন করতে পারবে।")}</p>
          </div>
        )}

        <div className="grid gap-1.5">
          <label htmlFor="register-password" className="text-sm font-semibold">{t("Create a password", "একটি পাসওয়ার্ড তৈরি করো")}</label>
          <input id="register-password" required name="password" className={input} type="password" minLength={6} autoComplete="new-password" placeholder={t("At least 6 characters", "কমপক্ষে ৬ অক্ষর")} />
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="register-confirm" className="text-sm font-semibold">{t("Confirm your password", "পাসওয়ার্ড আবার লিখো")}</label>
          <input id="register-confirm" required name="confirm" className={input} type="password" minLength={6} autoComplete="new-password" placeholder={t("Re-enter your password", "পাসওয়ার্ড আবার দাও")} />
        </div>

        <button type="submit" disabled={busy} className={btn + " h-12 w-full justify-center rounded-xl text-sm font-extrabold shadow-lg shadow-primary/15 disabled:cursor-not-allowed disabled:opacity-60"}>
          {busy ? t("Creating account…", "অ্যাকাউন্ট তৈরি হচ্ছে…") : t("Create Account", "অ্যাকাউন্ট তৈরি করো")}
        </button>
        </>
        )}
        <p className="text-center text-sm text-muted-foreground">{t("Already registered?", "আগে থেকেই রেজিস্টার্ড?")} <Link to="/login" className="font-semibold text-accent">{t("Login", "লগইন")}</Link></p>
      </form>
      </div>
      </div>
    </div>
  );
}
