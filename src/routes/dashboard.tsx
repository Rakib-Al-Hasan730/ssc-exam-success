import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChartNoAxesCombined, ClipboardCheck, Sparkles, Trophy, Target, TrendingUp, RefreshCw, AlertCircle, GraduationCap } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { useAuth, RequireAuth } from "@/hooks/use-auth";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { subjectName } from "@/lib/data";
import { meta } from "@/components/site-shell";

const db = supabase as unknown as SupabaseClient;

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Student Dashboard", "Your exams, scores and progress at a glance."),
  component: () => <RequireAuth><Dashboard /></RequireAuth>,
});

function CountUpValue({ value, locale }: { value: string; locale: string }) {
  const normalized = value.replace(/[০-৯]/g, digit => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  const numeric = Number.parseInt(normalized.replace(/[^0-9-]/g, ""), 10);
  const suffix = value.endsWith("%") ? "%" : "";
  const [shown, setShown] = useState(Number.isFinite(numeric) ? 0 : value);
  useEffect(() => {
    if (!Number.isFinite(numeric)) { setShown(value); return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(value); return; }
    let frame = 0;
    let start = 0;
    const duration = 720;
    const tick = (now: number) => {
      if (!start) start = now;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(numeric * eased);
      setShown(new Intl.NumberFormat(locale).format(current) + suffix);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [numeric, suffix, value, locale]);
  return <>{shown}</>;
}

function Dashboard() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const profile = user?.user_metadata ?? {};
  const studentName = String(profile["full_name"] ?? profile["name"] ?? "").trim();
  const group = String(profile["group"] ?? "").trim();
  const school = String(profile["school"] ?? profile["college"] ?? profile["institution"] ?? "").trim();
  const profileDetails = [group, school].filter(Boolean).join(" · ");

  const { data: attempts = [], isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["student-attempts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [practice, live, routine] = await Promise.all([
        supabase.from("exam_attempts").select("id, subject, correct, incorrect, unanswered, total, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("live_exam_attempts").select("id, exam_id, correct, incorrect, unanswered, score, total, started_at").eq("user_id", user!.id).not("submitted_at", "is", null).order("started_at", { ascending: false }),
        db.from("routine_exam_attempts").select("id, routine_event_id, total_score, mcq_score, created_at, submitted_at, status").eq("user_id", user!.id).eq("status", "graded").order("submitted_at", { ascending: false }),
      ]);
      if (practice.error) throw practice.error;
      if (live.error) throw live.error;
      if (routine.error) throw routine.error;

      const examIds = (live.data ?? []).map(row => row.exam_id);
      const { data: exams, error: examError } = examIds.length
        ? await db.from("live_exams").select("id, title, subject, routine_event_id").in("id", examIds)
        : { data: [], error: null };
      if (examError) throw examError;
      const examMap = new Map((exams ?? []).map(ex => [ex.id, ex] as const));

      const eventIds = [...new Set((routine.data ?? []).map(row => row.routine_event_id))];
      const { data: events, error: eventError } = eventIds.length
        ? await db.from("routine_events").select("id, subject_bn, stage, sequence_no, total_marks").in("id", eventIds)
        : { data: [], error: null };
      if (eventError) throw eventError;
      const eventMap = new Map((events ?? []).map(event => [event.id, event] as const));
      const routineEventIds = new Set(eventIds);

      return [
        ...(practice.data ?? []).map(row => ({ ...row, title: "", eventId: null, live: false, category: "practice" as const, score: Number(row.correct) })),
        ...(live.data ?? [])
          .filter(row => !examMap.get(row.exam_id)?.routine_event_id || !routineEventIds.has(examMap.get(row.exam_id)!.routine_event_id!))
          .map(row => ({ ...row, created_at: row.started_at, subject: examMap.get(row.exam_id)?.subject ?? "", title: examMap.get(row.exam_id)?.title ?? "Live Exam", eventId: null, live: true, category: "live" as const })),
        ...(routine.data ?? []).flatMap(row => {
          const event = eventMap.get(row.routine_event_id);
          if (!event || Number(event.total_marks) <= 0 || row.total_score === null) return [];
          return [{ id: row.id, eventId: row.routine_event_id, created_at: row.submitted_at ?? row.created_at, subject: event.subject_bn, title: `${event.subject_bn} · Step ${event.stage} · Test ${event.sequence_no}`, live: false, category: "routine" as const, score: Number(row.total_score), total: Number(event.total_marks) }];
        }),
      ].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const latestAttempt = attempts[0];
  const totalExams = attempts.length;
  const totalObtained = attempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0);
  const totalPossible = attempts.reduce((sum, a) => sum + (Number(a.total) || 0), 0);
  const average = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;
  const bestScore = totalExams
    ? Math.max(...attempts.map(a => a.total ? Math.round((Number(a.score) / Number(a.total)) * 100) : 0))
    : null;
  const firstName = studentName.split(/\s+/)[0] || "";
  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(value);
  const subjectColors: Record<string, string> = {
    bangla: "#F97316", english: "#1D4ED8", math: "#7C3AED", physics: "#4F46E5",
    chemistry: "#16A34A", biology: "#DB2777", ict: "#0284C7", hmath: "#334155",
  };
  const subjectStats = Object.entries(attempts.reduce<Record<string, { total: number; score: number; count: number }>>((acc, a) => {
    const key = String(a.subject || "").toLowerCase();
    if (!key) return acc;
    const percent = a.total ? (Number(a.score) / Number(a.total)) * 100 : 0;
    acc[key] ??= { total: 0, score: 0, count: 0 };
    acc[key].total += Number(a.total) || 0;
    acc[key].score += percent;
    acc[key].count += 1;
    return acc;
  }, {})).map(([subject, stats]) => ({ subject, average: Math.round(stats.score / stats.count), count: stats.count }));
  const chartValues = [...attempts].slice(0, 8).reverse().map(a => a.total ? Math.max(0, Math.min(100, (Number(a.score) / Number(a.total)) * 100)) : 0);
  const chartPoints = chartValues.map((value, index) => {
    const x = chartValues.length < 2 ? 50 : 8 + (index / (chartValues.length - 1)) * 84;
    const y = 92 - (value / 100) * 76;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="dashboard-page relative min-h-[85vh] overflow-hidden">
      <div className="dashboard-ambient dashboard-ambient-one" aria-hidden="true" />
      <div className="dashboard-ambient dashboard-ambient-two" aria-hidden="true" />
      <div className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-7 sm:px-6 sm:pt-10">
        <section className="dashboard-hero mb-7 grid gap-7 p-6 text-white sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(260px,.72fr)] lg:items-center">
          <div className="relative z-10 min-w-0">
            <div className="dashboard-eyebrow mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[13px] font-bold uppercase tracking-[.12em] text-white/90">
              <Sparkles className="h-4 w-4" /> {t("Student workspace", "শিক্ষার্থী ওয়ার্কস্পেস")}
            </div>
            <h1 className="dashboard-hero-title font-display text-[clamp(28px,4vw,40px)] font-bold leading-tight tracking-[-.02em] text-white">
              {firstName ? t(`Welcome back, ${firstName}`, `স্বাগতম, ${firstName}`) : t("Welcome to your Dashboard", "তোমার ড্যাশবোর্ডে স্বাগতম")}
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-white/88">
              {profileDetails || t("Your personal exam progress, all in one place.", "তোমার পরীক্ষার অগ্রগতি—সব এক জায়গায়।")}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3">
              <Link to="/subjects" search={{ s: undefined }} className="dashboard-hero-link"><BookOpen className="h-4 w-4" />{t("Practice & learn", "অনুশীলন ও শেখা")}<ArrowUpRight className="h-3.5 w-3.5" /></Link>
              <a href="#exam-results" className="dashboard-hero-link"><TrendingUp className="h-4 w-4" />{t("Track your results", "ফলাফল দেখো")}<ArrowUpRight className="h-3.5 w-3.5" /></a>
            </div>
          </div>
          <div className="relative z-10 flex h-full items-center">
            {latestAttempt && !isLoading ? (
              <div className="dashboard-continue w-full rounded-2xl border border-white/20 bg-white/10 p-5 shadow-lg backdrop-blur-xl">
                <div className="flex items-center gap-2 text-sm font-semibold text-white/80"><Target className="h-4 w-4" />{t("Continue where you left off", "আগের অনুশীলন থেকে চালিয়ে যাও")}</div>
                <p className="mt-3 text-lg font-bold text-white">{latestAttempt.category === "routine" ? latestAttempt.title : latestAttempt.live ? latestAttempt.title : subjectName(latestAttempt.subject, lang) + " · Practice"}</p>
                <p className="mt-1 text-sm text-white/75">{new Date(latestAttempt.created_at).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US")}</p>
                {latestAttempt.category === "routine" ? <Link to="/model-test-2027" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-800 transition hover:-translate-y-0.5 hover:bg-blue-50">
                  {t("View last result", "শেষ ফলাফল দেখো")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link> : <Link to="/result" search={{ id: latestAttempt.id, live: latestAttempt.live, timed: false }} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-800 transition hover:-translate-y-0.5 hover:bg-blue-50">
                  {t("View last result", "শেষ ফলাফল দেখো")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>}
              </div>
            ) : (
              <Link to="/subjects" search={{ s: undefined }} className="dashboard-explore-button group inline-flex items-center gap-3 rounded-full bg-white px-5 py-3.5 text-sm font-bold text-blue-800 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-50 text-blue-700"><BookOpen className="h-4 w-4" /></span>
                {t("Explore subjects", "বিষয় বেছে নাও")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
          <div className="dashboard-hero-orbit dashboard-orbit-one" aria-hidden="true" />
          <div className="dashboard-hero-orbit dashboard-orbit-two" aria-hidden="true" />
        </section>

        <section aria-label={t("Results and rankings", "ফলাফল ও মেধাতালিকা")} className="mb-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="text-xl font-extrabold text-slate-900">{t("Results & Performance", "ফলাফল ও পারফরম্যান্স")}</h2><p className="mt-1 text-sm text-slate-600">{t("Open an exam category or view the leaderboard.", "পরীক্ষার ধরন অনুযায়ী ফলাফল ও মেধাতালিকা দেখো।")}</p></div>
            <Link to="/leaderboard" className="text-sm font-bold text-blue-700">{t("View leaderboard", "লিডারবোর্ড দেখো")} <ArrowUpRight className="inline h-4 w-4"/></Link>
          </div>
          <div className="dashboard-feature-grid">
            <Link to="/model-test-2027" className="dashboard-feature-card"><span className="dashboard-feature-icon"><CalendarDays className="h-5 w-5"/></span><span className="min-w-0"><strong>{t("Model Test", "মডেল টেস্ট")}</strong><small>{t("Routine tests and published results", "রুটিন পরীক্ষা ও প্রকাশিত ফলাফল")}</small></span><ArrowRight className="dashboard-feature-arrow h-4 w-4"/></Link>
            <Link to="/exams" className="dashboard-feature-card"><span className="dashboard-feature-icon"><BookOpen className="h-5 w-5"/></span><span className="min-w-0"><strong>{t("Practice Exam", "প্র্যাকটিস পরীক্ষা")}</strong><small>{t("Subject-wise practice history", "বিষয়ভিত্তিক অনুশীলনের ইতিহাস")}</small></span><ArrowRight className="dashboard-feature-arrow h-4 w-4"/></Link>
            <Link to="/live-exams" className="dashboard-feature-card"><span className="dashboard-feature-icon"><ClipboardCheck className="h-5 w-5"/></span><span className="min-w-0"><strong>{t("Live Exam", "লাইভ পরীক্ষা")}</strong><small>{t("Live exam results and review", "লাইভ পরীক্ষার ফলাফল ও রিভিউ")}</small></span><ArrowRight className="dashboard-feature-arrow h-4 w-4"/></Link>
            <Link to="/leaderboard" className="dashboard-feature-card"><span className="dashboard-feature-icon"><Trophy className="h-5 w-5"/></span><span className="min-w-0"><strong>{t("Leaderboard", "লিডারবোর্ড")}</strong><small>{t("Published merit lists by exam", "প্রকাশিত পরীক্ষার মেধাতালিকা")}</small></span><ArrowRight className="dashboard-feature-arrow h-4 w-4"/></Link>
          </div>
        </section>

        <section aria-label={t("Your statistics", "তোমার পরিসংখ্যান")} className="dashboard-stat-grid mb-8 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: t("Exams taken", "সম্পন্ন পরীক্ষা"), value: number(totalExams), caption: t("Completed practice, live and model tests", "সম্পন্ন প্র্যাকটিস, লাইভ ও মডেল টেস্ট"), icon: ClipboardCheck, tone: "blue" },
            { label: t("Average score", "গড় নম্বর"), value: isLoading ? "—" : `${number(average)}%`, caption: totalExams ? t("Across all completed exams", "সব সম্পন্ন পরীক্ষার গড়") : t("Your score average will appear here", "পরীক্ষা দিলে গড় নম্বর দেখা যাবে"), icon: ChartNoAxesCombined, tone: "green" },
            { label: t("Best score", "সর্বোচ্চ নম্বর"), value: isLoading ? "—" : bestScore === null ? "—" : `${number(bestScore)}%`, caption: bestScore === null ? t("Complete an exam to set your best", "সর্বোচ্চ নম্বর পেতে একটি পরীক্ষা দাও") : t("Your highest exam percentage", "তোমার সর্বোচ্চ পরীক্ষার শতাংশ"), icon: Trophy, tone: "amber" },
            { label: t("Total marks", "সর্বমোট নম্বর"), value: isLoading ? "—" : `${number(totalObtained)} / ${number(totalPossible)}`, caption: t("Obtained marks / full marks across included exams", "অন্তর্ভুক্ত পরীক্ষাগুলোর প্রাপ্ত নম্বর / পূর্ণমান"), icon: ChartNoAxesCombined, tone: "blue" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <article key={stat.label} className="dashboard-stat-card">
                <div className="flex items-center justify-between gap-3">
                  <span className="dashboard-stat-label">{stat.label}</span>
                  <span className={`dashboard-stat-icon dashboard-stat-icon-${stat.tone}`}><Icon className="h-5 w-5" /></span>
                </div>
                {isLoading ? <div className="dashboard-skeleton mt-5 h-11 w-28" /> : <div className="dashboard-stat-value mt-4 tabular-nums"><CountUpValue value={stat.value} locale={lang === "bn" ? "bn-BD" : "en-US"} /></div>}
                <p className="dashboard-stat-caption mt-2">{stat.caption}</p>
              </article>
            );
          })}
        </section>

        <section id="exam-results" className="dashboard-results-card scroll-mt-24">
          <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div>
              <div className="flex items-center gap-3">
                <span className="dashboard-results-icon"><CalendarDays className="h-5 w-5" /></span>
                <h2 className="font-display text-[23px] font-bold tracking-tight text-slate-900">{t("Your Exam Results", "তোমার পরীক্ষার ফলাফল")}</h2>
              </div>
              <p className="mt-2 text-sm text-slate-500">{t("A clear history of your learning progress.", "তোমার শেখার অগ্রগতির সংক্ষিপ্ত ইতিহাস।")}</p>
            </div>
            <Link to="/subjects" search={{ s: undefined }} className="dashboard-primary-button">{t("Take an Exam", "পরীক্ষা দাও")}<ArrowUpRight className="h-4 w-4" /></Link>
          </div>
          <div className="p-5 sm:p-7">
            {isLoading ? (
              <div role="status" aria-live="polite" className="space-y-4" aria-label={t("Loading exam results", "ফলাফল লোড হচ্ছে")}>
                <div className="dashboard-skeleton h-24 w-full" />
                <div className="dashboard-skeleton h-12 w-full" />
                {[1,2,3].map(i => <div key={i} className="dashboard-skeleton h-16 w-full" />)}
              </div>
            ) : error ? (
              <div className="dashboard-error-state" role="alert">
                <span className="dashboard-error-icon"><AlertCircle className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-red-900">{t("We couldn’t load your results", "তোমার ফলাফল আনা যায়নি")}</h3>
                  <p className="mt-1 text-sm leading-6 text-red-800">{t("Please check your connection and try again. Your saved exam results have not been changed.", "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো। তোমার সংরক্ষিত ফলাফল পরিবর্তন হয়নি।")}</p>
                </div>
                <button type="button" onClick={() => refetch()} disabled={isFetching} className="dashboard-retry-button"><RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />{t("Try again", "আবার চেষ্টা করো")}</button>
              </div>
            ) : attempts.length === 0 ? (
              <div role="status" className="dashboard-empty-state">
                <span className="dashboard-empty-icon"><GraduationCap className="h-8 w-8" /></span>
                <h3 className="mt-5 text-xl font-bold text-slate-900">{t("No exams yet", "এখনো কোনো পরীক্ষা নেই")}</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-600">{t("Start your first practice and your progress will appear here.", "প্রথম অনুশীলনটি শুরু করো—তোমার অগ্রগতি এখানে দেখা যাবে।")}</p>
                <Link to="/subjects" search={{ s: undefined }} className="dashboard-primary-button mt-5">{t("Start practicing", "অনুশীলন শুরু করো")}<ArrowRight className="h-4 w-4" /></Link>
              </div>
            ) : (
              <div className="space-y-8">
                {chartValues.length >= 2 && (
                  <div className="dashboard-chart-wrap">
                    <div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-bold text-slate-800">{t("Score trend", "নম্বরের অগ্রগতি")}</h3><span className="text-xs text-slate-500">{t("Latest", "সর্বশেষ")} {number(chartValues.length)} {t("exams", "টি পরীক্ষা")}</span></div>
                    <svg viewBox="0 0 100 100" role="img" aria-label={t("Recent exam score trend", "সাম্প্রতিক পরীক্ষার নম্বরের অগ্রগতি")} className="dashboard-score-chart">
                      <defs><linearGradient id="dashboard-chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#3B82F6" stopOpacity=".22" /><stop offset="100%" stopColor="#3B82F6" stopOpacity="0" /></linearGradient></defs>
                      {[16,54,92].map(y => <line key={y} x1="8" x2="92" y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="1.5 2" />)}
                      <polygon points={`8,96 ${chartPoints} 92,96`} fill="url(#dashboard-chart-fill)" />
                      <polyline points={chartPoints} fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                      {chartValues.map((value,index) => { const x=chartValues.length<2?50:8+(index/(chartValues.length-1))*84; const y=92-(value/100)*76; return <circle key={index} cx={x} cy={y} r="1.8" fill="#fff" stroke="#2563EB" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />; })}
                    </svg>
                  </div>
                )}
                {subjectStats.length > 0 && (
                  <div>
                    <h3 className="mb-4 text-sm font-bold text-slate-800">{t("Subject progress", "বিষয়ভিত্তিক অগ্রগতি")}</h3>
                    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                      {subjectStats.map(item => <div key={item.subject}>
                        <div className="mb-2 flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-slate-700">{subjectName(item.subject,lang)}</span><span className="tabular-nums text-xs font-bold text-slate-500">{number(item.average)}%</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(0,Math.min(100,item.average))}%`, backgroundColor: subjectColors[item.subject] || "#2563EB" }} /></div>
                      </div>)}
                    </div>
                  </div>
                )}
                <div className="dashboard-history-table overflow-hidden rounded-2xl border border-slate-200">
                  <div role="region" aria-label={t("Scrollable recent exam history", "সাম্প্রতিক পরীক্ষার তালিকা স্ক্রল করুন")} tabIndex={0} className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    <table aria-label={t("Recent exam history","সাম্প্রতিক পরীক্ষার ইতিহাস")} className="w-full min-w-[680px] border-collapse text-left">
                      <thead className="dashboard-history-head sticky top-0 z-10 bg-slate-50">
                        <tr>{[t("Date","তারিখ"),t("Exam / Chapter","পরীক্ষা / অধ্যায়"),t("Subject","বিষয়"),t("Score","নম্বর"),t("","")].map((heading,index)=><th key={index} scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-500">{heading || t("Action","কাজ")}</th>)}</tr>
                      </thead>
                      <tbody>
                        {attempts.map(a => {
                          const percent = a.total ? Math.round((Number(a.score) / Number(a.total)) * 100) : 0;
                          const scoreTone = percent >= 70 ? "good" : percent >= 40 ? "warn" : "bad";
                          const subjectKey = String(a.subject || "").toLowerCase();
                          return <tr key={a.id} className="dashboard-history-row border-t border-slate-100 transition-colors hover:bg-[#F1F5FF]">
                            <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">{new Date(a.created_at).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US",{day:"numeric",month:"short",year:"numeric"})}</td>
                            <td className="max-w-[240px] px-4 py-4 text-sm font-semibold text-slate-800">{a.title || (a.live ? t("Live Exam","লাইভ পরীক্ষা") : t("Practice MCQ","অনুশীলন MCQ"))}</td>
                            <td className="px-4 py-4"><span className="dashboard-subject-badge" style={{ color: subjectColors[subjectKey] || "#1D4ED8", backgroundColor: `${subjectColors[subjectKey] || "#1D4ED8"}14` }}>{subjectName(a.subject,lang)}</span></td>
                            <td className="px-4 py-4"><span className={`dashboard-score-pill dashboard-score-${scoreTone} tabular-nums`}>{number(percent)}%</span><span className="ml-2 whitespace-nowrap text-xs text-slate-500">{number(Number(a.score)||0)}/{number(Number(a.total)||0)}</span></td>
                            <td className="px-4 py-4 text-right">{a.category === "routine" ? <Link to="/model-test-exam/$eventId" params={{ eventId: a.eventId ?? "" }} search={{ batch: profile["batch"] === "boys" ? "boys" : "girls" }} className="dashboard-review-link">{t("Full report","বিস্তারিত রিপোর্ট")}<ArrowUpRight className="h-3.5 w-3.5" /></Link> : <Link to="/result" search={{ id:a.id, live:a.live, timed: false }} className="dashboard-review-link">{t("Review","দেখো")}<ArrowUpRight className="h-3.5 w-3.5" /></Link>}</td>
                          </tr>;
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
        <p className="mt-6 text-center text-xs text-slate-500">{t("Keep practicing consistently. Every completed exam helps you see your progress.", "নিয়মিত অনুশীলন করো। প্রতিটি পরীক্ষা তোমার অগ্রগতি বুঝতে সাহায্য করবে।")}</p>
      </div>
    </div>
  );
}