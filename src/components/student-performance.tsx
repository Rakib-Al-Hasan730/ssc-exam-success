import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileBarChart,
  GraduationCap,
  ListChecks,
  Radio,
  RefreshCw,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useCentralMerit, useStudentPerformance } from "@/hooks/use-student-performance";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import {
  buildScoreBreakdown,
  filterAttemptsByRange,
  percentageFor,
  summarizePerformance,
  type PerformanceAttempt,
  type PerformanceCategory,
  type PerformanceRange,
  type ReportTarget,
} from "@/lib/student-performance";
import { PageTitle, btnLight } from "@/components/site-shell";

function number(value: number, lang: string, maximumFractionDigits = 2) {
  return new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits }).format(value);
}

function percent(value: number | null, lang: string) {
  return value === null ? "—" : `${number(value, lang, 1)}%`;
}

function reportTarget(attempt: PerformanceAttempt): ReportTarget {
  return attempt.report;
}

export function AttemptReportLink({ attempt, children, className = "performance-report-link" }: {
  attempt: PerformanceAttempt;
  children?: ReactNode;
  className?: string;
}) {
  const { t } = useLang();
  const target = reportTarget(attempt);
  const label = children ?? <>{t("Detailed report", "বিস্তারিত রিপোর্ট")}<ArrowUpRight aria-hidden="true" /></>;
  if (target.kind === "model") {
    return <Link to="/model-test-exam/$eventId" params={{ eventId: target.eventId }} search={{ batch: target.batch }} className={className}>{label}</Link>;
  }
  if (target.kind === "live") {
    return <Link to="/result" search={{ id: target.attemptId, live: true, timed: false }} className={className}>{label}</Link>;
  }
  return <Link to="/result" search={{ id: target.attemptId, live: false, timed: target.timed }} className={className}>{label}</Link>;
}

export function ResultsDestinationCards() {
  const { t } = useLang();
  const destinations = [
    {
      to: "/results/model-test" as const,
      tone: "model",
      icon: CalendarDays,
      title: t("Model Test", "মডেল টেস্ট"),
      description: t("Graded results, pending evaluation and answer review", "মূল্যায়িত ফলাফল, অপেক্ষমাণ মূল্যায়ন ও উত্তর রিভিউ"),
    },
    {
      to: "/results/practice" as const,
      tone: "practice",
      icon: BookOpen,
      title: t("Practice Exam", "প্র্যাকটিস পরীক্ষা"),
      description: t("Every practice score and question-by-question report", "প্রতিটি অনুশীলনের নম্বর ও প্রশ্নভিত্তিক রিপোর্ট"),
    },
    {
      to: "/results/live" as const,
      tone: "live",
      icon: Radio,
      title: t("Live Exam", "লাইভ পরীক্ষা"),
      description: t("Submitted scores, answer review and publication status", "জমা দেওয়া নম্বর, উত্তর রিভিউ ও প্রকাশের অবস্থা"),
    },
    {
      to: "/results/overall" as const,
      tone: "overall",
      icon: BarChart3,
      title: t("Overall Performance", "সামগ্রিক পারফরম্যান্স"),
      description: t("Weighted totals, subject analysis and progress trend", "পূর্ণমানভিত্তিক মোট নম্বর, বিষয় বিশ্লেষণ ও অগ্রগতি"),
      search: { range: "all" as const },
    },
  ];
  return <div className="dashboard-feature-grid" aria-label={t("Performance reports", "পারফরম্যান্স রিপোর্ট")}>
    {destinations.map(destination => {
      const Icon = destination.icon;
      return <Link key={destination.to} to={destination.to} search={"search" in destination ? destination.search : {}} className={`dashboard-feature-card performance-destination-card performance-destination-${destination.tone}`}>
        <span className="dashboard-feature-icon"><Icon aria-hidden="true" /></span>
        <span className="min-w-0"><strong>{destination.title}</strong><small>{destination.description}</small></span>
        <ArrowRight className="dashboard-feature-arrow" aria-hidden="true" />
      </Link>;
    })}
  </div>;
}

