import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowRight, BarChart3, BookOpen, CalendarDays, CheckCircle2, Clock3, Download,
  GraduationCap, Radio, Sparkles, Target, Trophy, TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { subjectName } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { meta } from "@/components/site-shell";

function ResultsRouteView() {
  const { pathname } = useLocation();
  // Keep the Results landing page at /results and render nested reports at /results/:category.
  if (pathname !== "/results" && pathname !== "/results/") return <Outlet />;
  return <RequireAuth><ResultsCenter /></RequireAuth>;
}

export const Route = createFileRoute("/results")({
  head: () => meta("Student Performance Center", "Your model test, practice and live exam results."),
  component: ResultsRouteView,
});

type ExamKind = "all" | "model" | "practice" | "live";
type ResultRow = {
  id: string; kind: Exclude<ExamKind, "all">; subject: string; title: string;
  date: string; score: number | null; total: number; status: "graded" | "pending";
  href: string; live?: boolean;
};
type RoutineAttemptRow = { id:string; routine_event_id:string; status:string; total_score:number|string|null; submitted_at:string|null; created_at:string; };
type RoutineEventRow = { id:string; subject:string|null; subject_bn:string|null; total_marks:number|string|null; stage:number|null; sequence_no:number|null; set_no:number|null; set_label:string|null; };
type LiveExamRow = { id:string; title:string|null; subject:string|null; routine_event_id:string|null; show_result:boolean|null; };


