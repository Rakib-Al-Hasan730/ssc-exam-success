import { PrintButton } from "@/components/print-button";
import { MathText } from "@/components/math-text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Trophy, CheckCircle2, XCircle, MinusCircle, Target, Clock3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/result")({
  validateSearch: (s: Record<string, unknown>) => ({ id: typeof s["id"] === "string" ? s["id"] : "", live: s["live"] === true, timed: s["timed"] === true }),
  head: () => meta("Exam Result", "Your examination score and answer review."),
  component: () => <RequireAuth><Result /></RequireAuth>,
});

type LeaderboardRow = { rank: number; student_name: string; score: number; total: number; correct: number; incorrect: number; unanswered: number; duration_seconds: number; is_me: boolean };
type Detail = { id?: string; question: string; options: string[]; correct: number; picked: number | null; explanation?: string; points?: number };
function Result() {
  const { t, lang } = useLang();
  const { id, live, timed } = Route.useSearch();
  const { user } = useAuth();
  const practiceQuery = useQuery({
    queryKey: ["attempt", id], enabled: !!id && !!user?.id && !live,
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_attempts").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle();
      if (error) throw error; return data;
    },
  });
  const liveQuery = useQuery({
    queryKey: ["live-attempt", id], enabled: !!id && !!user?.id && live,
    queryFn: async () => {
      const { data, error } = await supabase.from("live_exam_attempts").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const { data: examInfo, error: examError } = await supabase.from("live_exams").select("subject,show_result,ends_at").eq("id", data.exam_id).maybeSingle();
      if (examError) throw examError;
      return { ...data, subject: examInfo?.subject ?? "", show_result: examInfo?.show_result ?? false, ends_at: examInfo?.ends_at ?? null };
    },
  });
  const la = liveQuery.data;
  const answerReviewReady = !!la?.show_result && !!la?.ends_at && new Date(la.ends_at).getTime() <= Date.now();
  const liveReviewQuery = useQuery({
    queryKey: ["live-attempt-review", id, la?.show_result, la?.ends_at],
    enabled: live && !!id && answerReviewReady,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_live_exam_attempt_review", { _attempt_id: id! });
      if (error) throw error;
      return (data ?? []) as unknown as Detail[];
    },
    staleTime: 60_000,
  });
  const leaderboardQuery = useQuery({
    queryKey: ["live-leaderboard", la?.exam_id],
    enabled: live && !!la?.exam_id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_live_exam_leaderboard", { _exam_id: la!.exam_id });
      if (error) return { available: false, rows: [] as LeaderboardRow[] };
      return { available: true, rows: (data ?? []) as unknown as LeaderboardRow[] };
    },
  });
  const loading = live ? liveQuery.isLoading : practiceQuery.isLoading;
  const queryError = live ? liveQuery.error : practiceQuery.error;
  const retry = live ? liveQuery.refetch : practiceQuery.refetch;
  const a = practiceQuery.data;
  if (loading) return <div role="status" aria-live="polite" aria-label={t("Loading exam result", "পরীক্ষার ফলাফল লোড হচ্ছে")} className="mx-auto max-w-4xl animate-pulse space-y-5 px-4 py-12"><div className="h-56 rounded-[2rem] bg-muted"/><div className="h-40 rounded-3xl bg-muted"/><div className="h-24 rounded-2xl bg-muted"/></div>;
  if (queryError) return <div role="alert" className="mx-auto max-w-md px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-destructive">{t("Could not load this result.", "ফলাফল লোড করা যায়নি।")}</p><p className="mt-2 text-sm text-muted-foreground">{queryError.message}</p><button type="button" onClick={() => void retry()} className={btn+" mt-4"}>{t("Try again", "আবার চেষ্টা করো")}</button></div></div>;
  if ((!live && !a) || (live && !la)) return <div role="status" className="mx-auto max-w-md px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-primary">{t("Result not found", "ফলাফল পাওয়া যায়নি")}</p><Link to="/dashboard" className={btn+" mt-4"}>{t("Go to Dashboard", "ড্যাশবোর্ডে যাও")}</Link></div></div>;
  const subject = live ? (la?.subject ?? "") : a!.subject;
  const correct = live ? la!.correct : a!.correct;
  const incorrect = live ? la!.incorrect : a!.incorrect;
  const unanswered = live ? la!.unanswered : a!.unanswered;
  const total = live ? la!.total : a!.total;
  const score = live ? Number(la!.score) : correct;
  const pct = total ? Math.max(0, Math.round((score / Number(total)) * 100)) : 0;
  const details = (live ? (liveReviewQuery.data ?? []) : a!.details) as unknown as Detail[];
  return (
    <div className="result-page min-h-[85vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_42%),var(--surface-muted)] px-4 py-10 sm:py-14">
      <div id="result-print-document" className="mx-auto max-w-4xl">
        <div className="mb-4 flex justify-end"><PrintButton targetId="result-print-document" title={"Exam Result · " + subjectName(subject, lang)} /></div>
        <div className="overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-[0_24px_80px_-36px_rgba(8,27,63,0.4)]">
          <div className="result-hero relative overflow-hidden bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] px-6 py-10 text-center text-white sm:py-12">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10"/><div className="pointer-events-none absolute -left-16 -bottom-32 h-72 w-72 rounded-full border border-white/10"/>
            <div className="relative">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur"><Trophy className="h-7 w-7"/></div>
            <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.22em] text-blue-100">{live || timed ? "LIVE EXAM RESULT" : "PRACTICE RESULT"}</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{live || timed ? "পরীক্ষা সম্পন্ন!" : "Practice Complete!"}</h1>
            <p className="mt-2 text-sm text-blue-100">{live || timed ? "তোমার পরীক্ষার ফলাফল প্রস্তুত।" : "চমৎকার! তোমার অনুশীলনের ফলাফল নিচে দেওয়া হলো।"}</p>
            </div>
          </div>
          <div className="p-5 sm:p-9">
            <div className="grid gap-6 sm:grid-cols-[180px_1fr] sm:items-center">
              <div role="img" aria-label={`Score: ${pct} percent`} className="result-score-ring mx-auto grid h-40 w-40 place-items-center rounded-full shadow-[0_12px_35px_-18px_rgba(8,27,63,0.35)]" style={{background:`conic-gradient(var(--color-success) ${pct*3.6}deg, var(--color-muted) 0deg)`}}>
                <div className="grid h-32 w-32 place-items-center rounded-full bg-card"><div className="text-center"><div className="font-display text-4xl font-extrabold text-primary">{pct}%</div><div className="text-xs text-muted-foreground">Accuracy / Score</div></div></div>
              </div>
              <div><div className="text-sm text-muted-foreground">{live || timed ? "Live Exam" : subjectName(subject,lang)}</div><div className="mt-1 font-display text-3xl font-extrabold text-primary">{score} <span className="text-base font-medium text-muted-foreground">/ {total}</span></div><div className="mt-2 text-sm text-muted-foreground">সঠিক উত্তরের সংখ্যা {correct} · {live ? "Negative marking applied" : "প্রতি সঠিক উত্তরে ১ নম্বর"}</div><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">{pct>=80?"Excellent":pct>=60?"Good effort":pct>=40?"Keep improving":"Practice more"}</span></div></div>
            </div>
            <div className="result-stat-grid mt-9 grid grid-cols-3 gap-3">
              <div className="min-w-0 rounded-2xl border border-emerald-200/70 bg-emerald-50/80 p-2 text-center shadow-sm dark:border-emerald-900/70 dark:bg-emerald-950/40 sm:p-4"><CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400"/><div className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-300 sm:text-2xl">{correct}</div><div className="text-[11px] text-emerald-700 dark:text-emerald-300 sm:text-xs">Correct</div></div>
              <div className="min-w-0 rounded-2xl border border-rose-200/70 bg-rose-50/80 p-2 text-center shadow-sm dark:border-rose-900/70 dark:bg-rose-950/40 sm:p-4"><XCircle className="mx-auto h-5 w-5 text-rose-600 dark:text-rose-400"/><div className="mt-1 text-xl font-extrabold text-rose-700 dark:text-rose-300 sm:text-2xl">{incorrect}</div><div className="text-[11px] text-rose-700 dark:text-rose-300 sm:text-xs">Incorrect</div></div>
              <div className="min-w-0 rounded-2xl border border-border/70 bg-muted/70 p-2 text-center shadow-sm sm:p-4"><MinusCircle className="mx-auto h-5 w-5 text-muted-foreground"/><div className="mt-1 text-xl font-extrabold text-primary sm:text-2xl">{unanswered}</div><div className="text-[11px] text-muted-foreground sm:text-xs">Skipped</div></div>
            </div>
          </div>
        </div>

        {live && leaderboardQuery.data?.available && <section className="mt-8 overflow-hidden rounded-3xl border border-border/70 bg-card shadow-lg shadow-slate-900/5">
          <div className="bg-gradient-to-r from-primary/[0.07] to-transparent px-5 py-5"><h2 className="font-display text-lg font-extrabold text-primary">Live Exam Leaderboard</h2><p className="text-xs text-muted-foreground">পরীক্ষায় অংশগ্রহণকারীদের মেধাক্রম</p></div>
          <div className="divide-y">
            {leaderboardQuery.data.rows.map(row=><div key={row.rank} className={`flex min-w-0 items-center gap-3 px-5 py-3 ${row.is_me?"bg-primary/5":""}`}>
              <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${row.rank===1?"bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300":row.rank===2?"bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200":row.rank===3?"bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300":"bg-muted text-muted-foreground"}`}>{row.rank}</div>
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{row.student_name}{row.is_me?" (You)":""}</div><div className="text-xs text-muted-foreground">{row.correct} correct · {Math.floor(row.duration_seconds/60)}m {row.duration_seconds%60}s</div></div>
              <div className="text-right"><div className="font-display font-extrabold text-primary">{Number(row.score).toFixed(2)}</div><div className="text-[11px] text-muted-foreground">/ {row.total}</div></div>
            </div>)}
            {!leaderboardQuery.data.rows.length && <p role="status" className="p-5 text-center text-sm text-muted-foreground">এখনো কোনো ফলাফল প্রকাশিত হয়নি।</p>}
          </div>
        </section>}
        {live && !leaderboardQuery.isLoading && leaderboardQuery.data && !leaderboardQuery.data.available && <p className="mt-6 rounded-xl border bg-card p-4 text-sm text-muted-foreground">Leaderboard পরীক্ষার নির্ধারিত সময় শেষ হলে প্রকাশিত হবে।</p>}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold text-primary">Answer Review</h2><p className="text-sm text-muted-foreground">{live && !answerReviewReady ? "পরীক্ষার সময় শেষ ও ফলাফল প্রকাশিত হলে উত্তরসূচি দেখা যাবে।" : "প্রতিটি প্রশ্নের উত্তর ও ব্যাখ্যা দেখে নাও।"}</p></div><span className="text-xs text-muted-foreground">{live && !answerReviewReady ? "Pending" : liveReviewQuery.isLoading ? "Loading…" : `${details.length} Questions`}</span></div>
        {live && !answerReviewReady ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            পরীক্ষার নির্ধারিত সময় শেষ এবং Admin ফলাফল প্রকাশ না করা পর্যন্ত সঠিক উত্তর ও ব্যাখ্যা দেখানো হবে না।
          </div>
        ) : liveReviewQuery.isLoading ? (
          <p role="status" className="mt-4 rounded-xl border bg-card p-4 text-sm text-muted-foreground">উত্তরসূচি লোড হচ্ছে…</p>
        ) : liveReviewQuery.error ? (
          <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">উত্তরসূচি এখন পাওয়া যাচ্ছে না। পরে আবার চেষ্টা করো।</p>
        ) : (
        <div role="region" aria-label="Question-by-question answer review" className="answer-review-list mt-4 space-y-3">
          {details.map((d,i)=>{const right=d.picked===d.correct;return <div key={d.id??i} className="answer-review-item rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition hover:shadow-md sm:p-5"><div className="flex items-start gap-3"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${d.picked===null?"bg-muted text-muted-foreground":right?"bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300":"bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"}`}>{i+1}</span><div className="min-w-0 flex-1"><p className="break-words font-semibold leading-relaxed [overflow-wrap:anywhere]"><MathText>{d.question}</MathText></p><div className="mt-3 grid gap-2 sm:grid-cols-2">{d.options.map((option,j)=><div key={j} className={`min-w-0 break-words rounded-lg border px-3 py-2 text-sm [overflow-wrap:anywhere] ${j===d.correct?"border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200":j===d.picked?"border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200":"text-muted-foreground"}`}>{ "ABCD"[j]}. <MathText>{option}</MathText>{j===d.correct?" · Correct":j===d.picked?" · Your answer":""}</div>)}</div>{d.explanation&&<p className="mt-3 rounded-lg bg-secondary/70 p-3 text-sm leading-relaxed"><b>ব্যাখ্যা:</b> <MathText>{d.explanation}</MathText></p>}</div></div></div>})}
        </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-sm sm:p-5"><Link to="/subjects" search={{s:subject}} className={btn}>Practice Again</Link><Link to="/dashboard" className={btnLight}>My Dashboard</Link></div>
      </div>
    </div>
  );
}