export function OverviewStats({ attempts, isLoading = false }: { attempts: PerformanceAttempt[]; isLoading?: boolean }) {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const merit = useCentralMerit(user?.id);
  const summary = summarizePerformance(attempts);
  const myMerit = merit.data?.find(entry => entry.is_me);
  const stats = [
    {
      label: t("Completed exams", "সম্পন্ন পরীক্ষা"),
      value: number(summary.completedCount, lang, 0),
      caption: summary.pendingCount
        ? `${number(summary.pendingCount, lang, 0)} ${t("awaiting evaluation", "টি মূল্যায়নের অপেক্ষায়")}`
        : t("Practice, live and model tests", "প্র্যাকটিস, লাইভ ও মডেল টেস্ট"),
      icon: ClipboardCheck,
      tone: "blue",
    },
    {
      label: t("Total full marks", "সর্বমোট পূর্ণমান"),
      value: summary.fullMarks ? number(summary.fullMarks, lang) : "—",
      caption: t("Only results with recorded full marks", "শুধু সংরক্ষিত পূর্ণমানসহ ফলাফল"),
      icon: ListChecks,
      tone: "teal",
    },
    {
      label: t("Total obtained marks", "সর্বমোট প্রাপ্ত নম্বর"),
      value: summary.fullMarks ? number(summary.obtainedMarks, lang) : "—",
      caption: t("Pending evaluations are not included", "অপেক্ষমাণ মূল্যায়ন অন্তর্ভুক্ত নয়"),
      icon: CheckCircle2,
      tone: "green",
    },
    {
      label: t("Weighted overall", "পূর্ণমানভিত্তিক সামগ্রিক"),
      value: percent(summary.weightedPercentage, lang),
      caption: t("Obtained marks ÷ recorded full marks", "প্রাপ্ত নম্বর ÷ সংরক্ষিত পূর্ণমান"),
      icon: Target,
      tone: "violet",
    },
    {
      label: t("Best score", "সর্বোচ্চ নম্বর"),
      value: percent(summary.bestPercentage, lang),
      caption: t("Highest percentage in a completed result", "সম্পন্ন ফলাফলের সর্বোচ্চ শতাংশ"),
      icon: TrendingUp,
      tone: "amber",
    },
    {
      label: t("Central Merit", "কেন্দ্রীয় মেধাতালিকা"),
      value: merit.isLoading ? "…" : merit.error ? t("Unavailable", "পাওয়া যায়নি") : myMerit ? `#${number(myMerit.rank, lang, 0)}` : t("Not ranked", "স্থান নেই"),
      caption: merit.error
        ? t("Rank could not be loaded", "মেধাস্থান লোড করা যায়নি")
        : myMerit
          ? `${percent(myMerit.percentage, lang)} · ${number(myMerit.exam_count, lang, 0)} ${t("published exams", "টি প্রকাশিত পরীক্ষা")}`
          : t("Eligible published results only", "শুধু উপযুক্ত প্রকাশিত ফলাফল"),
      icon: Trophy,
      tone: "merit",
    },
  ];
  return <section aria-label={t("Student performance overview", "শিক্ষার্থীর পারফরম্যান্স সারসংক্ষেপ")} className="performance-overview-grid">
    {stats.map(stat => {
      const Icon = stat.icon;
      return <article key={stat.label} className={`performance-stat-card performance-stat-${stat.tone}`}>
        <div className="performance-stat-heading"><span>{stat.label}</span><span className="performance-stat-icon"><Icon aria-hidden="true" /></span></div>
        {isLoading ? <div className="performance-skeleton performance-stat-skeleton" /> : <strong className="performance-stat-value">{stat.value}</strong>}
        <p>{stat.caption}</p>
      </article>;
    })}
  </section>;
}

export function PerformanceLoading({ label }: { label?: string }) {
  const { t } = useLang();
  return <div role="status" aria-live="polite" aria-label={label ?? t("Loading performance reports", "পারফরম্যান্স রিপোর্ট লোড হচ্ছে")} className="performance-loading">
    <div className="performance-skeleton h-8 w-56" />
    <div className="performance-skeleton h-32 w-full" />
    <div className="performance-skeleton h-32 w-full" />
    <span className="sr-only">{label ?? t("Loading performance reports", "পারফরম্যান্স রিপোর্ট লোড হচ্ছে")}</span>
  </div>;
}

