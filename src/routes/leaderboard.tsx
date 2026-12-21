import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Trophy, Medal } from "lucide-react";
import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { PageTitle, meta } from "@/components/site-shell";
import { Leaderboard } from "./live-exams";

const db = supabase as unknown as SupabaseClient;
type RoutineEventResult = { id: string; subject_bn: string; stage: number; sequence_no: number; total_marks: number | null };

export const Route = createFileRoute("/leaderboard")({
  head: () => meta("Leaderboard", "Published live exam and SSC model test rankings."),
  component: () => <RequireAuth><LeaderboardPage /></RequireAuth>,
});

function RoutineLeaderboard({ eventId }: { eventId: string }) {
  const { t, lang } = useLang();
  const { data, isLoading, error } = useQuery({
    queryKey: ["routine-exam-leaderboard", eventId],
    queryFn: async () => {
      const { data, error } = await db.rpc("get_routine_exam_leaderboard", { _event_id: eventId });
      if (error) throw error;
      return (data ?? []) as { rank: number; student_name: string; score: number; total: number; is_me: boolean }[];
    },
    staleTime: 15_000,
  });
  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(value);
  if (isLoading) return <p role="status" className="p-5 text-sm text-muted-foreground">লিডারবোর্ড লোড হচ্ছে…</p>;
  if (error) return <p role="alert" className="p-5 text-sm text-destructive">লিডারবোর্ড লোড করা যায়নি: {error.message}</p>;
  if (!data?.length) return <p role="status" className="p-5 text-sm text-muted-foreground">এখনো কোনো প্রকাশিত ফলাফল নেই।</p>;
  return <div className="grid gap-2 p-3 sm:p-4">
    {data.map(entry => <article key={entry.rank + "-" + entry.student_name} className={"flex min-w-0 items-center gap-3 rounded-xl border p-3 " + (entry.is_me ? "border-primary/40 bg-primary/5" : "border-border bg-card")}>
      <span className={"grid h-10 w-10 shrink-0 place-items-center rounded-full font-black " + (entry.rank === 1 ? "bg-amber-100 text-amber-800" : "bg-muted text-foreground")}>{entry.rank === 1 ? <Medal className="h-5 w-5"/> : "#" + number(entry.rank)}</span>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold">{entry.student_name}{entry.is_me && <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">তুমি</span>}</p><p className="text-xs text-muted-foreground">{t("Rank", "মেধাস্থান")} #{number(entry.rank)}</p></div>
      <div className="text-right"><p className="text-lg font-black tabular-nums">{number(Number(entry.score))}</p><p className="text-[10px] text-muted-foreground">/ {number(Number(entry.total))}</p></div>
    </article>)}
  </div>;
}

function LeaderboardPage() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [selectedResult, setSelectedResult] = useState("");
  const { data: exams = [], isLoading: examsLoading, error: examsError } = useQuery({
    queryKey: ["published-leaderboard-exams"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase.from("live_exams")
        .select("id,title,subject,ends_at,show_result")
        .eq("status", "published").eq("show_result", true).lte("ends_at", now)
        .order("ends_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });
  const { data: routineEvents = [], isLoading: routineLoading, error: routineError } = useQuery({
    queryKey: ["published-routine-leaderboard-events", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: attempts, error: attemptError } = await db.from("routine_exam_attempts")
        .select("routine_event_id").eq("user_id", user!.id).eq("status", "graded");
      if (attemptError) throw attemptError;
      const ids = [...new Set((attempts ?? []).map(row => row.routine_event_id))];
      if (!ids.length) return [] as RoutineEventResult[];
      const { data, error } = await db.from("routine_events")
        .select("id,subject_bn,stage,sequence_no,total_marks").in("id", ids)
        .eq("status", "published").order("stage").order("sequence_no");
      if (error) throw error;
      return (data ?? []) as RoutineEventResult[];
    },
    staleTime: 15_000,
  });
  const routineKey = (id: string) => "routine:" + id;
  const liveKey = (id: string) => "live:" + id;
  const routineId = selectedResult.startsWith("routine:") ? selectedResult.slice(8) : "";
  const liveId = selectedResult.startsWith("live:") ? selectedResult.slice(5) : "";
  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(value);
  const hasResults = exams.length > 0 || routineEvents.length > 0;
  return <>
    <PageTitle title={t("Student Leaderboard", "শিক্ষার্থী লিডারবোর্ড")} sub={t("Published rankings from completed live exams and routine model tests.", "সম্পন্ন Live Exam ও Routine Model Test-এর প্রকাশিত ফলাফল ও মেধাতালিকা।")} />
    <main className="leaderboard-page mx-auto max-w-5xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-sky-50 p-4 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><Trophy className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1"><h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">প্রকাশিত পরীক্ষার ফলাফল</h2><p className="text-sm text-slate-600 dark:text-slate-300">Live Exam এবং Model Test—দুই ধরনের ফলাফল এখানেই পাওয়া যাবে।</p></div>
        <span className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-indigo-200">{number(exams.length + routineEvents.length)}টি ফলাফল</span>
      </section>
      {examsLoading || routineLoading ? <div role="status" className="skeleton h-36 rounded-2xl"/> : examsError || routineError ? <div role="alert" className="error-state">{(examsError ?? routineError)?.message}</div> : hasResults ? <>
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <label htmlFor="leaderboard-result-select" className="mb-2 block text-sm font-extrabold">পরীক্ষা নির্বাচন করো</label>
          <select id="leaderboard-result-select" value={selectedResult} onChange={e => setSelectedResult(e.target.value)} className="form-control-premium w-full border border-border bg-background px-4 py-3 text-sm font-semibold">
            <option value="">একটি পরীক্ষা নির্বাচন করো</option>
            {routineEvents.length > 0 && <optgroup label="SSC Model Test 2027">{routineEvents.map(event => <option key={event.id} value={routineKey(event.id)}>{event.subject_bn} · Step {event.stage} · Test {event.sequence_no}</option>)}</optgroup>}
            {exams.length > 0 && <optgroup label="Live Exam">{exams.map(exam => <option key={exam.id} value={liveKey(exam.id)}>{exam.title} · {new Date(exam.ends_at).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US")}</option>)}</optgroup>}
          </select>
          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><CalendarCheck className="h-4 w-4"/>শুধু প্রকাশিত ফলাফল দেখানো হচ্ছে।</div>
        </section>
        {routineId && <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><RoutineLeaderboard eventId={routineId}/></section>}
        {liveId && <section className="min-w-0 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-5"><Leaderboard examId={liveId}/></section>}
        {!selectedResult && <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">উপরের তালিকা থেকে পরীক্ষা নির্বাচন করলে মেধাতালিকা দেখা যাবে।</p>}
      </> : <section role="status" className="rounded-2xl border border-dashed border-border bg-card p-8 text-center"><Trophy className="mx-auto h-10 w-10 text-muted-foreground"/><h2 className="mt-3 text-lg font-extrabold">এখনো কোনো প্রকাশিত ফলাফল নেই</h2><p className="mt-1 text-sm text-muted-foreground">Admin Written খাতা মূল্যায়ন করে ফলাফল প্রকাশ করলে এখানে Model Test-এর মেধাতালিকা দেখা যাবে।</p></section>}
    </main>
  </>;
}
