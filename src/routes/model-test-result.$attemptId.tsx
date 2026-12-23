import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { ArrowLeft, Award, BookOpen, CheckCircle2, Clock3, GraduationCap, Sparkles, Trophy } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { PageTitle, meta } from "@/components/site-shell";
import { subjectName } from "@/lib/data";
import { playUiSound } from "@/lib/sound-effects";

const db = supabase as unknown as SupabaseClient;

type Attempt = {
  id: string; routine_event_id: string; user_id: string; status: string;
  mcq_score: number | null; written_score: number | null; total_score: number | null;
  feedback: string | null; submitted_at: string | null; graded_at: string | null;
  created_at: string; written_question_marks: Record<string, unknown> | null;
  exam_phase: string | null; batch: string | null;
};
type Event = {
  id: string; subject: string; subject_bn: string; stage: number; sequence_no: number;
  total_marks: number; mcq_marks: number | null; cq_marks: number | null;
  short_marks: number | null; status: string; set_no: number | null; set_label: string | null;
  syllabus: string | null; duration_minutes: number | null;
};
type RankRow = { rank: number; student_name: string; score: number; total: number; is_me: boolean };

export const Route = createFileRoute("/model-test-result/$attemptId")({
  head: () => meta("Model Test Result", "Your detailed SSC model test performance report."),
  component: () => <RequireAuth><ModelTestResult /></RequireAuth>,
});