export function PerformanceError({ message, retry, busy }: { message: string; retry: () => void; busy: boolean }) {
  const { t } = useLang();
  return <div role="alert" className="performance-error-state">
    <AlertCircle aria-hidden="true" />
    <div><h2>{t("We couldn’t load your results", "তোমার ফলাফল আনা যায়নি")}</h2><p>{t("Your saved exam records have not been changed. Check your connection and try again.", "তোমার সংরক্ষিত পরীক্ষার তথ্য পরিবর্তন হয়নি। সংযোগ দেখে আবার চেষ্টা করো।")}</p><p className="performance-error-detail">{message}</p></div>
    <button type="button" onClick={retry} disabled={busy} className="performance-retry-button"><RefreshCw className={busy ? "animate-spin" : ""} aria-hidden="true" />{t("Try again", "আবার চেষ্টা করো")}</button>
  </div>;
}

export function PerformanceEmpty({ category }: { category?: PerformanceCategory }) {
  const { t } = useLang();
  const label = category === "model" ? t("No model-test submissions yet", "এখনো মডেল টেস্ট জমা দাওনি")
    : category === "live" ? t("No submitted live exams yet", "এখনো লাইভ পরীক্ষা জমা দাওনি")
      : category === "practice" ? t("No practice results yet", "এখনো প্র্যাকটিস ফলাফল নেই")
        : t("No completed exams yet", "এখনো কোনো পরীক্ষা সম্পন্ন করোনি");
  return <div role="status" className="performance-empty-state">
    <GraduationCap aria-hidden="true" />
    <h2>{label}</h2>
    <p>{t("Your saved results and detailed reports will appear here after you finish an exam.", "পরীক্ষা শেষ করলে তোমার সংরক্ষিত ফলাফল ও বিস্তারিত রিপোর্ট এখানে দেখা যাবে।")}</p>
    <Link to="/dashboard" className={btnLight}><ArrowLeft aria-hidden="true" />{t("Back to Results", "ফলাফলে ফিরে যাও")}</Link>
  </div>;
}

function attemptStatus(attempt: PerformanceAttempt, t: (en: string, bn: string) => string) {
  if (attempt.grading === "pending") return t("Pending evaluation", "মূল্যায়নের অপেক্ষায়");
  if (attempt.category === "model") return attempt.isPublished ? t("Graded · Published", "মূল্যায়িত · প্রকাশিত") : t("Graded", "মূল্যায়িত");
  if (attempt.category === "live") return attempt.isPublished ? t("Submitted · Result published", "জমা হয়েছে · ফলাফল প্রকাশিত") : t("Submitted · Merit pending", "জমা হয়েছে · মেধাতালিকা অপেক্ষমাণ");
  return t("Completed", "সম্পন্ন");
}

export function AttemptHistory({ attempts, title, limit }: { attempts: PerformanceAttempt[]; title?: string; limit?: number }) {
  const { t, lang } = useLang();
  const visible = typeof limit === "number" ? attempts.slice(0, limit) : attempts;
  return <section className="performance-history-section" aria-label={title ?? t("Exam report history", "পরীক্ষার রিপোর্ট ইতিহাস")}>
    <div className="performance-section-heading">
      <div><h2>{title ?? t("Exam report history", "পরীক্ষার রিপোর্ট ইতিহাস")}</h2><p>{t("Open the saved report for any completed exam.", "যেকোনো সম্পন্ন পরীক্ষার সংরক্ষিত রিপোর্ট খুলো।")}</p></div>
      <span>{number(visible.length, lang, 0)} {t("reports", "টি রিপোর্ট")}</span>
    </div>
    <div className="performance-history-list">
      {visible.map(attempt => {
        const percentage = percentageFor(attempt);
        return <article key={`${attempt.category}-${attempt.id}`} className={`performance-history-card performance-history-${attempt.category}`}>
          <div className="performance-history-main">
            <div className="performance-history-title-row"><span className="performance-category-icon">{attempt.category === "model" ? <CalendarDays aria-hidden="true" /> : attempt.category === "live" ? <Radio aria-hidden="true" /> : <BookOpen aria-hidden="true" />}</span><div><h3>{attempt.title}</h3><p>{attempt.subject ? subjectName(attempt.subject, lang) : t("Subject unavailable", "বিষয়ের তথ্য নেই")}{attempt.chapterTitle ? ` · ${attempt.chapterTitle}` : ""}</p></div></div>
            <div className="performance-history-meta"><span><Clock3 aria-hidden="true" />{new Date(attempt.date).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { day: "numeric", month: "short", year: "numeric" })}</span><span className={`performance-status performance-status-${attempt.grading}`}>{attemptStatus(attempt, t)}</span></div>
          </div>
          <div className="performance-history-score">
            {attempt.grading === "pending" ? <strong>—</strong> : <strong>{attempt.score === null ? "—" : number(attempt.score, lang)}<small>{attempt.fullMarks === null ? "" : ` / ${number(attempt.fullMarks, lang)}`}</small></strong>}
            <span>{attempt.grading === "pending" ? t("Score pending", "নম্বর অপেক্ষমাণ") : percent(percentage, lang)}</span>
          </div>
          <AttemptReportLink attempt={attempt} />
        </article>;
      })}
    </div>
  </section>;
}

