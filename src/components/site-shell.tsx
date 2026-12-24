import { accountLabel } from "@/lib/student-auth";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, BookOpen, BarChart3, CalendarDays, ChevronDown, ClipboardList, Home, LayoutDashboard, LogIn, LogOut, Library, ShieldCheck, Sparkles, UserRound, Languages, Radio, Trophy, Menu, X, Search } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { ExamAlertBell } from "@/components/exam-alert-hub";
import { playPageTransitionSound } from "@/lib/sound-effects";

export function SiteHeader() {
  const { t, lang, setLang } = useLang();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuQuery, setMobileMenuQuery] = useState("");
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false);
  const desktopMoreRef = useRef<HTMLDivElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileAccountTriggerRef = useRef<HTMLButtonElement>(null);
  const accountOpenerRef = useRef<HTMLButtonElement>(null);
  const lastScrollYRef = useRef(0);
  useEffect(() => {
    let frame = 0;
    const updateScrollState = () => {
      frame = 0;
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
    const scheduleUpdate = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateScrollState);
    };
    updateScrollState();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  const { user, isAdmin } = useAuth();
  const [hasLiveSignal, setHasLiveSignal] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const checkActiveAttempt = async () => {
      // Standard live exams and routine-based model tests use separate attempt tables.
      const [standardAttempt, routineAttempt, publishedExams] = await Promise.all([
        supabase
          .from("live_exam_attempts")
          .select("id")
          .eq("user_id", user?.id ?? "")
          .is("submitted_at", null)
          .limit(1)
          .maybeSingle(),
        supabase
          .from("routine_exam_attempts")
          .select("id")
          .eq("user_id", user.id)
          .eq("status", "in_progress")
          .is("submitted_at", null)
          .limit(1)
          .maybeSingle(),
        supabase
          .from("live_exams")
          .select("id,starts_at,ends_at")
          .eq("status", "published")
          .gte("ends_at", new Date().toISOString())
          .limit(100),
      ]);

      if (!cancelled) {
        const now = Date.now();
        const hasOpenExam = (publishedExams.data ?? []).some((exam) =>
          new Date(exam.starts_at).getTime() <= now && new Date(exam.ends_at).getTime() >= now
        );
        setHasLiveSignal(Boolean(standardAttempt.data || routineAttempt.data || hasOpenExam));
      }
    };

    void checkActiveAttempt();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkActiveAttempt();
    }, 5000);
    const handleFocus = () => void checkActiveAttempt();
    window.addEventListener("focus", handleFocus);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [user?.id]);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const previousPathnameRef = useRef<string | null>(null);
  useEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;
    if (previousPathname === null || previousPathname === pathname) return;
    playPageTransitionSound(pathname === "/");
  }, [pathname]);
  useEffect(() => { setMobileMenuOpen(false); setDesktopMoreOpen(false); setMobileMenuQuery(""); }, [pathname]);
  useEffect(() => {
    if (!desktopMoreOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !desktopMoreRef.current?.contains(event.target)) setDesktopMoreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setDesktopMoreOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [desktopMoreOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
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
  const logout = async () => { await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); setAccountOpen(false); nav({ to: "/login", replace: true }); };
  const primaryLinks = [
    { to: "/", l: t("Home", "হোম"), icon: Home },
    { to: "/model-test-2027", l: t("Routine", "রুটিন"), icon: CalendarDays },
    { to: "/subjects", l: t("Subjects", "বিষয়সমূহ"), search: { s: undefined }, icon: Library },
    { to: "/exams", l: t("Practice", "অনুশীলন"), icon: ClipboardList },
    { to: "/results", l: t("Results", "ফলাফল"), icon: BarChart3 },
  ] as const;
  // These shortcuts intentionally lead to existing, working destinations.
  const desktopLinks = [
    ...primaryLinks,
    { to: "/dashboard", l: t("Dashboard", "ড্যাশবোর্ড"), icon: LayoutDashboard },
    { to: "/live-exams", l: t("Live Exam", "লাইভ পরীক্ষা"), icon: Radio },
    { to: "/leaderboard", l: t("Leaderboard", "লিডারবোর্ড"), icon: Trophy },
    { to: "/#help", l: t("Help", "সহায়তা"), icon: BookOpen },
    ...(isAdmin ? [{ to: "/admin", l: t("Admin", "অ্যাডমিন"), icon: ShieldCheck }, { to: "/admin-live-exams", l: t("Live Exam Manager", "লাইভ পরীক্ষা ম্যানেজার"), icon: Radio }, { to: "/admin-khata-mulayon", l: t("Answer Sheet Evaluation", "খাতা মূল্যায়ন"), icon: ClipboardList }] : []),
  ];
  const filteredDesktopLinks = desktopLinks.filter(item => item.l.toLocaleLowerCase().includes(mobileMenuQuery.trim().toLocaleLowerCase()));
  const activeDesktopLink = desktopLinks.find(item => {
    if (item.to === "/subjects") return pathname.startsWith("/subjects");
    if (item.to === "/results") return pathname === "/results" || pathname === "/result" || pathname === "/dashboard";
    if (item.to === "/model-test-2027") return isModelTestActive;
    return pathname === item.to;
  });
  const initial = user?.email?.trim()?.charAt(0)?.toUpperCase() || "S";
  useEffect(() => {
    if (!accountOpen) return;
    const getItems = () => Array.from(sheetRef.current?.querySelectorAll<HTMLElement>('a,button,[tabindex="0"]') ?? []);
    getItems()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setAccountOpen(false); accountOpenerRef.current?.focus(); }
      if (event.key === "Tab") { const items=getItems(); if(!items.length)return; const first=items[0],last=items[items.length-1]; if(!first||!last)return; if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();} }
    };
    document.addEventListener("keydown",onKeyDown);
    return () => document.removeEventListener("keydown",onKeyDown);
  }, [accountOpen]);

  return (<>
    <div role="region" aria-label={t("Page reading progress", "পেজে পড়ার অগ্রগতি")}><div ref={progressRef} className="site-scroll-progress" role="progressbar" aria-label={t("Page scroll progress", "পেজে পড়ার অগ্রগতি")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}><span /></div></div>
    <header className="site-header sticky top-0 z-50 border-b border-white/60 bg-background/85 shadow-[0_8px_30px_-24px_rgba(8,27,63,.35)] backdrop-blur-2xl">
      <div className="page-container flex h-[4.5rem] items-center justify-between gap-3">
        <Link to="/" className="group flex min-w-0 items-center gap-3">
          <img src="/rakibs-education-logo.svg" alt="RAKIB’S EDUCATION" className="h-10 w-auto max-w-[205px] object-contain transition duration-300 group-hover:scale-[1.02] sm:h-11 sm:max-w-[245px]" />
        </Link>
        <nav aria-label={t("Main navigation", "প্রধান নেভিগেশন")} className="site-primary-nav hidden items-center gap-1 rounded-2xl border border-border/60 bg-muted/45 p-1 md:flex">
          {primaryLinks.map(x => <Link key={`${x.to}-${x.l}`} to={x.to} search={"search" in x ? x.search : {}} aria-current={activeDesktopLink === x ? "page" : undefined} className={`site-primary-nav-link ${activeDesktopLink === x ? "is-active" : ""}`}>{x.l}</Link>)}
          <div className="site-more-wrap" ref={desktopMoreRef}>
            <button type="button" className={`site-primary-nav-link site-more-trigger ${desktopMoreOpen || desktopLinks.slice(primaryLinks.length).some(x => x.to === pathname || (x.to === "/admin-live-exams" && pathname.startsWith("/admin-live-exams")) || (x.to === "/admin-khata-mulayon" && pathname.startsWith("/admin-khata-mulayon"))) ? "is-active" : ""}`} aria-expanded={desktopMoreOpen} aria-haspopup="true" onClick={() => setDesktopMoreOpen(value => !value)}>
              {t("More", "আরও")} <ChevronDown size={14} className={desktopMoreOpen ? "rotate-180" : ""}/>
            </button>
            {desktopMoreOpen && <div className="site-more-dropdown" role="menu">
              {desktopLinks.slice(primaryLinks.length).map(x => <Link key={`more-${x.to}-${x.l}`} to={x.to} search={"search" in x ? x.search : {}} role="menuitem" onClick={() => setDesktopMoreOpen(false)} className="site-more-item"><x.icon size={16}/><span>{x.l}</span><ArrowRight size={13} className="site-more-arrow"/></Link>)}
            </div>}
          </div>
        </nav>
        <div className="site-header-actions flex shrink-0 items-center gap-2">
          <ExamAlertBell />
          <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")} className="site-language-toggle rounded-xl border border-border/70 bg-card/80 px-3 py-2 text-xs font-extrabold text-foreground shadow-sm" aria-label={lang === "en" ? "বাং — Change language" : "EN — ভাষা পরিবর্তন"}>{lang === "en" ? "বাং" : "EN"}</button>
          {user ? <div className="relative">
            <button ref={accountTriggerRef} onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(!accountOpen); }} aria-expanded={accountOpen} aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")} className="site-account-trigger flex items-center gap-2 rounded-xl border border-border/70 bg-card p-1.5 pr-2.5 shadow-sm">
              <span className="site-avatar grid h-9 w-9 place-items-center rounded-xl bg-hero text-xs font-extrabold text-white">{initial}</span><span className="site-account-name max-w-[108px] truncate text-xs font-bold text-foreground">{accountLabel(user.email).split("@")[0] || t("My account", "আমার অ্যাকাউন্ট")}</span><ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition ${accountOpen ? "rotate-180" : ""}`} />
            </button>
            {accountOpen && <div className="site-account-dropdown absolute right-0 top-[calc(100%+10px)] z-50 w-60 rounded-2xl border border-border/80 bg-card p-2 shadow-[0_20px_60px_-20px_rgba(8,27,63,.3)]">
              <div className="border-b border-border/70 px-3 py-2.5"><p className="text-xs font-bold text-muted-foreground">{t("Signed in as", "লগইন করেছেন")}</p><p className="mt-1 truncate text-xs font-semibold text-foreground">{accountLabel(user.email)}</p></div>
              <Link to="/dashboard" onClick={() => setAccountOpen(false)} className="site-account-action"><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>
              {isAdmin && <><Link to="/admin" onClick={() => setAccountOpen(false)} className="site-account-action"><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link><Link to="/admin-khata-mulayon" onClick={() => setAccountOpen(false)} className="site-account-action"><ClipboardList />{t("Answer Sheet Evaluation", "খাতা মূল্যায়ন")}</Link></>}
              <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")} className="site-account-action"><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button>
              <button type="button" onClick={logout} className="site-account-action is-danger"><LogOut />{t("Logout", "লগআউট")}</button>
            </div>}
          </div> : <Link to="/login" className="site-login-link hidden items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground sm:inline-flex"><LogIn className="h-3.5 w-3.5" />{t("Login", "লগইন")}</Link>}
          <button type="button" className="mobile-overflow-trigger" aria-label={mobileMenuOpen ? t("Close navigation menu", "নেভিগেশন মেনু বন্ধ করুন") : t("Open navigation menu", "নেভিগেশন মেনু খুলুন")} aria-expanded={mobileMenuOpen} aria-controls="mobile-overflow-menu" onClick={() => setMobileMenuOpen(value => !value)}><span>{mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}</span></button>
          {!user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><UserRound size={19}/></button>}
          {user && <button ref={mobileAccountTriggerRef} type="button" onClick={(event) => { accountOpenerRef.current = event.currentTarget; setAccountOpen(true); }} aria-expanded={accountOpen} className="site-mobile-account-trigger" aria-label={t("Open account menu", "অ্যাকাউন্ট মেনু খুলুন")}><span>{initial}</span></button>}
        </div>
      </div>

    </header>
    {mobileMenuOpen && <>
      <button type="button" className="mobile-overflow-backdrop" aria-label={t("Close navigation menu", "নেভিগেশন মেনু বন্ধ করুন")} onClick={() => setMobileMenuOpen(false)} />
      <nav id="mobile-overflow-menu" className="mobile-overflow-menu" aria-label={t("All navigation options", "সব নেভিগেশন অপশন")}>
        <div className="mobile-overflow-heading">{t("Explore RAKIB EDUCATION", "RAKIB EDUCATION ঘুরে দেখো")}</div>
        <label className="mobile-overflow-search"><Search size={17} aria-hidden="true"/><input type="search" value={mobileMenuQuery} onChange={event => setMobileMenuQuery(event.target.value)} placeholder={t("Find a page or feature…", "পেজ বা ফিচার খুঁজুন…")} aria-label={t("Search navigation", "নেভিগেশন খুঁজুন")}/></label>
        {filteredDesktopLinks.length ? filteredDesktopLinks.map(x => <Link key={`mobile-${x.to}-${x.l}`} to={x.to}  search={"search" in x ? x.search : {}} aria-current={activeDesktopLink === x ? "page" : undefined} onClick={() => setMobileMenuOpen(false)} className={`mobile-overflow-link ${activeDesktopLink === x ? "is-active" : ""}`}><x.icon size={18}/><span>{x.l}</span><ArrowRight size={15} className="mobile-overflow-arrow"/></Link>) : <p className="mobile-overflow-empty">{t("No matching page found.", "মিল পাওয়া যায়নি।")}</p>}
      </nav>
    </>}
    {accountOpen && <div className="mobile-account-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { setAccountOpen(false); accountOpenerRef.current?.focus(); } }}><section ref={sheetRef} className="mobile-account-sheet" role="dialog" aria-modal="true" aria-label={t("Account menu", "অ্যাকাউন্ট মেনু")}><div className="mobile-sheet-handle" /><div className="mobile-account-identity"><span className="site-avatar">{initial}</span><div><h2>{(user?.email?.endsWith("@phone.ssc-exam-success.com") ? accountLabel(user.email) : user?.email?.split("@")[0]) || t("Welcome", "স্বাগতম")}</h2><p>{accountLabel(user?.email) || t("Your SSC study space", "তোমার এসএসসি প্রস্তুতির জায়গা")}</p></div></div>{user ? <><Link to="/dashboard" onClick={() => setAccountOpen(false)}><UserRound />{t("My account", "আমার অ্যাকাউন্ট")}</Link>{isAdmin && <Link to="/admin" onClick={() => setAccountOpen(false)}><ShieldCheck />{t("Admin panel", "অ্যাডমিন প্যানেল")}</Link>}<button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button><button type="button" className="mobile-sheet-logout" onClick={logout}><LogOut />{t("Logout", "লগআউট")}</button></> : <><Link to="/login" onClick={() => setAccountOpen(false)}><LogIn />{t("Login", "লগইন")}</Link><Link to="/register" onClick={() => setAccountOpen(false)}><UserRound />{t("Create account", "অ্যাকাউন্ট তৈরি")}</Link><button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}><Languages />{t("Language", "ভাষা")}<span>{lang === "en" ? "EN | বাং" : "বাং | EN"}</span></button></>}</section></div>}
    {!hideMobileTabs && <>
      <style>{`
        .mobile-bottom-nav-item.is-live-attempt-active {
          position: relative;
          isolation: isolate;
          overflow: visible;
          min-width: 0 !important;
          min-height: 40px !important;
          height: 40px !important;
          max-height: 40px !important;
          padding: 1px 0 !important;
          color: #fff !important;
          background: linear-gradient(115deg, #970018 0%, #c90025 24%, #ed1738 50%, #c90025 76%, #970018 100%) !important;
          background-size: 200% 100% !important;
          border: 1px solid rgba(255,255,255,.92) !important;
          border-radius: 10px !important;
          opacity: 1 !important;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 2px 7px rgba(151,0,24,.25), 0 0 0 1px rgba(201,0,37,.12);
          animation: live-nav-red-flow 3.4s ease-in-out infinite;
          transform: none !important;
        }
        .mobile-bottom-nav-item.is-live-attempt-active::before {
          content: "";
          position: absolute;
          inset: -2px;
          z-index: -1;
          border-radius: 12px;
          background: #c90025;
          opacity: .14;
          box-shadow: 0 0 8px 1px rgba(201,0,37,.3);
          animation: live-nav-red-pulse 2.8s ease-in-out infinite;
          pointer-events: none;
        }
        .mobile-bottom-nav-item.is-live-attempt-active .mobile-bottom-nav-icon {
          position: relative;
          width: 100%;
          height: 22px;
          line-height: 0;
          color: #fff !important;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: none !important;
        }
        .mobile-bottom-nav-item.is-live-attempt-active .mobile-bottom-nav-icon svg {
          display: block;
          flex: 0 0 auto;
          width: 20px !important;
          height: 20px !important;
          margin: 0 !important;
          transform-origin: center;
          stroke: #fff !important;
          color: #fff !important;
          stroke-width: 2.6px !important;
          filter: drop-shadow(0 1px 2px rgba(70,0,12,.28));
          animation: live-nav-radio-glow 2s ease-in-out infinite;
        }
        .mobile-bottom-nav-item.is-live-attempt-active .mobile-bottom-nav-icon::after {
          content: "";
          position: absolute;
          top: 50%;
          left: calc(50% + 13px);
          right: auto;
          width: 9px;
          height: 9px;
          box-sizing: border-box;
          border: 1.5px solid #fff;
          border-radius: 50%;
          background: #42f59b;
          box-shadow: 0 0 0 1px rgba(10,90,52,.28), 0 0 8px 2px rgba(57,245,155,.82);
          transform: translateY(-50%);
          animation: live-nav-status-blink 1.35s ease-in-out infinite;
          pointer-events: none;
        }
        .mobile-bottom-nav-item.is-live-attempt-active > span:last-child {
          color: #fff !important;
          font-weight: 800;
          letter-spacing: .015em;
          line-height: 1.05;
          text-shadow: 0 1px 2px rgba(70,0,12,.32);
        }
        @keyframes live-nav-red-flow {
          0%, 100% { background-position: 0% 50%; filter: brightness(1); }
          50% { background-position: 100% 50%; filter: brightness(1.055); }
        }
        @keyframes live-nav-red-pulse {
          0%, 100% { opacity: .10; transform: scale(.995); }
          50% { opacity: .22; transform: scale(1.008); }
        }
        @keyframes live-nav-status-blink {
          0%, 100% { opacity: 1; transform: translateY(-50%) scale(1); }
          50% { opacity: .38; transform: translateY(-50%) scale(.78); }
        }
        @keyframes live-nav-radio-glow {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 1px 2px rgba(70,0,12,.28)); }
          50% { transform: scale(1.12); filter: drop-shadow(0 0 5px rgba(255,255,255,.8)); }
        }
        @media (prefers-reduced-motion: reduce) {
          .mobile-bottom-nav-item.is-live-attempt-active,
          .mobile-bottom-nav-item.is-live-attempt-active::before,
            .mobile-bottom-nav-item.is-live-attempt-active .mobile-bottom-nav-icon svg,
          .mobile-bottom-nav-item.is-live-attempt-active .mobile-bottom-nav-icon::after { animation: none !important; }
        }
      `}</style>
      <nav className="mobile-bottom-nav" aria-label={t("Primary navigation", "প্রধান নেভিগেশন")}>
      <Link to="/" aria-current={pathname === "/" ? "page" : undefined} className={`mobile-bottom-nav-item ${pathname === "/" ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><Home size={18}/></span><span>{t("Home", "হোম")}</span></Link>
      <Link to="/model-test-2027" aria-current={isModelTestActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isModelTestActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><CalendarDays size={18}/></span><span>{t("Routine", "রুটিন")}</span></Link>
      <Link to="/subjects" search={{ s: undefined }} aria-current={isSubjectsActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isSubjectsActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><Library size={18}/></span><span>{t("Subjects", "বিষয়")}</span></Link>
      <Link to="/exams" aria-current={isExamsActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isExamsActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><ClipboardList size={18}/></span><span>{t("Practice", "চর্চা")}</span></Link>
      <Link to="/live-exams" aria-current={isLiveActive ? "page" : undefined} aria-label={hasLiveSignal ? t("Live exam is active", "লাইভ পরীক্ষা চলছে") : t("Live exams", "লাইভ পরীক্ষা")} aria-live={hasLiveSignal ? "polite" : undefined} className={`mobile-bottom-nav-item ${isLiveActive ? "is-active" : ""} ${hasLiveSignal ? "is-live-attempt-active" : ""}`}><span className="mobile-bottom-nav-icon"><Radio size={18}/></span><span>{t("Live", "লাইভ")}</span></Link>
      <Link to="/results" aria-current={isProgressActive ? "page" : undefined} className={`mobile-bottom-nav-item ${isProgressActive ? "is-active" : ""}`}><span className="mobile-bottom-nav-icon"><BarChart3 size={18}/></span><span>{t("Results", "ফলাফল")}</span></Link>
      <button type="button" className={`mobile-bottom-nav-item mobile-bottom-nav-more ${mobileMenuOpen ? "is-active" : ""}`} aria-expanded={mobileMenuOpen} aria-controls="mobile-overflow-menu" onClick={() => setMobileMenuOpen(value => !value)}><span className="mobile-bottom-nav-icon"><Menu size={18}/></span><span>{t("More", "আরও")}</span></button>
      </nav>
    </>}
    {showBackToTop && <button type="button" className="site-back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} aria-label={t("Back to top", "উপরে ফিরে যাও")}><ArrowUp className="h-4 w-4" /><span>{t("Top", "উপরে")}</span></button>}
  </>);
}

export function SiteFooter() {
  const { t } = useLang();
  return <footer id="help" className="site-footer relative mt-16 overflow-hidden">
    <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />
    <div className="site-footer-inner page-container relative grid gap-7 py-8 sm:grid-cols-2 sm:gap-8 sm:py-10 lg:grid-cols-[1.5fr_1fr_1fr] lg:gap-10 lg:py-12">
      <div><Link to="/" className="inline-flex items-center gap-3"><img src="/rakibs-education-footer.svg" alt="RAKIB’S EDUCATION" className="h-11 w-auto max-w-[245px] object-contain" /></Link>
        <p className="site-footer-copy mt-4 max-w-sm text-sm leading-6">{t("Learn with purpose. Practice with confidence. Make every exam count.", "লক্ষ্য নিয়ে শেখো, আত্মবিশ্বাসের সঙ্গে অনুশীলন করো, প্রতিটি পরীক্ষায় এগিয়ে যাও।")}</p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/15 bg-emerald-500/5 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("Made for SSC learners", "এসএসসি শিক্ষার্থীদের জন্য")}</div>
      </div>
      <div><h2 className="site-footer-heading text-xs font-extrabold uppercase tracking-[.16em]">{t("Explore", "এক্সপ্লোর")}</h2><div className="footer-link-list mt-4 grid gap-2.5 text-sm font-medium"><Link to="/">{t("Home", "হোম")}</Link><Link to="/subjects" search={{ s: undefined }}>{t("Subjects & Chapters", "বিষয় ও অধ্যায়")}</Link><Link to="/exams">{t("Examinations", "পরীক্ষাসমূহ")}</Link><Link to="/results">{t("Results & Progress", "ফলাফল ও অগ্রগতি")}</Link><Link to="/login">{t("Student Login", "শিক্ষার্থী লগইন")}</Link></div></div>
      <div><h2 className="text-xs font-extrabold uppercase tracking-[.16em] text-foreground">{t("Your next step", "পরবর্তী ধাপ")}</h2><p className="site-footer-copy mt-4 text-sm leading-6">{t("Build a daily practice habit and track your progress as you prepare for the SSC exam.", "এসএসসি পরীক্ষার প্রস্তুতিতে প্রতিদিন অনুশীলন করো এবং নিজের অগ্রগতি দেখো।")}</p><Link to="/subjects" search={{ s: undefined }} className="site-footer-cta mt-4 inline-flex items-center gap-2 text-xs font-extrabold transition hover:gap-3">{t("Start learning", "শেখা শুরু করো")}<ArrowRight className="h-3.5 w-3.5" /></Link></div>
    </div>
    <div className="site-footer-bottom"><div className="page-container flex flex-col items-center justify-between gap-2 py-4 text-center text-xs sm:flex-row sm:text-left"><span>© {new Date().getFullYear()} RAKIB’S EDUCATION. {t("All rights reserved.", "সর্বস্বত্ব সংরক্ষিত।")}</span><span>{t("Made for focused learning.", "মনোযোগী শিক্ষার্থীদের জন্য তৈরি।")}</span></div></div>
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