function ModelTestResult() {
  const { attemptId } = Route.useParams();
  const { user } = useAuth();
  const { t, lang } = useLang();
  const report = useQuery({
    queryKey: ["model-test-result-detail", attemptId, user?.id],
    enabled: !!attemptId && !!user?.id,
    queryFn: async () => {
      const { data: attempt, error: attemptError } = await db.from("routine_exam_attempts")
        .select("id,routine_event_id,user_id,status,mcq_score,written_score,total_score,feedback,submitted_at,graded_at,created_at,written_question_marks,exam_phase,batch")
        .eq("id", attemptId).eq("user_id", user!.id).maybeSingle();
      if (attemptError) throw attemptError;
      if (!attempt) return null;
      const { data: event, error: eventError } = await db.from("routine_events")
        .select("id,subject,subject_bn,stage,sequence_no,total_marks,mcq_marks,cq_marks,short_marks,status,set_no,set_label,syllabus,duration_minutes")
        .eq("id", attempt.routine_event_id).maybeSingle();
      if (eventError) throw eventError;
      let ranking: RankRow[] = [];
      if (attempt.status === "graded" && event?.status === "published") {
        const { data, error } = await db.rpc("get_routine_exam_leaderboard", { _event_id: attempt.routine_event_id });
        if (error) throw error;
        ranking = (data ?? []) as RankRow[];
      }
      return { attempt: attempt as Attempt, event: event as Event | null, ranking };
    },
    staleTime: 15_000,
  });
  const announcedResult = useRef("");
  useEffect(() => {
    const attempt = report.data?.attempt;
    if (!attempt || attempt.status !== "graded" || announcedResult.current === attempt.id) return;
    announcedResult.current = attempt.id;
    const total = Number(report.data?.event?.total_marks ?? 0);
    const score = Number(attempt.total_score ?? 0);
    playUiSound(total > 0 && score / total >= 0.8 ? "celebrate" : "success");
  }, [report.data]);
  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", { maximumFractionDigits: 2 }).format(value);
  const date = (value: string | null) => value ? new Date(value).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { dateStyle: "medium", timeStyle: "short" }) : "—";

  if (report.isLoading) return <main className="mx-auto max-w-4xl space-y-4 px-4 py-8"><div className="skeleton h-28 rounded-2xl"/><div className="skeleton h-48 rounded-2xl"/></main>;
  if (report.error) return <main className="mx-auto max-w-4xl px-4 py-8"><div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{report.error.message}</div><Link to="/results" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary"><ArrowLeft className="h-4 w-4"/>ফলাফলে ফিরে যাও</Link></main>;
  const data = report.data;
  if (!data?.attempt || !data.event) return <main className="mx-auto max-w-4xl px-4 py-12 text-center"><GraduationCap className="mx-auto h-10 w-10 text-muted-foreground"/><h1 className="mt-3 text-xl font-extrabold">রেজাল্ট পাওয়া যায়নি</h1><p className="mt-1 text-sm text-muted-foreground">এই পরীক্ষার ফলাফল দেখা যাচ্ছে না অথবা এটি তোমার অ্যাকাউন্টের নয়।</p><Link to="/results" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"><ArrowLeft className="h-4 w-4"/>ফলাফলে ফিরে যাও</Link></main>;

  const { attempt, event, ranking } = data;
  const graded = attempt.status === "graded" && attempt.total_score !== null;
  const pct = graded && Number(event.total_marks) > 0 ? Number(attempt.total_score) / Number(event.total_marks) * 100 : null;
  const myRank = ranking.find(item => item.is_me);
  const subject = lang === "bn" ? (event.subject_bn || subjectName(event.subject, lang)) : subjectName(event.subject, lang);
  const writtenBreakdown = attempt.written_question_marks && typeof attempt.written_question_marks === "object"
    ? Object.entries(attempt.written_question_marks) : [];

  return <>
    <PageTitle title={t("Model Test Report", "মডেল টেস্ট রিপোর্ট")} sub={t("A detailed breakdown of your submitted attempt.", "তোমার জমা দেওয়া পরীক্ষার বিস্তারিত ফলাফল।")} />
    <main className="model-test-report-page mx-auto max-w-4xl space-y-4 px-3 py-4 sm:space-y-5 sm:px-4 sm:py-6">
      <Link to="/results" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"><ArrowLeft className="h-4 w-4"/>{t("Back to Results","ফলাফলে ফিরে যাও")}</Link>
      <section className="model-test-report-hero relative overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-[#24134F] via-[#43308B] to-[#245A86] p-4 text-white shadow-xl sm:rounded-[1.6rem] sm:p-5">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border border-white/10"/>
        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white"><Sparkles className="h-3.5 w-3.5"/> SSC MODEL TEST 2027</div>
          <h1 className="mt-2.5 text-xl font-black leading-tight text-white sm:mt-3 sm:text-2xl">{subject}</h1>
          <p className="mt-1 text-xs font-medium text-white/85 sm:text-sm">Stage {event.stage} · Test {event.sequence_no}{event.set_label ? " · " + event.set_label : event.set_no ? " · Set " + event.set_no : ""}</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 sm:mt-5 sm:gap-4">
            <div><p className="text-[11px] font-semibold text-white/85">{graded ? t("Your score","তোমার প্রাপ্ত নম্বর") : t("Evaluation status","মূল্যায়নের অবস্থা")}</p>{graded ? <p className="mt-1 text-3xl font-black tabular-nums text-white sm:text-4xl">{number(Number(attempt.total_score))}<span className="ml-1 text-base font-semibold text-white/80">/ {number(Number(event.total_marks))}</span></p> : <p className="mt-2 inline-flex items-center gap-2 rounded-xl bg-amber-300/15 px-3 py-2 text-sm font-bold text-amber-100"><Clock3 className="h-4 w-4"/> {t("Written evaluation pending","লিখিত মূল্যায়ন বাকি")}</p>}</div>
            {pct !== null && <div className="text-right"><p className="text-[11px] font-semibold text-white/85">{t("Percentage","শতকরা হার")}</p><p className="text-2xl font-black tabular-nums text-white sm:text-3xl">{number(pct)}%</p></div>}
          </div>
        </div>
      </section>

      <section className="model-test-report-stats grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        <article className="model-test-report-stat rounded-2xl border border-border/70 bg-card p-3 sm:p-4"><p className="text-xs text-muted-foreground">{t("MCQ score","MCQ নম্বর")}</p><p className="mt-2 text-2xl font-black text-blue-600 tabular-nums">{attempt.mcq_score === null ? "—" : number(Number(attempt.mcq_score))}<span className="text-sm font-semibold text-muted-foreground"> / {number(Number(event.mcq_marks ?? 0))}</span></p></article>
        <article className="rounded-2xl border border-border/70 bg-card p-4"><p className="text-xs text-muted-foreground">{t("Written score","লিখিত নম্বর")}</p><p className="mt-2 text-2xl font-black text-violet-600 tabular-nums">{attempt.written_score === null ? "—" : number(Number(attempt.written_score))}<span className="text-sm font-semibold text-muted-foreground"> / {number(Number(event.cq_marks ?? 0) + Number(event.short_marks ?? 0))}</span></p></article>
        <article className="model-test-report-stat col-span-2 rounded-2xl border border-border/70 bg-card p-3 sm:col-span-1 sm:p-4"><p className="text-xs text-muted-foreground">{t("Exam date","পরীক্ষার তারিখ")}</p><p className="mt-2 text-sm font-extrabold">{date(attempt.submitted_at ?? attempt.created_at)}</p></article>
      </section>

      {graded && event.status === "published" && <section className="model-test-report-ranking overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4 dark:border-amber-900/50 dark:from-amber-950/30 dark:to-orange-950/20 sm:p-5">
        <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"><Trophy className="h-5 w-5"/></span><div><h2 className="font-extrabold text-foreground">{t("🏆 Published exam ranking","🏆 প্রকাশিত পরীক্ষার মেধাস্থান")}</h2><p className="text-xs text-muted-foreground">{t("Based on graded students in this model test","এই মডেল টেস্টে মূল্যায়িত শিক্ষার্থীদের ভিত্তিতে")}</p></div></div>
        {myRank ? <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs text-muted-foreground">{t("Your position","তোমার অবস্থান")}</p><p className="text-4xl font-black text-amber-700 dark:text-amber-300">#{number(Number(myRank.rank))}</p></div><div className="text-right"><p className="text-xs text-muted-foreground">{t("Eligible students","মেধাতালিকায় শিক্ষার্থী")}</p><p className="text-2xl font-black text-foreground">{number(ranking.length)}</p></div></div> : <p className="mt-4 text-sm text-muted-foreground">{t("Your rank is not available yet.","তোমার মেধাস্থান এখনো পাওয়া যাচ্ছে না।")}</p>}
      </section>}

      {writtenBreakdown.length > 0 && <section className="rounded-2xl border border-border/70 bg-card p-5"><div className="mb-3 flex items-center gap-2"><BookOpen className="h-5 w-5 text-violet-600"/><h2 className="font-extrabold">{t("Written question breakdown","লিখিত প্রশ্নের নম্বর বিভাজন")}</h2></div><div className="space-y-2">{writtenBreakdown.map(([key,value])=><div key={key} className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 px-3 py-2.5 text-sm"><span className="font-semibold">{key}</span><span className="font-black tabular-nums">{typeof value === "object" && value !== null ? JSON.stringify(value) : String(value)}</span></div>)}</div></section>}

      {attempt.feedback && <section className="rounded-2xl border border-border/70 bg-card p-5"><div className="mb-2 flex items-center gap-2"><Award className="h-5 w-5 text-teal-600"/><h2 className="font-extrabold">{t("Teacher feedback","শিক্ষকের মন্তব্য")}</h2></div><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{attempt.feedback}</p></section>}

      <section className="rounded-2xl border border-border/70 bg-card p-5"><h2 className="font-extrabold">{t("Exam information","পরীক্ষার তথ্য")}</h2><div className="mt-3 grid gap-3 text-sm sm:grid-cols-2"><p><span className="text-muted-foreground">{t("Syllabus","সিলেবাস")}: </span><span className="font-semibold">{event.syllabus || "—"}</span></p><p><span className="text-muted-foreground">{t("Duration","সময়")}: </span><span className="font-semibold">{event.duration_minutes ? number(event.duration_minutes) + " min" : "—"}</span></p><p><span className="text-muted-foreground">{t("Submitted","জমা")}: </span><span className="font-semibold">{date(attempt.submitted_at)}</span></p><p><span className="text-muted-foreground">{t("Graded","মূল্যায়ন")}: </span><span className="font-semibold">{date(attempt.graded_at)}</span></p></div></section>
      <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/5 px-4 py-3 text-center text-xs text-muted-foreground"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600"/> {t("This report shows only your own attempt. Ranking appears only after the result is published.","এই রিপোর্টে শুধু তোমার নিজের পরীক্ষা দেখানো হয়। ফলাফল প্রকাশিত হলে মেধাস্থান দেখাবে।")}</div>
    </main>
  </>;
}
