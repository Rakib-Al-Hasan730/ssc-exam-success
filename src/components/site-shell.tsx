import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { GraduationCap, Menu, X } from "lucide-react";
import { useLang } from "@/lib/i18n";

export function SiteHeader() {
  const { t, lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const logout = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); setOpen(false); nav({ to: "/login", replace: true }); };
  const links = [
    { to: "/", l: t("Home", "হোম") },
    { to: "/subjects", l: t("Subjects", "বিষয়সমূহ"), search: { s: undefined } },
    { to: "/dashboard", l: t("Dashboard", "ড্যাশবোর্ড") },
    { to: "/admin", l: t("Admin", "অ্যাডমিন") },
  ] as const;
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground"><GraduationCap className="h-5 w-5" /></span>
          <span className="font-display text-lg font-bold text-primary">SSC Exam Success</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((x) => (
            <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} activeOptions={{ exact: true }} activeProps={{ className: "text-accent" }} className="text-sm font-semibold text-foreground hover:text-accent">{x.l}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang(lang === "en" ? "bn" : "en")} className="rounded-md border px-2.5 py-1 text-xs font-semibold text-primary hover:bg-secondary">{lang === "en" ? "বাংলা" : "English"}</button>
          {user ? <button onClick={logout} className="hidden rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex">{t("Logout", "লগআউট")}</button> : <Link to="/login" className="hidden rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex">{t("Login", "লগইন")}</Link>}
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t px-4 py-3 md:hidden">
          {[...links, ...(user ? [] : [{ to: "/login", l: t("Login", "লগইন") } as const])].map((x) => (
            <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} onClick={() => setOpen(false)} className="rounded-md px-2 py-2 text-sm font-semibold hover:bg-secondary">{x.l}</Link>
          ))}
          {user && <button onClick={logout} className="rounded-md px-2 py-2 text-left text-sm font-semibold hover:bg-secondary">{t("Logout", "লগআউট")}</button>}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mt-16 border-t bg-muted">
      <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-muted-foreground">
        © 2026 SSC Exam Success · {t("Prepare smarter for SSC", "এসএসসির জন্য স্মার্ট প্রস্তুতি")}
      </div>
    </footer>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="bg-hero">
      <div className="mx-auto max-w-6xl px-4 py-8 text-primary-foreground">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm opacity-85">{sub}</p>}
      </div>
    </div>
  );
}

export const card = "rounded-xl border bg-card p-5 shadow-card";
export const btn = "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90";
export const btnLight = "inline-flex items-center justify-center gap-2 rounded-md border border-accent bg-secondary px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-accent hover:text-accent-foreground";
export const input = "w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-ring/30";

export const meta = (title: string, description: string) => ({
  meta: [
    { title: `${title} | SSC Exam Success` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | SSC Exam Success` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