const categoryContent: Record<PerformanceCategory, { title: [string, string]; subtitle: [string, string]; note: [string, string] }> = {
  model: {
    title: ["Model Test Reports", "মডেল টেস্ট রিপোর্ট"],
    subtitle: ["Your graded model tests and submitted papers awaiting evaluation.", "তোমার মূল্যায়িত মডেল টেস্ট ও মূল্যায়নের অপেক্ষায় থাকা উত্তরপত্র।"],
    note: ["One report per routine event. Pending submissions do not affect mark totals or percentages.", "প্রতিটি রুটিন ইভেন্টের একটি রিপোর্ট। অপেক্ষমাণ উত্তরপত্র নম্বর ও শতাংশে যুক্ত হয় না।"],
  },
  practice: {
    title: ["Practice Exam Reports", "প্র্যাকটিস পরীক্ষার রিপোর্ট"],
    subtitle: ["Every saved practice attempt with its own answer review.", "প্রতিটি সংরক্ষিত অনুশীলন ও তার নিজের উত্তর রিভিউ।"],
    note: ["Practice full marks are the stored question total, with one mark available per question.", "প্র্যাকটিসের পূর্ণমান হলো সংরক্ষিত প্রশ্নসংখ্যা; প্রতিটি প্রশ্নের জন্য ১ নম্বর।"],
  },
  live: {
    title: ["Live Exam Reports", "লাইভ পরীক্ষার রিপোর্ট"],
    subtitle: ["Your submitted live-exam scores and answer reviews.", "তোমার জমা দেওয়া লাইভ পরীক্ষার নম্বর ও উত্তর রিভিউ।"],
    note: ["Your own submitted score stays available even when the public merit list is still pending.", "প্রকাশ্য মেধাতালিকা অপেক্ষমাণ থাকলেও তোমার নিজের জমা দেওয়া ফলাফল দেখা যায়।"],
  },
};

export function CategoryReportPage({ category }: { category: PerformanceCategory }) {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const query = useStudentPerformance(user?.id);
  const attempts = (query.data ?? []).filter(attempt => attempt.category === category);
  const summary = summarizePerformance(attempts);
  const content = categoryContent[category];
  return <>
    <PageTitle title={t(...content.title)} sub={t(...content.subtitle)} />
    <main className="performance-page mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="performance-page-nav"><Link to="/dashboard"><ArrowLeft aria-hidden="true" />{t("Results center", "ফলাফল কেন্দ্র")}</Link><Link to="/leaderboard"><Trophy aria-hidden="true" />{t("Central Merit", "কেন্দ্রীয় মেধাতালিকা")}</Link></div>
      {query.isLoading ? <PerformanceLoading /> : query.error ? <PerformanceError message={query.error.message} retry={() => void query.refetch()} busy={query.isFetching} /> : attempts.length === 0 ? <PerformanceEmpty category={category} /> : <>
        <section className={`performance-category-hero performance-category-${category}`}>
          <div><span>{t("Your saved history", "তোমার সংরক্ষিত ইতিহাস")}</span><h2>{t(content.title[0], content.title[1])}</h2><p>{t(...content.note)}</p></div>
          <dl><div><dt>{t("Completed", "সম্পন্ন")}</dt><dd>{number(summary.completedCount, lang, 0)}</dd></div><div><dt>{t("Pending", "অপেক্ষমাণ")}</dt><dd>{number(summary.pendingCount, lang, 0)}</dd></div><div><dt>{t("Weighted score", "পূর্ণমানভিত্তিক নম্বর")}</dt><dd>{percent(summary.weightedPercentage, lang)}</dd></div></dl>
        </section>
        <AttemptHistory attempts={attempts} title={t(content.title[0], content.title[1])} />
      </>}
    </main>
  </>;
}

