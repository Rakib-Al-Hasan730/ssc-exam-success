import { accountLabel } from "@/lib/student-auth";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, BarChart3, CalendarDays, ChevronDown, ChevronRight, ClipboardList, HelpCircle, Home, Library, LogIn, LogOut, Menu, Radio, ShieldCheck, Trophy, UserRound, X } from "lucide-react";
import { useLang } from "@/lib/i18n";

/**
 * Site chrome (header, drawer, footer).
 * Styled only by the isolated `rk-*` classes in src/rk-design.css so legacy
 * stylesheet rules (header nav {...!important} etc.) can no longer affect it.
 * Responsive navigation:
 *   - >= 1200px: sticky horizontal links + language switch + account/login
 *   - < 1200px: compact header + menu drawer + fixed five-item bottom navigation
 *   - active exam workspaces hide the bottom navigation to protect screen space
 */
export function SiteHeader() {
  const { t, lang, setLang } = useLang();
  const { user, isAdmin } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const nav = useNavigate();
  const qc = useQueryClient();
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setDrawerOpen(false); setAccountOpen(false); }, [pathname]);

  useEffect(() => {
    if (!accountOpen) return;
    const onDown = (event: MouseEvent) => { if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setAccountOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [accountOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const opener = burgerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(drawerRef.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled])") ?? []);
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setDrawerOpen(false); return; }
      if (event.key !== "Tab") return;
      const items = focusable();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previousOverflow; opener?.focus(); };
  }, [drawerOpen]);

  const logout = async () => {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut();
    setAccountOpen(false); setDrawerOpen(false);
    nav({ to: "/login", replace: true });
  };

  const isModelTest = pathname === "/model-test-2027" || pathname.startsWith("/model-test-event/") || pathname.startsWith("/model-test-exam/");
  const links = [
    { to: "/", l: t("Home", "হোম"), icon: Home, active: pathname === "/" },
    { to: "/subjects", search: { s: undefined }, l: t("Subjects", "বিষয়সমূহ"), icon: Library, active: pathname.startsWith("/subjects") },
    { to: "/exams", l: t("Practice", "অনুশীলন"), icon: ClipboardList, active: pathname === "/exams" || pathname.startsWith("/exam/") },
    { to: "/live-exams", l: t("Live Exam", "লাইভ পরীক্ষা"), icon: Radio, active: pathname === "/live-exams" || pathname.startsWith("/live-exam/") },
    { to: "/model-test-2027", l: t("Model Test", "মডেল টেস্ট"), icon: CalendarDays, active: isModelTest },
    { to: "/dashboard", l: t("Results", "ফলাফল"), icon: BarChart3, active: pathname === "/dashboard" || pathname === "/result" || pathname.startsWith("/results") },
    { to: "/leaderboard", l: t("Leaderboard", "লিডারবোর্ড"), icon: Trophy, active: pathname === "/leaderboard" },
  ] as const;

  const initial = user?.email?.trim()?.charAt(0)?.toUpperCase() || "S";
  const displayName = user ? (accountLabel(user.email).split("@")[0] || t("My account", "আমার অ্যাকাউন্ট")) : "";

  const langSwitch = (
    <div className="rk-lang" role="group" aria-label={t("Language", "ভাষা")}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
      <button type="button" aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>বাংলা</button>
    </div>
  );

  return (<>
    <div className="rk-header" role="banner">
      <div className="rk-wrap rk-header-inner">
        <Link to="/" className="rk-logo" aria-label="RAKIB’S EDUCATION"><img src="/rakibs-education-logo.svg" alt="RAKIB’S EDUCATION" /></Link>

        <nav className="rk-nav" aria-label={t("Main navigation", "প্রধান নেভিগেশন")}>
          {links.map((x) => <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} aria-current={x.active ? "page" : undefined}>{x.l}</Link>)}
        </nav>

        <div className="rk-actions rk-actions-desktop">
          {langSwitch}
          {user ? <div className="rk-account" ref={accountRef}>
            <button type="button" className="rk-account-trigger" aria-expanded={accountOpen} aria-haspopup="menu" aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")} onClick={() => setAccountOpen((v) => !v)}>
              <span className="rk-avatar">{initial}</span><span className="rk-account-name">{displayName}</span><ChevronDown />
            </button>
            {accountOpen && <div className="rk-menu" role="menu">
              <div className="rk-menu-head"><small>{t("Signed in as", "লগইন করেছেন")}</small><strong>{accountLabel(user.email)}</strong></div>
              <Link to="/dashboard" className="rk-menu-item" role="menuitem"><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>
              {isAdmin && <>
                <Link to="/admin" className="rk-menu-item" role="menuitem"><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link>
                <Link to="/admin-live-exams" hash="answer-review" className="rk-menu-item" role="menuitem"><ClipboardList />{t("Answer Sheet Evaluation", "খাতা মূল্যায়ন")}</Link>
              </>}
              <button type="button" className="rk-menu-item is-danger" role="menuitem" onClick={logout}><LogOut />{t("Logout", "লগআউট")}</button>
            </div>}
          </div> : <>
            <Link to="/login" className="rk-btn rk-btn-outline rk-btn-sm">{t("Login", "লগইন")}</Link>
            <Link to="/register" className="rk-btn rk-btn-primary rk-btn-sm">{t("Sign up free", "ফ্রি অ্যাকাউন্ট")}</Link>
          </>}
        </div>

        <div className="rk-actions rk-actions-mobile">
          {langSwitch}
          <button ref={burgerRef} type="button" className="rk-burger" aria-label={t("Open menu", "মেনু খুলুন")} aria-expanded={drawerOpen} aria-controls="rk-drawer" onClick={() => setDrawerOpen(true)}><Menu /></button>
        </div>
      </div>
    </div>


    {!pathname.startsWith("/exam/") && !pathname.startsWith("/live-exam/") && !pathname.startsWith("/model-test-exam/") && !pathname.startsWith("/model-test-event/") && <nav className="rk-mobile-bottom" aria-label={t("Quick navigation", "দ্রুত নেভিগেশন")}>
      <Link to="/" aria-current={pathname === "/" ? "page" : undefined}><Home /><span>{t("Home", "হোম")}</span></Link>
      <Link to="/subjects" search={{ s: undefined }} aria-current={pathname.startsWith("/subjects") ? "page" : undefined}><Library /><span>{t("Subjects", "বিষয়")}</span></Link>
      <Link to="/exams" aria-current={pathname === "/exams" ? "page" : undefined}><ClipboardList /><span>{t("Practice", "অনুশীলন")}</span></Link>
      <Link to="/dashboard" aria-current={pathname === "/dashboard" || pathname === "/result" || pathname.startsWith("/results") ? "page" : undefined}><BarChart3 /><span>{t("Results", "ফলাফল")}</span></Link>
      <button type="button" onClick={() => setDrawerOpen(true)} aria-label={t("More navigation", "আরও নেভিগেশন")}><Menu /><span>{t("More", "আরও")}</span></button>
    </nav>}

    {drawerOpen && <>
      <button type="button" className="rk-backdrop" aria-label={t("Close menu", "মেনু বন্ধ করুন")} onClick={() => setDrawerOpen(false)} />
      <aside id="rk-drawer" ref={drawerRef} className="rk-drawer" role="dialog" aria-modal="true" aria-label={t("Menu", "মেনু")}>
        <div className="rk-drawer-top">
          <Link to="/" className="rk-logo" aria-label="RAKIB’S EDUCATION"><img src="/rakibs-education-logo.svg" alt="" /></Link>
          <button type="button" className="rk-burger" aria-label={t("Close menu", "মেনু বন্ধ করুন")} onClick={() => setDrawerOpen(false)}><X /></button>
        </div>
        <div className="rk-drawer-body">
          {user ? <div className="rk-drawer-card">
            <span className="rk-avatar">{initial}</span>
            <div><strong>{displayName}</strong><small>{accountLabel(user.email)}</small></div>
          </div> : <div className="rk-drawer-cta">
            <Link to="/login" className="rk-btn rk-btn-primary rk-btn-block"><LogIn />{t("Login", "লগইন")}</Link>
            <Link to="/register" className="rk-btn rk-btn-outline rk-btn-block">{t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}</Link>
          </div>}
          <div className="rk-drawer-label">{t("Explore", "এক্সপ্লোর")}</div>
          {links.map((x) => <Link key={x.to} to={x.to} search={"search" in x ? x.search : {}} className="rk-drawer-link" aria-current={x.active ? "page" : undefined}><x.icon /><span>{x.l}</span><ChevronRight className="rk-chev" /></Link>)}
          <Link to="/" hash="help" activeOptions={{ includeHash: true }} className="rk-drawer-link"><HelpCircle /><span>{t("Help", "সহায়তা")}</span><ChevronRight className="rk-chev" /></Link>
          {user && isAdmin && <>
            <div className="rk-drawer-label">{t("Admin", "অ্যাডমিন")}</div>
            <Link to="/admin" className="rk-drawer-link"><ShieldCheck /><span>{t("Admin panel", "অ্যাডমিন প্যানেল")}</span><ChevronRight className="rk-chev" /></Link>
            <Link to="/admin-live-exams" hash="answer-review" className="rk-drawer-link"><ClipboardList /><span>{t("Answer Sheet Evaluation", "খাতা মূল্যায়ন")}</span><ChevronRight className="rk-chev" /></Link>
          </>}
        </div>
        {user && <div className="rk-drawer-foot">
          <button type="button" className="rk-btn rk-btn-outline rk-btn-block rk-logout" onClick={logout}><LogOut />{t("Logout", "লগআউট")}</button>
        </div>}
      </aside>
    </>}

    {showTop && <button type="button" className="rk-top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} aria-label={t("Back to top", "উপরে ফিরে যাও")}><ArrowUp />{t("Top", "উপরে")}</button>}
  </>);
}

