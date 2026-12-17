import { accountLabel } from "@/lib/student-auth";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, BookOpen, BarChart3, CalendarDays, ChevronDown, ClipboardList, Home, LayoutDashboard, LogIn, LogOut, Library, ShieldCheck, Sparkles, UserRound, Languages, Radio, Trophy, Menu, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { toast } from "sonner";

export function SiteHeader() {
  const { t, lang, setLang } = useLang();
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileAccountTriggerRef = useRef<HTMLButtonElement>(null);
  const accountOpenerRef = useRef<HTMLButtonElement>(null);
  const lastScrollYRef = useRef(0);
  useEffect(() => {
    const updateScrollState = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const currentY = window.scrollY;
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const progress = scrollableHeight > 0 ? Math.min(100, Math.max(0, (currentY / scrollableHeight) * 100)) : 0;
      progressRef.current?.style.setProperty("--scroll-progress", String(progress / 100));
      progressRef.current?.setAttribute("aria-valuenow", String(Math.round(progress)));
      if (!isMobile) {
        setShowBackToTop(currentY > 480);
      } else if (currentY <= 600) {
        setShowBackToTop(false);
      } else if (currentY < lastScrollYRef.current - 2) {
        setShowBackToTop(true);
      } else if (currentY > lastScrollYRef.current + 2) {
        setShowBackToTop(false);
      }
      lastScrollYRef.current = currentY;
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, []);
  const { user, isAdmin } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => { setMobileMenuOpen(false); setAccountOpen(false); }, [pathname]);
  useEffect(() => { setMobileMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMobileMenuOpen(false); menuTriggerRef.current?.focus(); }
      if (event.key === "Tab") {
        const items = Array.from(menuRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
        const first = items[0], last = items[items.length - 1];
        if (first && last && event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (first && last && !event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileMenuOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);
  const hideMobileTabs = /^\/exam\//.test(pathname) || pathname.startsWith("/model-test-exam/") || ["/login", "/register"].includes(pathname);
  const isSubjectsActive = pathname.startsWith("/subjects");
  const isExamsActive = pathname === "/exams";
  const isModelTestActive = pathname === "/model-test-2027" || pathname.startsWith("/model-test-event/") || pathname.startsWith("/model-test-exam/");
  const isLiveActive = pathname === "/live-exams";
  const isProgressActive = pathname === "/results" || pathname === "/dashboard" || pathname === "/result";
  const nav = useNavigate();
  const qc = useQueryClient();
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      await qc.cancelQueries(); qc.clear(); setAccountOpen(false);
      await nav({ to: "/login", replace: true });
    } catch { toast.error(t("Could not log out. Please try again.", "লগআউট করা যায়নি। আবার চেষ্টা করো।")); }
    finally { setLoggingOut(false); }
  };
  const logout = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); setAccountOpen(false); nav({ to: "/login", replace: true }); };
  const primaryLinks = [
    { to: "/model-test-2027", l: t("Routine Model Test", "রুটিন মডেল টেস্ট"), icon: CalendarDays },
    { to: "/subjects", l: t("Subjects", "বিষয়সমূহ"), search: { s: undefined }, icon: Library },
    { to: "/exams", l: t("Practice", "অনুশীলন"), icon: ClipboardList },
    { to: "/results", l: t("Results", "ফলাফল"), icon: BarChart3 },
    { to: "/", l: t("Home", "হোম"), icon: Home },
  ] as const;
  // These shortcuts intentionally lead to existing, working destinations.
  const desktopLinks = [
    ...primaryLinks,
    { to: "/live-exams", l: t("Live Exam", "লাইভ পরীক্ষা"), icon: Radio },
    { to: "/leaderboard", l: t("Leaderboard", "লিডারবোর্ড"), icon: Trophy },
    { to: "/", hash: "help", l: t("Help", "সহায়তা"), icon: BookOpen },
    { to: "/#help", l: t("Help", "সহায়তা"), icon: BookOpen },
    ...(isAdmin ? [{ to: "/admin", l: t("Admin", "অ্যাডমিন"), icon: ShieldCheck }, { to: "/admin-live-exams", l: t("Live Exam Manager", "লাইভ পরীক্ষা ম্যানেজার"), icon: Radio }, { to: "/admin-live-exams", hash: "answer-review", l: t("Answer Sheet Evaluation", "খাতা মূল্যায়ন"), icon: ClipboardList }] : []),
  ];
  const activeDesktopLink = desktopLinks.find(item => {
    if (item.to === "/subjects") return pathname.startsWith("/subjects");
    if (item.to === "/results") return pathname === "/results" || pathname === "/result";
    if (item.to === "/model-test-2027") return isModelTestActive;
    return !("hash" in item) && pathname === item.to;
    return pathname === item.to;
  });
  const initial = user?.email?.trim()?.charAt(0)?.toUpperCase() || "S";
  useEffect(() => {
    if (!accountOpen) return;
    const panel = window.matchMedia("(max-width: 767px)").matches ? sheetRef.current : accountRef.current;
    const getItems = () => Array.from(panel?.querySelectorAll<HTMLElement>('a,button:not(:disabled),[tabindex="0"]') ?? []);
    const getItems = () => Array.from(sheetRef.current?.querySelectorAll<HTMLElement>('a,button,[tabindex="0"]') ?? []);
    getItems()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setAccountOpen(false); accountOpenerRef.current?.focus(); }
      if (event.key === "Tab") { const items=getItems(); if(!items.length)return; const first=items[0],last=items[items.length-1]; if(!first||!last)return; if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();} }
    };
    document.addEventListener("keydown",onKeyDown);
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel?.contains(event.target) && !accountOpenerRef.current?.contains(event.target)) setAccountOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => { document.removeEventListener("keydown",onKeyDown); document.removeEventListener("pointerdown",onPointerDown); };
    return () => document.removeEventListener("keydown",onKeyDown);
  }, [accountOpen]);

  return (<>
    <div role="region" aria-label={t("Page reading progress", "পেজে পড়ার অগ্রগতি")}><div ref={progressRef} className="site-scroll-progress" role="progressbar" aria-label={t("Page scroll progress", "পেজে পড়ার অগ্রগতি")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><span /></div></div>
    <header className="site-header sticky top-0 z-50 border-b border-white/60 bg-background/85 shadow-[0_8px_30px_-24px_rgba(8,27,63,.35)] backdrop-blur-2xl">
      <div className="page-container flex h-[4.5rem] items-center justify-between gap-3">
        <Link to="/" className="group flex min-w-0 items-center gap-3">
          <img src="/rakibs-education-logo.svg" alt="RAKIB’S EDUCATION" className="h-10 w-auto max-w-[205px] object-contain transition duration-300 group-hover:scale-[1.02] sm:h-11 sm:max-w-[245px]" />
        </Link>
        <nav aria-label="Main navigation" className="site-primary-nav hidden items-center gap-1 rounded-2xl border border-border/60 bg-muted/45 p-1 md:flex">
          {desktopLinks.map(x => <Link key={`${x.to}-${x.l}`} to={x.to} {...("hash" in x ? { hash: x.hash } : {})} search={"search" in x ? x.search : {}} aria-current={activeDesktopLink === x ? "page" : undefined} className={`site-primary-nav-link ${activeDesktopLink === x ? "is-active" : ""} ${(x.to === "/live-exams" || x.to === "/leaderboard") ? "is-exam-shortcut" : ""}`}>{x.l}</Link>)}
        </nav>
        <div className="site-header-actions flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")} className="site-language-toggle rounded-xl border border-border/70 bg-card/80 px-3 py-2 text-xs font-extrabold text-foreground shadow-sm" aria-label={lang === "en" ? "বাং — Change language" : "EN — ভাষা পরিবর্তন"}>{lang === "en" ? "বাং" : "EN"}</button>
          {user ? <div className="relative">
            <button type="button" ref={accountTriggerRef} onClick={(event) => { setMobileMenuOpen(false); accountOpenerRef.current = event.currentTarget; setAccountOpen(!accountOpen); }} aria-expanded={accountOpen} aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")} className="site-account-trigger flex items-center gap-2 rounded-xl border border-border/70 bg-card p-1.5 pr-2.5 shadow-sm">
            <button ref={accountTriggerRef} onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(!accountOpen); }} aria-expanded={accountOpen} aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")} className="site-account-trigger flex items-center gap-2 rounded-xl border border-border/70 bg-card p-1.5 pr-2.5 shadow-sm">
              <span className="site-avatar grid h-9 w-9 place-items-center rounded-xl bg-hero text-xs font-extrabold text-white">{initial}</span><span className="site-account-name max-w-[108px] truncate text-xs font-bold text-foreground">{accountLabel(user.email).split("@")[0] || t("My account", "আমার অ্যাকাউন্ট")}</span><ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition ${accountOpen ? "rotate-180" : ""}`} />
            </button>
            {accountOpen && <div ref={accountRef} className="site-account-dropdown absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-border/80 bg-card p-2 shadow-[0_20px_60px_-20px_rgba(8,27,63,.3)]">
            {accountOpen && <div className="site-account-dropdown absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-border/80 bg-card p-2 shadow-[0_20px_60px_-20px_rgba(8,27,63,.3)]">
              <div className="border-b border-border/70 px-3 py-2.5"><p className="text-xs font-bold text-muted-foreground">{t("Signed in as", "লগইন করেছেন")}</p><p className="mt-1 truncate text-xs font-semibold text-foreground">{accountLabel(user.email)}</p></div>
              <Link to="/dashboard" onClick={() => setAccountOpen(false)} className="site-account-action"><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>
              {isAdmin && <><Link to="/admin" onClick={() => setAccountOpen(false)} className="site-account-action"><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link><Link to="/admin-live-exams" hash="answer-review" onClick={() => setAccountOpen(false)} className="site-account-action"><ClipboardList />{t("Answer Sheet Evaluation", "খাতা মূল্যায়ন")}</Link></>}
              <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")} className="site-account-action"><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button>
              <button type="button" disabled={loggingOut} onClick={logout} className="site-account-action is-danger"><LogOut />{loggingOut ? t("Logging out…", "লগআউট হচ্ছে…") : t("Logout", "লগআউট")}</button>
              <button type="button" onClick={logout} className="site-account-action is-danger"><LogOut />{t("Logout", "লগআউট")}</button>
            </div>}
          </div> : <Link to="/login" className="site-login-link hidden items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground sm:inline-flex"><LogIn className="h-3.5 w-3.5" />{t("Login", "লগইন")}</Link>}
          <button ref={menuTriggerRef} type="button" className="mobile-overflow-trigger" aria-label={mobileMenuOpen ? t("Close navigation menu", "নেভিগেশন মেনু বন্ধ করুন") : t("Open navigation menu", "নেভিগেশন মেনু খুলুন")} aria-expanded={mobileMenuOpen} aria-controls="mobile-overflow-menu" onClick={() => { setAccountOpen(false); setMobileMenuOpen(value => !value); }}><span>{mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}</span></button>
          {!user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { setMobileMenuOpen(false); accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><UserRound size={19}/></button>}
          {user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { setMobileMenuOpen(false); accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><span>{initial}</span></button>}
          <button type="button" className="mobile-overflow-trigger" aria-label={mobileMenuOpen ? t("Close navigation menu", "নেভিগেশন মেনু বন্ধ করুন") : t("Open navigation menu", "নেভিগেশন মেনু খুলুন")} aria-expanded={mobileMenuOpen} aria-controls="mobile-overflow-menu" onClick={() => setMobileMenuOpen(value => !value)}><span>{mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}</span></button>
          {!user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><UserRound size={19}/></button>}
          {user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><span>{initial}</span></button>}
        </div>
      </div>

    </header>
    {mobileMenuOpen && <>
      <button type="button" className="mobile-overflow-backdrop" aria-label={t("Close navigation menu", "নেভিগেশন মেনু বন্ধ করুন")} onClick={() => setMobileMenuOpen(false)} />
      <nav ref={menuRef} id="mobile-overflow-menu" className="mobile-overflow-menu" aria-label={t("All navigation options", "সব নেভিগেশন অপশন")}>
      <nav id="mobile-overflow-menu" className="mobile-overflow-menu" aria-label={t("All navigation options", "সব নেভিগেশন অপশন")}>
        <div className="mobile-overflow-heading">{t("Explore RAKIB EDUCATION", "RAKIB EDUCATION ঘুরে দেখো")}</div>
        {desktopLinks.map(x => <Link key={`mobile-${x.to}-${x.l}`} to={x.to} {...("hash" in x ? { hash: x.hash } : {})} search={"search" in x ? x.search : {}} aria-current={activeDesktopLink === x ? "page" : undefined} onClick={() => setMobileMenuOpen(false)} className={`mobile-overflow-link ${activeDesktopLink === x ? "is-active" : ""}`}><x.icon size={18}/><span>{x.l}</span><ArrowRight size={15} className="mobile-overflow-arrow"/></Link>)}
      </nav>
    </>}
    {accountOpen && <div className="mobile-account-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setAccountOpen(false); accountOpenerRef.current?.focus(); } }}><section ref={sheetRef} className="mobile-account-sheet" role="dialog" aria-modal="true" aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")}><div className="mobile-sheet-handle" /><div className="mobile-account-identity"><span className="site-avatar">{initial}</span><div><h2>{(user?.email?.endsWith("@phone.ssc-exam-success.com") ? accountLabel(user.email) : user?.email?.split("@")[0]) || t("Welcome", "স্বাগতম")}</h2><p>{accountLabel(user?.email) || t("Your SSC study space", "তোমার এসএসসি প্রস্তুতির জায়গা")}</p></div></div>{user ? <><Link to="/dashboard" onClick={() => setAccountOpen(false)}><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>{isAdmin && <Link to="/admin" onClick={() => setAccountOpen(false)}><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link>}<button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button><button type="button" className="mobile-sheet-logout" disabled={loggingOut} onClick={logout}><LogOut />{loggingOut ? t("Logging out…", "লগআউট হচ্ছে…") : t("Logout", "লগআউট")}</button></> : <><Link to="/login" onClick={() => setAccountOpen(false)}><LogIn />{t("Login", "লগইন")}</Link><Link to="/register" onClick={() => setAccountOpen(false)}><UserRound />{t("Create account", "অ্যাকাউন্ট তৈরি")}</Link><button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button></>}</section></div>}
    {accountOpen && <div className="mobile-account-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setAccountOpen(false); accountOpenerRef.current?.focus(); } }}><section ref={sheetRef} className="mobile-account-sheet" role="dialog" aria-modal="true" aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")}><div className="mobile-sheet-handle" /><div className="mobile-account-identity"><span className="site-avatar">{initial}</span><div><h2>{(user?.email?.endsWith("@phone.ssc-exam-success.com") ? accountLabel(user.email) : user?.email?.split("@")[0]) || t("Welcome", "স্বাগতম")}</h2><p>{accountLabel(user?.email) || t("Your SSC study space", "তোমার এসএসসি প্রস্তুতির জায়গা")}</p></div></div>{user ? <><Link to="/dashboard" onClick={() => setAccountOpen(false)}><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>{isAdmin && <Link to="/admin" onClick={() => setAccountOpen(false)}><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link>}<button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button><button type="button" className="mobile-sheet-logout" onClick={logout}><LogOut />{t("Logout", "লগআউট")}</button></> : <><Link to="/login" onClick={() => setAccountOpen(false)}><LogIn />{t("Login", "লগইন")}</Link><Link to="/register" onClick={() => setAccountOpen(false)}><UserRound />{t("Create account", "অ্যাকাউন্ট তৈরি")}</Link><button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button></>}</section></div>}
    {!hideMobileTabs && <nav className="mobile-bottom-nav" aria-label={t("Primary navigation", "প্রধান নেভিগেশন")}>
      <Link to="/model-test-2027" aria-current={isModelTestActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isModelTestActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><CalendarDays size={21}/></span><span>{t("Model Test", "মডেল টেস্ট")}</span></Link>
      <Link to="/subjects" search={{ s: undefined }} aria-current={isSubjectsActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isSubjectsActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><Library size={21}/></span><span>{t("Subjects", "বিষয়")}</span></Link>
      <Link to="/exams" aria-current={isExamsActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isExamsActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><ClipboardList size={21}/></span><span>{t("Practice", "অনুশীলন")}</span></Link>
      <Link to="/live-exams" aria-current={isLiveActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isLiveActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><Radio size={21}/></span><span>{t("Live Exam", "লাইভ")}</span></Link>
      <Link to="/results" aria-current={isProgressActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isProgressActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><BarChart3 size={21}/></span><span>{t("Results", "ফলাফল")}</span></Link>
    </nav>}
    {showBackToTop && <button type="button" className="site-back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} aria-label={t("Back to top", "উপরে ফিরে যাও")}><ArrowUp className="h-4 w-4" /><span>{t("Top", "উপরে")}</span></button>}
  </>);
}

export function SiteFooter() {
  const { t } = useLang();
  return <footer id="help" className="site-footer relative mt-16 overflow-hidden border-t border-border/70 bg-card">
    <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />
    <div className="page-container relative grid gap-10 py-10 sm:grid-cols-[1.5fr_1fr_1fr] sm:py-12">
      <div><Link to="/" className="inline-flex items-center gap-3"><img src="/rakibs-education-footer.svg" alt="RAKIB’S EDUCATION" className="h-11 w-auto max-w-[245px] object-contain" /></Link>
        <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">{t("Learn with purpose. Practice with confidence. Make every exam count.", "লক্ষ্য নিয়ে শেখো, আত্মবিশ্বাসের সঙ্গে অনুশীলন করো, প্রতিটি পরীক্ষায় এগিয়ে যাও।")}</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/15 bg-emerald-500/5 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("Made for SSC learners", "এসএসসি শিক্ষার্থীদের জন্য")}</div>
      </div>
      <div><h2 className="text-xs font-extrabold uppercase tracking-[.16em] text-foreground">{t("Explore", "এক্সপ্লোর")}</h2><div className="footer-link-list mt-4 grid gap-3 text-sm font-medium text-muted-foreground"><Link to="/">{t("Home", "হোম")}</Link><Link to="/subjects" search={{ s: undefined }}>{t("Subjects & Chapters", "বিষয় ও অধ্যায়")}</Link><Link to="/exams">{t("Examinations", "পরীক্ষাসমূহ")}</Link><Link to="/results">{t("Results & Progress", "ফলাফল ও অগ্রগতি")}</Link><Link to="/login">{t("Student Login", "শিক্ষার্থী লগইন")}</Link></div></div>
      <div><h2 className="text-xs font-extrabold uppercase tracking-[.16em] text-foreground">{t("Your next step", "পরবর্তী ধাপ")}</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">{t("Build a daily practice habit and track your progress as you prepare for the SSC exam.", "এসএসসি পরীক্ষার প্রস্তুতিতে প্রতিদিন অনুশীলন করো এবং নিজের অগ্রগতি দেখো।")}</p><Link to="/subjects" search={{ s: undefined }} className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-primary transition hover:gap-3">{t("Start learning", "শেখা শুরু করো")}<ArrowRight className="h-3.5 w-3.5" /></Link></div>
    </div>
    <div className="border-t border-border/70"><div className="page-container flex flex-col items-center justify-between gap-2 py-4 text-center text-xs text-muted-foreground sm:flex-row sm:text-left"><span>© {new Date().getFullYear()} RAKIB’S EDUCATION. {t("All rights reserved.", "সর্বস্বত্ব সংরক্ষিত।")}</span><span>{t("Made for focused learning.", "মনোযোগী শিক্ষার্থীদের জন্য তৈরি।")}</span></div></div>
  </footer>;
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return <section className="page-hero relative isolate overflow-hidden bg-hero text-white">
    <div className="pointer-events-none absolute -right-16 -top-32 h-80 w-80 rounded-full border border-white/10" /><div className="pointer-events-none absolute -right-2 top-8 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />
    <div className="page-container relative py-9 sm:py-12"><div className="page-hero-eyebrow mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[.10] px-3 py-1.5 text-[12px] font-bold uppercase tracking-[.14em] text-white/90"><img src="/rakibs-education-mark.svg" alt="" className="h-4 w-4 rounded" /><span>RAKIB’S EDUCATION</span></div><h1 className="font-display text-3xl font-bold tracking-[-.02em] sm:text-4xl">{title}</h1>{sub && <p className="mt-2 max-w-2xl text-base leading-7 text-white/88">{sub}</p>}</div>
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