function DateRangeFilter({ range }: { range: PerformanceRange }) {
  const { t } = useLang();
  const options: { value: PerformanceRange; label: string }[] = [
    { value: "all", label: t("All time", "সব সময়") },
    { value: "30", label: t("30 days", "৩০ দিন") },
    { value: "90", label: t("90 days", "৯০ দিন") },
    { value: "365", label: t("1 year", "১ বছর") },
  ];
  return <nav className="performance-range-filter" aria-label={t("Report date range", "রিপোর্টের সময়সীমা")}>
    {options.map(option => <Link key={option.value} to="/results/overall" search={{ range: option.value }} aria-current={range === option.value ? "page" : undefined}>{option.label}</Link>)}
  </nav>;
}

function ScoreTrend({ attempts }: { attempts: PerformanceAttempt[] }) {
  const { t, lang } = useLang();
  const scored = attempts.filter(attempt => percentageFor(attempt) !== null).slice(0, 12).reverse();
  const values = scored.map(attempt => percentageFor(attempt) ?? 0);
  const points = values.map((value, index) => ({
    x: values.length === 1 ? 320 : 52 + (index / Math.max(1, values.length - 1)) * 536,
    y: 188 - Math.max(0, Math.min(100, value)) * 1.42,
    value,
    attempt: scored[index]!,
  }));
  const path = points.map(point => `${point.x},${point.y}`).join(" ");
  return <section className="performance-panel performance-chart-panel">
    <div className="performance-section-heading"><div><h2>{t("Chronological progress", "সময়ানুযায়ী অগ্রগতি")}</h2><p>{t("Latest scored exams, oldest to newest", "সাম্প্রতিক নম্বরসহ পরীক্ষা, পুরোনো থেকে নতুন")}</p></div><TrendingUp aria-hidden="true" /></div>
    {points.length === 0 ? <p role="status" className="performance-inline-empty">{t("No scored results are available in this date range.", "এই সময়সীমায় নম্বরসহ ফলাফল নেই।")}</p> : <>
      <svg className="performance-score-chart" viewBox="0 0 640 230" role="img" aria-label={t("Exam percentage over time", "সময় অনুযায়ী পরীক্ষার শতাংশ")}>
        <defs><linearGradient id="performance-chart-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--performance-chart)" stopOpacity=".25" /><stop offset="100%" stopColor="var(--performance-chart)" stopOpacity="0" /></linearGradient></defs>
        {[46, 117, 188].map(y => <line key={y} x1="52" x2="588" y1={y} y2={y} className="performance-chart-grid" />)}
        <text x="42" y="50" textAnchor="end">100%</text><text x="42" y="121" textAnchor="end">50%</text><text x="42" y="192" textAnchor="end">0%</text>
        {points.length > 1 && <polygon points={`52,188 ${path} 588,188`} fill="url(#performance-chart-area)" />}
        {points.length > 1 && <polyline points={path} className="performance-chart-line" />}
        {points.map(point => <g key={`${point.attempt.category}-${point.attempt.id}`}><circle cx={point.x} cy={point.y} r="6" className="performance-chart-point"><title>{`${point.attempt.title}: ${number(point.value, lang, 1)}% · ${new Date(point.attempt.date).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US")}`}</title></circle><text x={point.x} y="216" textAnchor="middle" className="performance-chart-date">{new Date(point.attempt.date).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { day: "numeric", month: "short" })}</text></g>)}
      </svg>
      <ol className="sr-only">{points.map(point => <li key={point.attempt.id}>{point.attempt.title}: {number(point.value, lang, 1)}%</li>)}</ol>
    </>}
  </section>;
}