function ResultsCenter() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [kind, setKind] = useState<ExamKind>("all");
  const [period, setPeriod] = useState<"30" | "90" | "all">("all");

  const query = useQuery({
    queryKey: ["student-performance-center", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      // The generated Supabase types do not yet include the routine-system tables.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- scoped to these existing tables only.
      const db = supabase as any;
      const [practiceQ, liveQ, routineQ] = await Promise.all([
        supabase.from("exam_attempts")
          .select("id, subject, correct, total, created_at, attempt_type, chapter_id, duration_seconds")
          .eq("user_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("live_exam_attempts")
          .select("id, exam_id, score, total, correct, started_at, submitted_at")
          .eq("user_id", user!.id).not("submitted_at", "is", null)
          .order("started_at", { ascending: false }),
        db.from("routine_exam_attempts")
          .select("id, routine_event_id, status, mcq_score, written_score, total_score, started_at, submitted_at, graded_at, created_at, batch")
          .eq("user_id", user!.id).in("status", ["submitted", "graded"])
          .order("created_at", { ascending: false }),
      ]);
      if (practiceQ.error) throw practiceQ.error;
      if (liveQ.error) throw liveQ.error;
      if (routineQ.error) throw routineQ.error;

      const routineAttempts = (routineQ.data ?? []) as RoutineAttemptRow[];
      const eventIds = [...new Set(routineAttempts.map(row => row.routine_event_id))];
      const examIds = [...new Set((liveQ.data ?? []).map(row => row.exam_id))];
      const [eventsQ, examsQ] = await Promise.all([
        eventIds.length
          ? db.from("routine_events").select("id, subject, subject_bn, total_marks, stage, sequence_no, set_no, set_label").in("id", eventIds)
          : Promise.resolve({ data: [], error: null }),
        examIds.length
          ? db.from("live_exams").select("id, title, subject, routine_event_id, show_result").in("id", examIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (eventsQ.error) throw eventsQ.error;
      if (examsQ.error) throw examsQ.error;

      const routineEvents = (eventsQ.data ?? []) as RoutineEventRow[];
      const liveExams = (examsQ.data ?? []) as LiveExamRow[];
      const eventMap = new Map(routineEvents.map(row => [row.id, row] as const));
      const examMap = new Map(liveExams.map(row => [row.id, row] as const));
      const routineRows: ResultRow[] = routineAttempts.map(row => {
        const event = eventMap.get(row.routine_event_id);
        const isGraded = row.status === "graded" && row.total_score !== null && Number(event?.total_marks ?? 0) > 0;
        const setLabel = event?.set_label ? " · " + event.set_label : event?.set_no ? " · Set " + event.set_no : "";
        return {
          id: row.id, kind: "model", subject: event?.subject ?? "",
          title: (event?.subject_bn || event?.subject || "Model Test") + " · Stage " + (event?.stage ?? "—") + " · Test " + (event?.sequence_no ?? "—") + setLabel,
          date: row.submitted_at ?? row.created_at, score: isGraded ? Number(row.total_score) : null,
          total: Number(event?.total_marks ?? 0), status: isGraded ? "graded" : "pending",
          href: "/model-test-result/" + row.id,
        };
      });
      const practiceRows: ResultRow[] = (practiceQ.data ?? []).map(row => ({
        id: row.id, kind: "practice", subject: row.subject ?? "", title: row.attempt_type ? String(row.attempt_type) : "Practice Exam",
        date: row.created_at, score: Number(row.correct ?? 0), total: Number(row.total ?? 0),
        status: "graded", href: "/result?id=" + row.id,
      }));
      const liveRows: ResultRow[] = (liveQ.data ?? []).map(row => {
        const exam = examMap.get(row.exam_id);
        return {
          id: row.id, kind: "live", subject: exam?.subject ?? "",
          title: exam?.title ?? "Live Exam", date: row.submitted_at ?? row.started_at,
          score: exam?.show_result === true && row.score !== null && Number(row.total ?? 0) > 0 ? Number(row.score) : null,
          total: Number(row.total ?? 0),
          status: exam?.show_result === true && row.score !== null && Number(row.total ?? 0) > 0 ? "graded" : "pending",
          href: "/result?id=" + row.id + "&live=true", live: true,
        };
      });
      // A scheduled routine event can also have a linked live exam. Keep the routine
      // attempt as the model-test record and do not duplicate it in the live section.
      const linkedRoutineIds = new Set(routineEvents.map(row => row.id));
      const filteredLive = liveRows.filter(row => {
        const source = (liveQ.data ?? []).find(item => item.id === row.id);
        const exam = source ? examMap.get(source.exam_id) : undefined;
        return !exam?.routine_event_id || !linkedRoutineIds.has(exam.routine_event_id);
      });
      return [...routineRows, ...practiceRows, ...filteredLive].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },
  });

  const rows = query.data ?? [];
  const cutoff = period === "all" ? 0 : Date.now() - Number(period) * 86400000;
  const inPeriod = rows.filter(row => !cutoff || new Date(row.date).getTime() >= cutoff);
  const visible = inPeriod.filter(row => kind === "all" || row.kind === kind);
  const completed = inPeriod.filter(row => row.status === "graded" && row.score !== null && row.total > 0);
  const analysisRows = completed.filter(row => kind === "all" || row.kind === kind);
  const average = analysisRows.length ? Math.round(analysisRows.reduce((sum,row) => sum + (row.score! / row.total) * 100, 0) / analysisRows.length) : null;
  const best = analysisRows.length ? Math.max(...analysisRows.map(row => Math.round((row.score! / row.total) * 100))) : null;
  const count = (k: Exclude<ExamKind,"all">) => inPeriod.filter(row => row.kind === k).length;
  const number = (n: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(n);
  const fmtDate = (date: string) => new Date(date).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { day: "numeric", month: "short", year: "numeric" });
  const subjectMap = new Map<string, { sum: number; count: number }>();
  analysisRows.forEach(row => {
    const key = row.subject || "other";
    const value = subjectMap.get(key) ?? { sum: 0, count: 0 };
    value.sum += row.score! / row.total * 100;
    value.count += 1;
    subjectMap.set(key, value);
  });
  const subjectStats = [...subjectMap.entries()].map(([subject,value]) => ({ subject, average: Math.round(value.sum / value.count), count: value.count }))
    .sort((a,b) => b.average - a.average);
  const chronologicalRows = [...analysisRows].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const trend = chronologicalRows.slice(-8);
  // Compare the latest three graded attempts with the three immediately before them.
  // This is shown only when both groups exist, so the dashboard never invents a trend.
  const recentGroup = chronologicalRows.slice(-3);
  const previousGroup = chronologicalRows.slice(-6, -3);
  const groupAverage = (group: ResultRow[]) => group.length === 3
    ? group.reduce((sum,row) => sum + (row.score! / row.total) * 100, 0) / 3
    : null;
  const recentAverage = groupAverage(recentGroup);
  const previousAverage = groupAverage(previousGroup);
  const recentDelta = recentAverage === null || previousAverage === null
    ? null
    : Math.round((recentAverage - previousAverage) * 10) / 10;
  const weekCutoff = Date.now() - 7 * 86400000;
  const weekRows = analysisRows.filter(row => new Date(row.date).getTime() >= weekCutoff);
  const weekAverage = weekRows.length ? Math.round(weekRows.reduce((sum,row) => sum + (row.score! / row.total) * 100, 0) / weekRows.length) : null;
  const strongestSubject = subjectStats[0] ?? null;
  const focusSubject = subjectStats.length > 1 ? subjectStats[subjectStats.length - 1] : null;
  const nextMilestone = analysisRows.length < 5 ? 5 : analysisRows.length < 10 ? 10 : analysisRows.length < 25 ? 25 : 50;
  const milestoneProgress = Math.min(100, Math.round((analysisRows.length / nextMilestone) * 100));
  const exportCsv = () => {
    const header = ["Exam type", "Subject", "Exam", "Date", "Status", "Score", "Total", "Percentage"];
    const records = visible.map(row => [
      row.kind === "model" ? "Model Test" : row.kind === "live" ? "Live Exam" : "Practice",
      subjectName(row.subject, "en"), row.title, new Date(row.date).toISOString(),
      row.status === "graded" ? "Graded" : "Pending",
      row.score === null ? "" : String(row.score), String(row.total),
      row.score === null || row.total <= 0 ? "" : String(Math.round(row.score / row.total * 100)) + "%",
    ]);
    const csv = [header, ...records].map(record =>
      record.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")
    ).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "rakibs-education-results.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const chartPoints = trend.map((row,index) => {
    const x = trend.length < 2 ? 50 : 8 + index / (trend.length - 1) * 84;
    const pct = row.score! / row.total * 100;
    return x + "," + (92 - Math.max(0,Math.min(100,pct)) * .76);
  }).join(" ");

  const categories = [
    { id: "model", title: t("Model Test Analysis","মডেল টেস্ট বিশ্লেষণ"), desc: t("Routine tests, stage-wise progress and merit position","রুটিন পরীক্ষা, ধাপভিত্তিক অগ্রগতি ও মেধাস্থান"), icon: GraduationCap, count: count("model"), tone: "violet", surface: "from-violet-100 via-white to-indigo-50", ink: "text-violet-700", iconBg: "bg-violet-200/80" },
    { id: "practice", title: t("Practice Exam","প্র্যাকটিস পরীক্ষা"), desc: t("Subject, chapter accuracy and attempt history","বিষয়, অধ্যায়ের নির্ভুলতা ও অনুশীলনের ইতিহাস"), icon: BookOpen, count: count("practice"), tone: "blue", surface: "from-sky-100 via-white to-cyan-50", ink: "text-sky-700", iconBg: "bg-sky-200/80" },
    { id: "live", title: t("Live Exam Analysis","লাইভ পরীক্ষা বিশ্লেষণ"), desc: t("Published live scores, ranks and reports","প্রকাশিত লাইভ ফলাফল, অবস্থান ও রিপোর্ট"), icon: Radio, count: count("live"), tone: "teal", surface: "from-teal-100 via-white to-emerald-50", ink: "text-teal-700", iconBg: "bg-teal-200/80" },
    { id: "overall", title: t("Overall Performance","সামগ্রিক পারফরম্যান্স"), desc: t("Combined progress, average, strengths and focus areas","সমন্বিত অগ্রগতি, গড়, ভালো দিক ও উন্নতির জায়গা"), icon: Trophy, count: inPeriod.length, tone: "amber", surface: "from-amber-100 via-white to-orange-50", ink: "text-amber-700", iconBg: "bg-amber-200/80" },
  ];

  return (
    <div className="results-center-page min-h-[85vh] bg-[radial-gradient(ellipse_at_top_left,rgba(59,130,246,.10),transparent_38%),radial-gradient(ellipse_at_top_right,rgba(139,92,246,.08),transparent_34%),var(--surface-muted)] px-4 py-7 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5">
        <section className="performance-center-hero results-hero relative overflow-hidden rounded-[1.6rem] p-4 sm:rounded-[1.8rem] sm:p-6">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-[#8298B8]/15"/><div className="pointer-events-none absolute -bottom-24 right-1/3 h-64 w-64 rounded-full bg-violet-300/25 blur-3xl"/>
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/65 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-[#526A85] shadow-sm backdrop-blur"><Sparkles className="h-3.5 w-3.5"/> RAKIB’S EDUCATION · PERFORMANCE CENTER</div>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("Your progress, clearly measured.","তোমার অগ্রগতি—এবার এক জায়গায়।")}</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#60758F] sm:text-base">{t("Explore your model tests, practice exams and live exam results with a clear view of your progress.","মডেল টেস্ট, প্র্যাকটিস ও লাইভ পরীক্ষার ফলাফল এবং অগ্রগতি এক জায়গায় দেখো।")}</p>
            </div>
            <div className="flex flex-wrap gap-2"><Link to="/leaderboard" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/70 px-4 py-2.5 text-sm font-bold text-[#344B68] shadow-sm backdrop-blur transition hover:bg-white"><Trophy className="h-4 w-4"/>{t("View leaderboard","মেধাতালিকা দেখো")}</Link><Link to="/subjects" search={{s:undefined}} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#667EEA] to-[#65B7C8] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5"><Target className="h-4 w-4"/>{t("Take an exam","পরীক্ষা দাও")}<ArrowRight className="h-4 w-4"/></Link></div>
          </div>
        </section>

        <section className="results-stat-grid grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label:t("Completed & graded","সম্পন্ন ও মূল্যায়িত"), value:analysisRows.length, icon:CheckCircle2, color:"text-emerald-600", bg:"bg-emerald-500/10" },
            { label:t("Average score","গড় নম্বর"), value:average === null ? "—" : average+"%", icon:BarChart3, color:"text-blue-600", bg:"bg-blue-500/10" },
            { label:t("Personal best","সর্বোচ্চ স্কোর"), value:best === null ? "—" : best+"%", icon:Trophy, color:"text-amber-600", bg:"bg-amber-500/10" },
            { label:t("Exam records","মোট রেকর্ড"), value:inPeriod.length, icon:CalendarDays, color:"text-violet-600", bg:"bg-violet-500/10" },
          ].map(stat => <article key={stat.label} className="results-stat-card rounded-2xl p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-muted-foreground">{stat.label}</span><span className={"grid h-9 w-9 place-items-center rounded-xl "+stat.bg+" "+stat.color}><stat.icon className="h-4 w-4"/></span></div><div className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{query.isLoading?"—":typeof stat.value === "string" ? stat.value : number(stat.value)}</div></article>)}
        </section>

        <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-violet-700">{t("YOUR REPORTS","তোমার রিপোর্টসমূহ")}</p><h2 className="mt-1 font-display text-lg font-extrabold text-foreground sm:text-xl">{t("Choose an analysis","বিশ্লেষণ বেছে নাও")}</h2></div><span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-[10px] font-extrabold text-violet-800">{t("4 focused areas","৪টি বিভাগ")}</span></div>
        <section className="results-category-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {categories.map(item => <Link key={item.id} to="/results/$category" params={{ category: item.id }} className={"results-category-card results-category-"+item.id+" group relative isolate min-w-0 overflow-hidden rounded-[1.5rem] p-4 text-left transition duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 sm:p-5"}>
            <span className="pointer-events-none absolute -right-8 -top-9 h-28 w-28 rounded-full border border-white/70 transition-transform duration-300 group-hover:scale-125"/>
            <div className="relative flex items-center justify-between gap-3"><span className={"grid h-12 w-12 place-items-center rounded-2xl border border-white/80 shadow-sm "+item.iconBg+" "+item.ink}><item.icon className="h-5 w-5"/></span><span className="rounded-full border border-white/90 bg-white/75 px-3 py-1.5 text-xs font-extrabold tabular-nums text-slate-700">{number(item.count)} {t("records","টি রেকর্ড")}</span></div>
            <h2 className="relative mt-4 font-display text-base font-extrabold text-slate-800">{item.title}</h2><p className="relative mt-1 min-h-10 text-xs leading-5 text-slate-600">{item.desc}</p>
            <span className={"relative mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold "+item.ink}>{t("Open detailed page","বিস্তারিত পেজ দেখো")}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"/></span>
          </Link>)}
        </section>


        <section className="results-insight-grid grid gap-3 md:grid-cols-3">
          <article className="results-insight-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-amber-600"><Trophy className="h-4 w-4"/><h2 className="text-sm font-extrabold text-foreground">{t("Milestones","অর্জনের ধাপ")}</h2></div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[1,5,10,25].map(goal => <span key={goal} className={"rounded-full px-3 py-1.5 text-[11px] font-bold "+(analysisRows.length>=goal?"bg-amber-500/15 text-amber-700":"bg-muted text-muted-foreground")}>{goal} {t("graded exams","টি পরীক্ষা")}</span>)}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{analysisRows.length >= 50 ? t("Excellent consistency — 50 graded exams completed.","দারুণ ধারাবাহিকতা—৫০টি মূল্যায়িত পরীক্ষা সম্পন্ন।") : t("Next milestone:","পরবর্তী ধাপ:")+" "+number(nextMilestone)+" "+t("graded exams","টি মূল্যায়িত পরীক্ষা")}</p><div className="results-milestone-track mt-3"><span style={{width:milestoneProgress+"%"}}/></div><p className="mt-1 text-right text-[10px] font-bold text-muted-foreground">{number(analysisRows.length)} / {number(nextMilestone)}</p>
          </article>
          <article className="results-insight-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-blue-600"><Target className="h-4 w-4"/><h2 className="text-sm font-extrabold text-foreground">{t("Suggested focus","যে বিষয়ে মনোযোগ দেবে")}</h2></div>
            <p className="mt-3 font-display text-xl font-extrabold text-foreground">{focusSubject ? subjectName(focusSubject.subject,lang) : t("More results needed","আরও ফলাফল প্রয়োজন")}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{focusSubject ? t("Lowest average among your tested subjects. Review this subject and practise its chapters.","পরীক্ষা দেওয়া বিষয়গুলোর মধ্যে এখানে গড় সবচেয়ে কম। বিষয়টি পুনরাবৃত্তি করে অধ্যায়ভিত্তিক অনুশীলন করো।") : t("Complete graded exams in at least two subjects to get a useful focus suggestion.","কার্যকর পরামর্শ পেতে অন্তত দুটি বিষয়ের মূল্যায়িত পরীক্ষা সম্পন্ন করো।")}</p>
            <Link to="/subjects" search={{s:focusSubject?.subject}} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary">{t("Explore subjects","বিষয়গুলো দেখো")}<ArrowRight className="h-3.5 w-3.5"/></Link>
          </article>
          <article className="results-insight-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-2 text-emerald-600"><TrendingUp className="h-4 w-4"/><h2 className="text-sm font-extrabold text-foreground">{t("Personal best","ব্যক্তিগত সেরা")}</h2></div>
            <p className="mt-3 font-display text-3xl font-extrabold text-foreground">{best === null ? "—" : number(best)+"%"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("Highest percentage across your graded attempts in the selected period.","নির্বাচিত সময়ের মূল্যায়িত পরীক্ষাগুলোর মধ্যে সর্বোচ্চ শতাংশ।")}</p>
          </article>
        </section>

        <section className="results-week-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm"><p className="text-xs font-semibold text-muted-foreground">{t("This week","এই সপ্তাহে")}</p><p className="mt-2 text-2xl font-black text-foreground">{number(weekRows.length)} <span className="text-sm font-semibold text-muted-foreground">{t("graded exams","টি মূল্যায়িত পরীক্ষা")}</span></p><p className="mt-1 text-xs text-muted-foreground">{t("Last 7 days","গত ৭ দিন")}</p></article>
          <article className="rounded-2xl border border-emerald-200/70 bg-emerald-500/5 p-4 shadow-sm dark:border-emerald-900/50"><p className="text-xs font-semibold text-muted-foreground">{t("Weekly average","সাপ্তাহিক গড়")}</p><p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-300">{weekAverage === null ? "—" : number(weekAverage)+"%"}</p><p className="mt-1 text-xs text-muted-foreground">{t("Based on graded exams only","শুধু মূল্যায়িত পরীক্ষা থেকে")}</p></article>
          <article className="rounded-2xl border border-blue-200/70 bg-blue-500/5 p-4 shadow-sm dark:border-blue-900/50"><p className="text-xs font-semibold text-muted-foreground">{t("Strongest tested subject","ভালো ফলের বিষয়")}</p><p className="mt-2 truncate text-lg font-black text-blue-700 dark:text-blue-300">{strongestSubject ? subjectName(strongestSubject.subject,lang) : "—"}</p><p className="mt-1 text-xs text-muted-foreground">{strongestSubject ? number(strongestSubject.average)+"% "+t("average in tested exams","পরীক্ষায় গড়") : t("Results will appear after grading","মূল্যায়নের পর ফলাফল দেখা যাবে")}</p></article>
          <article className="rounded-2xl border border-amber-200/70 bg-amber-500/5 p-4 shadow-sm dark:border-amber-900/50"><p className="text-xs font-semibold text-muted-foreground">{t("Focus subject","আরও অনুশীলন দরকার")}</p><p className="mt-2 truncate text-lg font-black text-amber-700 dark:text-amber-300">{focusSubject ? subjectName(focusSubject.subject,lang) : "—"}</p><p className="mt-1 text-xs text-muted-foreground">{focusSubject ? number(focusSubject.average)+"% "+t("average in tested exams","পরীক্ষায় গড়") : t("Need at least two tested subjects","কমপক্ষে দুটি বিষয়ের ফলাফল দরকার")}</p></article>
        </section>

        <section className="results-analytics-grid grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
          <article className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-extrabold text-foreground">{t("Score progress","নম্বরের অগ্রগতি")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Your latest graded exams","সর্বশেষ মূল্যায়িত পরীক্ষাগুলো")}</p></div><div className="flex flex-wrap items-center gap-2"><TrendingUp className="h-5 w-5 text-teal-600"/>{recentDelta !== null && <span className={"rounded-full border px-2.5 py-1 text-[10px] font-extrabold tabular-nums "+(recentDelta > 0 ? "border-emerald-200 bg-emerald-50 text-emerald-800" : recentDelta < 0 ? "border-rose-200 bg-rose-50 text-rose-800" : "border-slate-200 bg-slate-50 text-slate-700")}>{recentDelta > 0 ? "+" : ""}{number(recentDelta)} {t("pp vs previous 3","পয়েন্ট · আগের ৩টির তুলনায়")}</span>}</div></div>
            {trend.length >= 2 ? <svg viewBox="0 0 100 100" role="img" aria-label="Recent exam score trend" className="mt-4 h-44 w-full overflow-visible"><defs><linearGradient id="performance-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#3985D6" stopOpacity=".24"/><stop offset="100%" stopColor="#3985D6" stopOpacity="0"/></linearGradient></defs>{[16,54,92].map(y=><line key={y} x1="8" x2="92" y1={y} y2={y} stroke="currentColor" opacity=".12" strokeDasharray="1.5 2"/>)}<polygon points={"8,96 "+chartPoints+" 92,96"} fill="url(#performance-fill)"/><polyline points={chartPoints} fill="none" stroke="#3985D6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>{trend.map((row,index)=>{const x=trend.length<2?50:8+index/(trend.length-1)*84;const y=92-Math.max(0,Math.min(100,row.score!/row.total*100))*.76;return <circle key={row.id} cx={x} cy={y} r="1.8" fill="#fff" stroke="#3985D6" strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>;})}</svg> : <div className="mt-5 rounded-xl bg-muted/50 p-7 text-center text-sm text-muted-foreground">{t("Complete at least two graded exams to see your progress graph.","অন্তত দুটি পরীক্ষা মূল্যায়িত হলে অগ্রগতির গ্রাফ দেখা যাবে।")}</div>}
          </article>
          <article className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-display text-lg font-extrabold text-foreground">{t("Subject-wise performance","বিষয়ভিত্তিক ফলাফল")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Average percentage across graded attempts","মূল্যায়িত পরীক্ষার গড় শতাংশ")}</p>
            <div className="mt-5 space-y-4">{subjectStats.slice(0,7).map(item=><div key={item.subject}><div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span className="font-semibold text-foreground">{subjectName(item.subject,lang)}</span><span className="text-xs font-bold tabular-nums text-muted-foreground">{number(item.average)}% · {number(item.count)} {t("exams","টি")}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-teal-500" style={{width:item.average+"%"}}/></div></div>)}
            {!subjectStats.length && <p className="rounded-xl bg-muted/50 p-5 text-center text-sm text-muted-foreground">{t("Subject analysis will appear after your first graded exam.","প্রথম পরীক্ষা মূল্যায়িত হলে বিষয়ভিত্তিক বিশ্লেষণ দেখা যাবে।")}</p>}</div>
          </article>
        </section>

        <section className="results-history overflow-hidden rounded-2xl">
          <div className="flex flex-col gap-3 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div><h2 className="font-display text-lg font-extrabold text-foreground">{t("Exam history","পরীক্ষার ইতিহাস")}</h2><p className="mt-1 text-xs text-muted-foreground">{t("Every submitted attempt, grouped by exam type","পরীক্ষার ধরন অনুযায়ী সব জমা দেওয়া পরীক্ষা")}</p></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={exportCsv} disabled={!visible.length} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"><Download className="h-3.5 w-3.5"/>{t("Export CSV","CSV ডাউনলোড")}</button><select aria-label="Date range" value={period} onChange={e=>setPeriod(e.target.value as typeof period)} className="min-h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold"><option value="all">{t("All time","সব সময়")}</option><option value="90">{t("Last 90 days","শেষ ৯০ দিন")}</option><option value="30">{t("Last 30 days","শেষ ৩০ দিন")}</option></select><select aria-label="Exam category" value={kind} onChange={e=>setKind(e.target.value as ExamKind)} className="min-h-10 rounded-xl border border-input bg-background px-3 text-xs font-semibold"><option value="all">{t("All exams","সব পরীক্ষা")}</option><option value="model">{t("Model Test","মডেল টেস্ট")}</option><option value="practice">{t("Practice","প্র্যাকটিস")}</option><option value="live">{t("Live Exam","লাইভ পরীক্ষা")}</option></select></div>
          </div>
          {query.isLoading ? <div className="space-y-3 p-5"><div className="h-16 animate-pulse rounded-xl bg-muted"/><div className="h-16 animate-pulse rounded-xl bg-muted"/></div> : query.error ? <div role="alert" className="p-6 text-sm text-destructive">{query.error.message}</div> : visible.length ? <div className="divide-y divide-border/70">{visible.map(row=>{const pct=row.status==="graded"&&row.score!==null&&row.total>0?Math.round(row.score/row.total*100):null;return <article key={row.kind+"-"+row.id} className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-muted/30 sm:px-6"><span className={"grid h-10 w-10 shrink-0 place-items-center rounded-xl "+(row.kind==="model"?"bg-violet-500/10 text-violet-600":row.kind==="live"?"bg-teal-500/10 text-teal-600":"bg-blue-500/10 text-blue-600")}>{row.kind==="model"?<GraduationCap className="h-5 w-5"/>:row.kind==="live"?<Radio className="h-5 w-5"/>:<BookOpen className="h-5 w-5"/>}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-foreground">{row.title}</p><p className="mt-1 text-xs text-muted-foreground">{subjectName(row.subject,lang)} · {fmtDate(row.date)} · {row.kind==="model"?t("Model Test", "মডেল টেস্ট"):row.kind==="live"?t("Live Exam","লাইভ পরীক্ষা"):t("Practice","প্র্যাকটিস")}</p></div><div className="text-right">{pct===null?<span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-700">{t("Evaluation pending","মূল্যায়ন বাকি")}</span>:<><div className="font-display text-lg font-extrabold text-primary tabular-nums">{number(pct)}%</div><div className="text-[11px] text-muted-foreground">{number(row.score!)} / {number(row.total)}</div></>}</div>{row.kind==="model"?<Link to="/model-test-result/$attemptId" params={{attemptId:row.id}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("View detailed report","বিস্তারিত রিপোর্ট দেখো")}><ArrowRight className="h-4 w-4"/></Link>:row.kind==="live"&&row.status==="pending"?null:<Link to="/result" search={{id:row.id,live:row.kind==="live",timed:false}} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border text-primary transition hover:bg-primary/5" aria-label={t("Review result","ফলাফল দেখো")}><ArrowRight className="h-4 w-4"/></Link>}</article>})}</div> : <div className="p-10 text-center"><Clock3 className="mx-auto h-8 w-8 text-muted-foreground/50"/><p className="mt-3 text-sm font-semibold text-foreground">{t("No exam records in this category yet.","এই বিভাগে এখনো কোনো পরীক্ষার রেকর্ড নেই।")}</p><p className="mt-1 text-xs text-muted-foreground">{t("Your results will appear here after you submit an exam.","পরীক্ষা জমা দেওয়ার পর ফলাফল এখানে দেখা যাবে।")}</p></div>}
        </section>
        <p className="pb-4 text-center text-[11px] text-muted-foreground">{t("Only your own submitted attempts are shown. Pending written evaluations are excluded from averages.","শুধু তোমার নিজের জমা দেওয়া পরীক্ষা দেখানো হয়। লিখিত মূল্যায়ন বাকি থাকলে তা গড় নম্বরে গণনা করা হয় না।")}</p>
      </div>
    </div>
  );
}
