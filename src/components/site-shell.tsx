import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { BookOpen, GraduationCap, LayoutDashboard, LogIn, LogOut, Menu, ShieldCheck, X } from "lucide-react";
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
    { to: "/subjects", l: t("Subjects", "বিষয়সমূহ"), search: { s: undefined } },
    ...(user ? [{ to: "/dashboard", l: t("Dashboard", "ড্যাশবোর্ড") }] : []),
    ...(user ? [{ to: "/admin", l: t("Admin", "অ্যাডমিন") }] : []),
  ] as const;
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/90 shadow-sm shadow-slate-950/[0.025] backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between px-4">
        <Link to="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-hero text-primary-foreground shadow-md shadow-primary/15 transition group-hover:-rotate-3"><GraduationCap className="h-5 w-5" /></span>
          <span className="min-w-0"><span className="block truncate font-display text-[15px] font-extrabold tracking-tight text-primary sm:text-lg">SSC Exam Success</span><span className="hidden text-[10px] font-semibold uppercase tracking-[.16em] text-muted-foreground sm:block">Learn · Practice · Succeed</span></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((x) => <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} activeOptions={{ exact: x.to === "/" }} activeProps={{ className: "bg-secondary text-primary" }} className="rounded-xl px-3.5 py-2 text-[13px] font-semibold text-muted-foreground transition hover:bg-muted hover:text-primary">{x.l}</Link>)}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button onClick={() => setLang(lang === "en" ? "bn" : "en")} className="rounded-xl border bg-card px-3 py-2 text-xs font-bold text-primary transition hover:border-primary/30 hover:bg-secondary">{lang === "en" ? "বাংলা" : "English"}</button>
          {user ? <button onClick={logout} className="hidden items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground transition hover:bg-primary/90 sm:inline-flex"><LogOut className="h-3.5 w-3.5"/>{t("Logout", "লগআউট")}</button> : <Link to="/login" className="hidden items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-foreground transition hover:bg-primary/90 sm:inline-flex"><LogIn className="h-3.5 w-3.5"/>{t("Login", "লগইন")}</Link>}
          <button className="grid h-10 w-10 place-items-center rounded-xl border bg-card text-primary transition hover:bg-secondary md:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}</button>
        </div>
      </div>
      {open && <nav className="border-t bg-background px-4 py-3 shadow-lg md:hidden"><div className="mx-auto grid max-w-6xl gap-1">{links.map((x) => <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-foreground transition hover:bg-secondary"><span className="grid h-8 w-8 place-items-center rounded-lg bg-muted text-primary">{x.to === "/" ? <GraduationCap className="h-4 w-4"/> : x.to === "/subjects" ? <BookOpen className="h-4 w-4"/> : x.to === "/admin" ? <ShieldCheck className="h-4 w-4"/> : <LayoutDashboard className="h-4 w-4"/>}</span>{x.l}</Link>)}{user ? <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-destructive hover:bg-destructive/5"><LogOut className="ml-2 h-4 w-4"/>{t("Logout", "লগআউট")}</button> : <Link to="/login" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-primary hover:bg-secondary"><LogIn className="ml-2 h-4 w-4"/>{t("Student Login", "শিক্ষার্থী লগইন")}</Link>}</div></nav>}
    </header>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mt-10 border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-7 text-center sm:flex-row sm:text-left">
        <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-xl bg-secondary text-primary"><GraduationCap className="h-4 w-4"/></span><div><div className="font-display text-sm font-extrabold text-primary">SSC Exam Success</div><div className="text-[11px] text-muted-foreground">{t("Learn with purpose. Succeed with confidence.", "মনোযোগ দিয়ে শেখো, আত্মবিশ্বাসের সঙ্গে সফল হও।")}</div></div></div>
        <div className="text-xs text-muted-foreground">© 2026 SSC Exam Success · {t("Made for SSC learners", "এসএসসি শিক্ষার্থীদের জন্য")}</div>
      </div>
    </footer>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return <div className="relative isolate overflow-hidden bg-hero text-primary-foreground"><div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10"/><div className="mx-auto max-w-6xl px-4 py-8 sm:py-10"><h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>{sub && <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">{sub}</p>}</div></div>;
}

export const card = "rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-shadow";
export const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50";
export const btnLight = "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-primary transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-secondary";
export const input = "w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-4 focus:ring-ring/10";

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