function SubjectAnalysis({ attempts }: { attempts: PerformanceAttempt[] }) {
  const { t, lang } = useLang();
  const subjects = buildScoreBreakdown(attempts, attempt => attempt.subject || null);
  const improvements = [...subjects].sort((a, b) => a.percentage - b.percentage);
  const renderRows = (rows: typeof subjects) => <div className="performance-analysis-list">{rows.map(row => <div key={row.key} className="performance-analysis-row"><div><span>{subjectName(row.key, lang)}</span><strong>{percent(row.percentage, lang)}</strong></div><div className="performance-progress" role="progressbar" aria-label={subjectName(row.key, lang)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(row.percentage)}><span style={{ width: `${Math.max(0, Math.min(100, row.percentage))}%` }} /></div><p>{number(row.obtainedMarks, lang)} / {number(row.fullMarks, lang)} · {number(row.count, lang, 0)} {t("exams", "টি পরীক্ষা")}</p></div>)}</div>;
  return <section className="performance-panel">
    <div className="performance-section-heading"><div><h2>{t("Subject-wise analysis", "বিষয়ভিত্তিক বিশ্লেষণ")}</h2><p>{t("Weighted by recorded marks, not an average of percentages", "শতাংশের গড় নয়, সংরক্ষিত পূর্ণমান অনুযায়ী")}</p></div><BarChart3 aria-hidden="true" /></div>
    {subjects.length === 0 ? <p role="status" className="performance-inline-empty">{t("Subject analysis needs at least one scored result with full marks.", "বিষয় বিশ্লেষণের জন্য পূর্ণমানসহ অন্তত একটি ফলাফল প্রয়োজন।")}</p> : <div className="performance-analysis-columns"><div><h3>{t("Strengths", "ভালো দিক")}</h3>{renderRows(subjects.slice(0, 3))}</div><div><h3>{t("Areas to improve", "উন্নতির ক্ষেত্র")}</h3>{subjects.length > 1 ? renderRows(improvements.slice(0, 3)) : <p className="performance-inline-empty">{t("Complete another subject for a comparison.", "তুলনা করতে আরেকটি বিষয়ে পরীক্ষা দাও।")}</p>}</div></div>}
  </section>;
}

function ChapterAnalysis({ attempts }: { attempts: PerformanceAttempt[] }) {
  const { t, lang } = useLang();
  const chapters = buildScoreBreakdown(attempts, attempt => attempt.category === "practice" ? attempt.chapterId : null);
  if (!chapters.length) return <section className="performance-panel"><div className="performance-section-heading"><div><h2>{t("Chapter insights", "অধ্যায়ভিত্তিক বিশ্লেষণ")}</h2><p>{t("Only practice attempts with a saved chapter ID are eligible", "শুধু সংরক্ষিত অধ্যায় আইডিসহ প্র্যাকটিস ফলাফল")}</p></div><BookOpen aria-hidden="true" /></div><p role="status" className="performance-inline-empty">{t("No reliable chapter-level data is available yet.", "এখনো নির্ভরযোগ্য অধ্যায়ভিত্তিক তথ্য নেই।")}</p></section>;
  return <section className="performance-panel"><div className="performance-section-heading"><div><h2>{t("Practice chapter insights", "প্র্যাকটিস অধ্যায় বিশ্লেষণ")}</h2><p>{t("Based only on chapter-linked practice attempts", "শুধু অধ্যায়সহ প্র্যাকটিস ফলাফলের ভিত্তিতে")}</p></div><BookOpen aria-hidden="true" /></div><div className="performance-analysis-list">{chapters.map(row => { const source = attempts.find(attempt => attempt.chapterId === row.key); return <div key={row.key} className="performance-analysis-row"><div><span>{source?.chapterTitle ?? row.key}</span><strong>{percent(row.percentage, lang)}</strong></div><div className="performance-progress" role="progressbar" aria-label={source?.chapterTitle ?? row.key} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(row.percentage)}><span style={{ width: `${Math.max(0, Math.min(100, row.percentage))}%` }} /></div><p>{number(row.obtainedMarks, lang)} / {number(row.fullMarks, lang)} · {number(row.count, lang, 0)} {t("practice exams", "টি প্র্যাকটিস")}</p></div>; })}</div></section>;
}

