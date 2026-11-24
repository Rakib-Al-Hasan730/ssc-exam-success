import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GraduationCap, ShieldCheck, Sparkles, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { normalizeBangladeshPhone, phoneToAuthEmail } from "@/lib/student-auth";
import { legacyPhoneLogin, sendLegacyPhonePasswordReset } from "@/lib/legacy-login.functions";
import { btn, input, meta } from "@/components/site-shell";

const PASSWORD_RESET_REDIRECT = "https://rakibeducation.vercel.app/login";

export const Route = createFileRoute("/login")({
  head: () => meta("Account Login", "Log in to RAKIB EDUCATION."),
  component: Login,
});

function Login() {
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "forgot" | "update" | "phone-otp">("login");
  const [email, setEmail] = useState("");
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [pendingPhone, setPendingPhone] = useState("");

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryReady(true);
        setMode("update");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const sendReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const identifier = email.trim();
    setBusy(true);
    if (identifier.includes("@")) {
      const address = identifier.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
        setBusy(false);
        toast.error(t("Enter a valid email address", "সঠিক ইমেইল ঠিকানা লিখো"));
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: PASSWORD_RESET_REDIRECT,
      });
      setBusy(false);
      if (error) return void toast.error(error.message);
      toast.success(t("If an account exists, a password reset link has been sent to its email.", "অ্যাকাউন্ট থাকলে তার ইমেইলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।"));
      return;
    }

    let phone = "";
    try { phone = normalizeBangladeshPhone(identifier); }
    catch {
      setBusy(false);
      toast.error(t("Enter your registered email or Bangladeshi mobile number.", "রেজিস্টার করা ইমেইল অথবা বাংলাদেশি মোবাইল নম্বর দাও।"));
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: false },
    });
    if (!error) {
      setPendingPhone(phone);
      setMode("phone-otp");
      setBusy(false);
      toast.success(t("A verification code has been sent to your registered phone.", "রেজিস্টার করা ফোনে যাচাইকরণ কোড পাঠানো হয়েছে।"));
      return;
    }

    // Older accounts used a real email with the phone saved only in the profile.
    const legacy = await sendLegacyPhonePasswordReset({ data: { phone } }).catch(() => ({ sent: false }));
    setBusy(false);
    if (legacy.sent) {
      toast.success(t("A password reset link has been sent to the email linked to this phone.", "এই ফোনের অ্যাকাউন্টে যুক্ত ইমেইলে রিসেট লিংক পাঠানো হয়েছে।"));
    } else {
      toast.error(t("Could not start recovery. Check the number or contact the administrator.", "রিসেট শুরু করা যায়নি। নম্বরটি যাচাই করো অথবা অ্যাডমিনের সঙ্গে যোগাযোগ করো।"));
    }
  };

  const resetWithPhoneOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const token = String(form.get("otp") ?? "").trim();
    const password = String(form.get("new-password") ?? "");
    const confirm = String(form.get("confirm-password") ?? "");
    if (!/^\d{6}$/.test(token)) return void toast.error(t("Enter the 6-digit code.", "৬ সংখ্যার কোডটি দাও।"));
    if (password.length < 6) return void toast.error(t("Password must be at least 6 characters.", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"));
    if (password !== confirm) return void toast.error(t("Passwords do not match.", "দুটি পাসওয়ার্ড মিলছে না।"));
    setBusy(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({ phone: pendingPhone, token, type: "sms" });
    if (verifyError) {
      setBusy(false);
      return void toast.error(t("The code is invalid or expired.", "কোডটি ভুল অথবা মেয়াদ শেষ হয়েছে।"));
    }
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(t("Password updated. You can now log in.", "পাসওয়ার্ড পরিবর্তন হয়েছে। এখন লগইন করো।"));
    await supabase.auth.signOut();
    setMode("login");
    setPendingPhone("");
  };

  const updatePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("new-password") ?? "");
    const confirm = String(form.get("confirm-password") ?? "");
    if (password.length < 6) return void toast.error(t("Password must be at least 6 characters.", "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"));
    if (password !== confirm) return void toast.error(t("Passwords do not match.", "দুটি পাসওয়ার্ড মিলছে না।"));
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return void toast.error(error.message);
    toast.success(t("Password updated. You can now log in.", "পাসওয়ার্ড পরিবর্তন হয়েছে। এখন লগইন করো।"));
    setMode("login");
    setRecoveryReady(false);
    await supabase.auth.signOut();
  };

  return (
    <div className="login-page min-h-[82vh] bg-[radial-gradient(ellipse_at_top_left,_rgba(29,78,216,0.10),_transparent_40%),var(--surface-muted)] px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_28px_90px_-38px_rgba(8,27,63,0.4)] md:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-9 text-white md:flex md:flex-col md:justify-between lg:p-12">
          <div className="pointer-events-none absolute -right-20 top-20 h-80 w-80 rounded-full border border-white/10"/><div className="pointer-events-none absolute -right-5 top-36 h-52 w-52 rounded-full border border-white/10"/>
          <div className="relative"><div className="mb-12 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold"><GraduationCap className="h-5 w-5"/> RAKIB EDUCATION</div>
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-white/10"><Sparkles className="h-7 w-7"/></div>
          <h2 className="font-display text-3xl font-extrabold leading-tight lg:text-4xl">Your next great result starts here.</h2>
          <p className="mt-4 max-w-sm text-sm leading-7 text-blue-100">Continue your preparation, review your progress and stay focused on your SSC goals.</p></div>
          <div className="relative flex items-center gap-3 border-t border-white/15 pt-5 text-xs text-blue-100"><ShieldCheck className="h-5 w-5"/> Your learning progress, all in one place</div>
        </aside>
        <div className="p-5 sm:p-9 lg:p-12">
          <div className="mb-7 flex items-center gap-2 text-sm font-extrabold text-primary md:hidden"><GraduationCap className="h-6 w-6"/> RAKIB EDUCATION</div>
          <div className="mx-auto grid max-w-md gap-5">
            {mode === "forgot" ? (
              <form className="grid gap-5" onSubmit={sendReset}>
                <div><button type="button" onClick={() => setMode("login")} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4"/> {t("Back to login", "লগইনে ফিরে যাও")}</button><h1 className="font-display text-2xl font-extrabold">{t("Reset your password", "পাসওয়ার্ড রিসেট করো")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("Enter your account email. We will send you a password reset link.", "তোমার অ্যাকাউন্টের ইমেইল দাও। সেখানে পাসওয়ার্ড রিসেট লিংক পাঠানো হবে।")}</p></div>
                <div className="grid gap-1.5"><label htmlFor="reset-email" className="text-sm font-semibold">{t("Email or mobile number", "ইমেইল অথবা মোবাইল নম্বর")}</label><input id="reset-email" required type="text" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className={input+" h-12 rounded-xl"} placeholder="you@example.com or 01XXXXXXXXX"/></div>
                <button type="submit" disabled={busy} className={btn+" h-12 w-full justify-center rounded-xl text-sm font-extrabold disabled:opacity-60"}>{busy ? t("Sending…", "পাঠানো হচ্ছে…") : t("Send reset link", "রিসেট লিংক পাঠাও")}</button>
              </form>
            ) : mode === "phone-otp" ? (
              <form className="grid gap-5" onSubmit={resetWithPhoneOtp}>
                <div><button type="button" onClick={() => setMode("forgot")} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4"/> {t("Back", "ফিরে যাও")}</button><h1 className="font-display text-2xl font-extrabold">{t("Reset with phone code", "ফোনের কোড দিয়ে পাসওয়ার্ড রিসেট")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("Enter the 6-digit SMS code sent to", "ফোনে পাঠানো ৬ সংখ্যার SMS কোডটি দাও")} {pendingPhone}</p></div>
                <div className="grid gap-1.5"><label htmlFor="reset-otp" className="text-sm font-semibold">{t("Verification code", "যাচাইকরণ কোড")}</label><input id="reset-otp" name="otp" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" className={input+" h-12 rounded-xl text-center text-xl tracking-[.35em]"} placeholder="••••••"/></div>
                <div className="grid gap-1.5"><label htmlFor="phone-new-password" className="text-sm font-semibold">{t("New password", "নতুন পাসওয়ার্ড")}</label><input id="phone-new-password" name="new-password" required minLength={6} type="password" autoComplete="new-password" className={input+" h-12 rounded-xl"}/></div>
                <div className="grid gap-1.5"><label htmlFor="phone-confirm-password" className="text-sm font-semibold">{t("Confirm password", "পাসওয়ার্ড আবার লিখো")}</label><input id="phone-confirm-password" name="confirm-password" required minLength={6} type="password" autoComplete="new-password" className={input+" h-12 rounded-xl"}/></div>
                <button type="submit" disabled={busy} className={btn+" h-12 w-full justify-center rounded-xl text-sm font-extrabold disabled:opacity-60"}>{busy ? t("Updating…", "আপডেট হচ্ছে…") : t("Verify & update password", "যাচাই করে পাসওয়ার্ড পরিবর্তন করো")}</button>
              </form>
            ) : mode === "update" ? (
              <form className="grid gap-5" onSubmit={updatePassword}>
                <div><h1 className="font-display text-2xl font-extrabold">{t("Set a new password", "নতুন পাসওয়ার্ড দাও")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("Choose a new password for your account.", "তোমার অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড সেট করো।")}</p></div>
                {!recoveryReady && <p className="text-sm text-amber-600">{t("Verify the email code first.", "আগে ইমেইলের কোড যাচাই করো।")}</p>}
                <div className="grid gap-1.5"><label className="text-sm font-semibold" htmlFor="new-password">{t("New password", "নতুন পাসওয়ার্ড")}</label><input id="new-password" required minLength={6} name="new-password" type="password" autoComplete="new-password" className={input+" h-12 rounded-xl"}/></div>
                <div className="grid gap-1.5"><label className="text-sm font-semibold" htmlFor="confirm-password">{t("Confirm password", "পাসওয়ার্ড আবার লিখো")}</label><input id="confirm-password" required minLength={6} name="confirm-password" type="password" autoComplete="new-password" className={input+" h-12 rounded-xl"}/></div>
                <button type="submit" disabled={busy || !recoveryReady} className={btn+" h-12 w-full justify-center rounded-xl text-sm font-extrabold disabled:opacity-60"}>{busy ? t("Updating…", "আপডেট হচ্ছে…") : t("Update password", "পাসওয়ার্ড পরিবর্তন করো")}</button>
              </form>
            ) : (
              <>
                <form className="grid gap-5" onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const identifier = String(f.get("phone") ?? "").trim();
                  const password = String(f.get("password") ?? "");
                  const isEmail = identifier.includes("@");
                  let phone = "";
                  if (isEmail) {
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) return void toast.error(t("Enter a valid email address", "সঠিক ইমেইল ঠিকানা লিখো"));
                  } else {
                    try { phone = normalizeBangladeshPhone(identifier); }
                    catch { return void toast.error(t("Enter a valid email address or Bangladeshi mobile number", "সঠিক ইমেইল অথবা বাংলাদেশি মোবাইল নম্বর লিখো")); }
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
                  const { data: { user } } = await supabase.auth.getUser();
                  const { data: roles } = user ? await supabase.from("user_roles").select("role").eq("user_id", user.id) : { data: [] };
                  nav({ to: user?.email?.toLowerCase() === "rakin55tt@gmail.com" && roles?.some((r) => r.role === "admin") ? "/admin" : "/dashboard" });
                }}>
                  <div className="mb-1"><div className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-primary/70"><ShieldCheck className="h-3.5 w-3.5"/> Secure student access</div><h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{t("Student Login", "শিক্ষার্থী লগইন")}</h1></div>
                  <div className="grid gap-1.5"><label htmlFor="login-phone" className="text-sm font-semibold">{t("Enter your email or phone number", "ইমেইল অথবা ফোন নম্বর লিখো")}</label><input id="login-phone" required name="phone" className={input+" h-12 rounded-xl"} type="text" inputMode="email" autoComplete="username" placeholder="you@example.com or 01XXXXXXXXX"/></div>
                  <div className="grid gap-1.5"><label htmlFor="login-password" className="text-sm font-semibold">{t("Enter your password", "তোমার পাসওয়ার্ড লিখো")}</label><input id="login-password" required name="password" className={input} type="password" minLength={6} autoComplete="current-password" placeholder={t("Password", "পাসওয়ার্ড")}/></div>
                  <div className="text-right"><button type="button" onClick={() => { setEmail(""); setMode("forgot"); }} className="text-sm font-semibold text-accent hover:underline">{t("Forgot password?", "পাসওয়ার্ড ভুলে গেছো?")}</button></div>
                  <button type="submit" disabled={busy} className={btn+" h-12 w-full justify-center rounded-xl text-sm font-extrabold shadow-lg shadow-primary/15 disabled:cursor-not-allowed disabled:opacity-60"}>{busy ? t("Logging in…", "লগইন হচ্ছে…") : t("Login", "লগইন")}</button>
                </form>
                <p className="text-center text-sm text-muted-foreground">{t("New here?", "নতুন?")} <Link to="/register" className="font-semibold text-accent">{t("Register", "রেজিস্টার করো")}</Link></p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
