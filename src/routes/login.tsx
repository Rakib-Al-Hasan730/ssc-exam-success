import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { btn, card, input, meta } from "@/components/site-shell";

export const Route = createFileRoute("/login")({
  head: () => meta("Student Login", "Log in to your SSC Exam Portal student account."),
  component: Login,
});

function Login() {
  const { t } = useLang();
  const nav = useNavigate();
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <form className={`${card} space-y-4 p-7`} onSubmit={(e) => { e.preventDefault(); nav({ to: "/dashboard" }); }}>
        <h1 className="font-display text-2xl font-bold text-primary">{t("Student Login", "শিক্ষার্থী লগইন")}</h1>
        <input required className={input} placeholder={t("Mobile number or email", "মোবাইল নম্বর বা ইমেইল")} />
        <input required className={input} type="password" placeholder={t("Password", "পাসওয়ার্ড")} />
        <button className={`${btn} w-full`}>{t("Login", "লগইন")}</button>
        <p className="text-center text-sm text-muted-foreground">{t("New here?", "নতুন?")} <Link to="/register" className="font-semibold text-accent">{t("Register", "রেজিস্টার করো")}</Link></p>
      </form>
    </div>
  );
}