function TypeBreakdown({ attempts }: { attempts: PerformanceAttempt[] }) {
  const { t, lang } = useLang();
  const types: { category: PerformanceCategory; label: string; icon: typeof BookOpen }[] = [
    { category: "model", label: t("Model Test", "মডেল টেস্ট"), icon: CalendarDays },
    { category: "practice", label: t("Practice Exam", "প্র্যাকটিস পরীক্ষা"), icon: BookOpen },
    { category: "live", label: t("Live Exam", "লাইভ পরীক্ষা"), icon: Radio },
  ];
  return <section className="performance-panel"><div className="performance-section-heading"><div><h2>{t("Exam type breakdown", "পরীক্ষার ধরনভিত্তিক বিশ্লেষণ")}</h2><p>{t("Completed counts and scored marks by category", "ধরন অনুযায়ী সম্পন্ন সংখ্যা ও নম্বর")}</p></div><FileBarChart aria-hidden="true" /></div><div className="performance-type-grid">{types.map(type => { const rows = attempts.filter(attempt => attempt.category === type.category); const summary = summarizePerformance(rows); const Icon = type.icon; return <article key={type.category} className={`performance-type-card performance-type-${type.category}`}><Icon aria-hidden="true" /><h3>{type.label}</h3><strong>{number(summary.completedCount, lang, 0)}</strong><p>{t("completed", "সম্পন্ন")} · {number(summary.pendingCount, lang, 0)} {t("pending", "অপেক্ষমাণ")}</p><span>{summary.fullMarks ? `${number(summary.obtainedMarks, lang)} / ${number(summary.fullMarks, lang)} · ${percent(summary.weightedPercentage, lang)}` : t("No scored marks yet", "এখনো নম্বর নেই")}</span></article>; })}</div></section>;
}

export function OverallPerformancePage({ range }: { range: PerformanceRange }) {
  const { t } = useLang();
  const { user } = useAuth();
  const query = useStudentPerformance(user?.id);
  const allAttempts = query.data ?? [];
  const attempts = filterAttemptsByRange(allAttempts, range);
  return <>
    <PageTitle title={t("Overall Performance & Analysis", "সামগ্রিক পারফরম্যান্স ও বিশ্লেষণ")} sub={t("Accurate totals and trends from your own saved exam records.", "তোমার নিজের সংরক্ষিত পরীক্ষার তথ্য থেকে সঠিক মোট নম্বর ও অগ্রগতি।")} />
    <main className="performance-page mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
      <div className="performance-page-nav"><Link to="/dashboard"><ArrowLeft aria-hidden="true" />{t("Results center", "ফলাফল কেন্দ্র")}</Link><Link to="/leaderboard"><Trophy aria-hidden="true" />{t("Central Merit", "কেন্দ্রীয় মেধাতালিকা")}</Link></div>
      {query.isLoading ? <PerformanceLoading /> : query.error ? <PerformanceError message={query.error.message} retry={() => void query.refetch()} busy={query.isFetching} /> : allAttempts.length === 0 ? <PerformanceEmpty /> : <>
        <DateRangeFilter range={range} />
        {attempts.length === 0 ? <PerformanceEmpty /> : <>
          <OverviewStats attempts={attempts} />
          <p className="performance-data-note">{t("Practice contributes its stored question points (one mark per question). Pending model tests remain visible but are excluded from marks and percentages.", "প্র্যাকটিসে সংরক্ষিত প্রশ্নপ্রতি ১ নম্বর ধরা হয়েছে। অপেক্ষমাণ মডেল টেস্ট দেখানো হলেও নম্বর ও শতাংশে যুক্ত হয়নি।")}</p>
          <div className="performance-analysis-grid"><ScoreTrend attempts={attempts} /><TypeBreakdown attempts={attempts} /></div>
          <SubjectAnalysis attempts={attempts} />
          <ChapterAnalysis attempts={attempts} />
          <AttemptHistory attempts={attempts} title={t("Reports in this period", "এই সময়সীমার রিপোর্ট")} limit={8} />
        </>}
      </>}
    </main>
  </>;
}


export function DashboardPerformanceSummary() {
  const { user } = useAuth();
  const { t } = useLang();
  const performance = useStudentPerformance(user?.id);
  if (performance.isLoading) return <PerformanceLoading />;
  if (performance.error) return <PerformanceError message={performance.error instanceof Error ? performance.error.message : String(performance.error)} retry={() => void performance.refetch()} busy={performance.isFetching} />;
  return <div className="mt-6 space-y-4"><OverviewStats attempts={performance.data ?? []} /><div className="flex justify-end"><Link to="/results/overall" search={{ range: "all" }} className="performance-report-link">{t("Open complete analysis", "সম্পূর্ণ বিশ্লেষণ দেখো")}<ArrowUpRight aria-hidden="true" /></Link></div></div>;
}