export function SiteFooter() {
  const { t } = useLang();
  return <footer id="help" className="rk-footer">
    <div className="rk-wrap rk-footer-grid">
      <div>
        <Link to="/" aria-label="RAKIB’S EDUCATION"><img src="/rakibs-education-footer.svg" alt="RAKIB’S EDUCATION" /></Link>
        <p>{t("Learn with purpose. Practice with confidence. Make every exam count.", "লক্ষ্য নিয়ে শেখো, আত্মবিশ্বাসের সঙ্গে অনুশীলন করো, প্রতিটি পরীক্ষায় এগিয়ে যাও।")}</p>
      </div>
      <div>
        <h2>{t("Learn", "শেখো")}</h2>
        <ul>
          <li><Link to="/subjects" search={{ s: undefined }}>{t("Subjects & Chapters", "বিষয় ও অধ্যায়")}</Link></li>
          <li><Link to="/exams">{t("Practice", "অনুশীলন")}</Link></li>
          <li><Link to="/live-exams">{t("Live Exam", "লাইভ পরীক্ষা")}</Link></li>
          <li><Link to="/model-test-2027">{t("Model Test", "মডেল টেস্ট")}</Link></li>
        </ul>
      </div>
      <div>
        <h2>{t("Your account", "তোমার অ্যাকাউন্ট")}</h2>
        <ul>
          <li><Link to="/dashboard">{t("Results & Progress", "ফলাফল ও অগ্রগতি")}</Link></li>
          <li><Link to="/leaderboard">{t("Leaderboard", "লিডারবোর্ড")}</Link></li>
          <li><Link to="/login">{t("Student Login", "শিক্ষার্থী লগইন")}</Link></li>
          <li><Link to="/register">{t("Create account", "অ্যাকাউন্ট খোলো")}</Link></li>
        </ul>
      </div>
      <div>
        <h2>{t("Contact", "যোগাযোগ")}</h2>
        <ul>
          <li><a href="mailto:srakibulislam730@gmail.com">srakibulislam730@gmail.com</a></li>
          <li><a href="tel:+8801836351996">01836351996</a></li>
        </ul>
      </div>
    </div>
    <div className="rk-wrap rk-footer-bottom"><span>© {new Date().getFullYear()} RAKIB’S EDUCATION. {t("All rights reserved.", "সর্বস্বত্ব সংরক্ষিত।")}</span><span>{t("Made for SSC learners.", "এসএসসি শিক্ষার্থীদের জন্য তৈরি।")}</span></div>
  </footer>;
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return <section className="rk-pagehero">
    <div className="rk-wrap rk-pagehero-inner">
      <span className="rk-pagehero-eyebrow"><img src="/rakibs-education-mark.svg" alt="" />RAKIB’S EDUCATION</span>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  </section>;
}

export const card = "surface-card rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-shadow";
export const btn = "btn-primary inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50";
export const btnLight = "btn-secondary inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-primary transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-secondary";
export const input = "form-control-premium w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-4 focus:ring-ring/10";

export const meta = (title: string, description: string) => ({
  meta: [
    { title: `${title} | RAKIB’S EDUCATION` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | RAKIB’S EDUCATION` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
