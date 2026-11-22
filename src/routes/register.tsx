import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { btn, card, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/register")({
  head: () => meta("Student Registration", "Create your free SSC Exam Portal student account."),
  component: Register,
});

function Register() {
  const { t } = useLang();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <form className={`${card} grid gap-4 p-7 sm:grid-cols-2`} onSubmit={(e) => { e.preventDefault(); nav({ to: "/dashboard" }); }}>
        <h1 className="font-display text-2xl font-bold text-primary sm:col-span-2">{t("Student Registration", "শিক্ষার্থী রেজিস্ট্রেশন")}</h1>
        <input required className={`${input} sm:col-span-2`} placeholder={t("Full name", "পূর্ণ নাম")} />
        <input required className={input} placeholder={t("Mobile number", "মোবাইল নম্বর")} />
        <input required className={input} placeholder={t("Email", "ইমেইল")} />
        <input required className={input} placeholder={t("School name", "স্কুলের নাম")} />
        <select required className={input} defaultValue="">
          <option value="" disabled>{t("Group", "বিভাগ")}</option>
          <option>{t("Science", "বিজ্ঞান")}</option><option>{t("Business Studies", "ব্যবসায় শিক্ষা")}</option><option>{t("Humanities", "মানবিক")}</option>
        </select>
        <input required className={input} type="password" placeholder={t("Password", "পাসওয়ার্ড")} />
        <input required className={input} type="password" placeholder={t("Confirm password", "পাসওয়ার্ড নিশ্চিত করো")} />
        <button className={`${btn} sm:col-span-2`}>{t("Create Account", "অ্যাকাউন্ট তৈরি করো")}</button>
        <p className="text-center text-sm text-muted-foreground sm:col-span-2">{t("Already registered?", "আগে থেকেই রেজিস্টার্ড?")} <Link to="/login" className="font-semibold text-accent">{t("Login", "লগইন")}</Link></p>
      </form>
    </div>
  );
}
