import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, ChevronRight, Clock3, Radio, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { playUiSound } from "@/lib/sound-effects";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, meta } from "@/components/site-shell";

const db = supabase as unknown as SupabaseClient;

type LeaderboardEntry = {
  rank: number;
  student_name: string;
  score: number;
  total: number;
  is_me: boolean;
};

export const Route = createFileRoute("/live-exams")({
  head: () => meta("Live Exams", "Join scheduled SSC live examinations and review your results."),
  component: () => <RequireAuth><LiveExams /></RequireAuth>,
});

export function Leaderboard({ examId }: { examId: string }) {
  const { t, lang } = useLang();
  const { data, isLoading, error } = useQuery({
    queryKey: ["live-exam-leaderboard", examId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_live_exam_leaderboard", { _exam_id: examId });
      if (error) throw error;
      return (Array.isArray(data) ? data : []) as LeaderboardEntry[];
    },
  });
  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(value);

  return (
    <section id="leaderboard" className="live-leaderboard mt-4 overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50 via-white to-blue-50">
      <div className="flex items-center gap-3 border-b border-amber-100 px-4 py-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700"><Trophy className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h4 className="font-extrabold text-slate-900">{t("Exam Leaderboard", "পরীক্ষার লিডারবোর্ড")}</h4>
          <p className="text-xs text-slate-600">{t("Published student names and scores", "প্রকাশিত শিক্ষার্থীদের নাম ও প্রাপ্ত নম্বর")}</p>
        </div>
      </div>
      {isLoading ? <p role="status" aria-live="polite" className="px-4 py-5 text-sm text-slate-500">{t("Loading ranking…", "র‍্যাঙ্কিং লোড হচ্ছে…")}</p>
      : error ? <p role="alert" className="px-4 py-5 text-sm text-rose-700">{t("Leaderboard could not be loaded.", "লিডারবোর্ড লোড করা যায়নি।")}</p>
      : data?.length ? (
        <div className="leaderboard-student-list grid min-w-0 gap-2.5 p-3">
          {data.map(entry => (
            <article key={`${entry.rank}-${entry.student_name}`} className={`leaderboard-student-card min-w-0 items-center gap-2 rounded-2xl border p-3 sm:p-4 ${entry.is_me ? "is-current-student" : ""}`}>
              <span className={`leaderboard-rank grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-black tabular-nums ${entry.rank === 1 ? "is-first" : ""}`}>#{number(entry.rank)}</span>
              <div className="min-w-0 flex-1">
                <p className="leaderboard-student-name min-w-0 text-sm font-extrabold sm:text-base">{entry.student_name || t("Student", "শিক্ষার্থী")}{entry.is_me ? <span className="ml-2 inline-flex rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold text-white">{t("YOU", "তুমি")}</span> : null}</p>
                <p className="leaderboard-position mt-1 text-[11px] font-semibold sm:text-xs">{t("Rank", "অবস্থান")} #{number(entry.rank)}</p>
              </div>
              <div className="leaderboard-score shrink-0 rounded-xl px-2 py-2 text-right">
                <strong className="block text-base font-black tabular-nums">{number(Number(entry.score))}</strong>
                <span className="block text-[10px] font-bold">{t("out of", "মোট")} {number(Number(entry.total))}</span>
              </div>
            </article>
          ))}
        </div>
      ) : <p role="status" className="px-4 py-5 text-sm text-slate-500">{t("No submitted results yet.", "এখনো কোনো জমা দেওয়া ফলাফল নেই।")}</p>}
    </section>
  );
}

function LiveExams() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["live-exam-page", user?.id],
    enabled: !!user?.id,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const [exams, attempts] = await Promise.all([
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark, show_result").eq("status", "published").is("routine_event_id", null).order("starts_at", { ascending: false }).limit(100),
        supabase.from("live_exam_attempts").select("id, exam_id, submitted_at, score").eq("user_id", user!.id),
      ]);
      if (exams.error) throw exams.error;
      if (attempts.error) throw attempts.error;
      return { exams: exams.data ?? [], attempts: attempts.data ?? [] };
    },
  });
  const routineLiveQuery = useQuery({
    queryKey: ["routine-live-exams", user?.id],
    enabled: !!user?.id,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const { data: schedules, error: scheduleError } = await db.from("live_exams")
        .select("id,routine_event_id,batch,title,starts_at,ends_at,duration_minutes,status,mcq_duration_minutes,written_duration_minutes,submission_grace_minutes")
        .not("routine_event_id", "is", null).eq("status", "published")
        .order("starts_at", { ascending: false }).limit(100);
      if (scheduleError) throw scheduleError;
      const rows = schedules ?? [];
      if (!rows.length) return [];
      const eventIds = rows.map(row => row.routine_event_id).filter((id): id is string => !!id);
      const [events, attempts] = await Promise.all([
        db.from("routine_events").select("id,subject_bn,sequence_no,stage,total_marks,set_label,set_no").in("id", eventIds),
        db.from("routine_exam_attempts").select("id,routine_event_id,status,started_at,submitted_at,total_score,mcq_score,written_score")
          .eq("user_id", user!.id).in("routine_event_id", eventIds),
      ]);
      if (events.error) throw events.error;
      if (attempts.error) throw attempts.error;
      const eventMap = new Map((events.data ?? []).map(event => [event.id, event]));
      const sortedAttempts = [...(attempts.data ?? [])].sort((a, b) => {
        const submittedPriority = Number(!!b.submitted_at) - Number(!!a.submitted_at);
        if (submittedPriority !== 0) return submittedPriority;
        const aTime = new Date(a.submitted_at ?? a.started_at ?? 0).getTime();
        const bTime = new Date(b.submitted_at ?? b.started_at ?? 0).getTime();
        return bTime - aTime;
      });
      const attemptMap = new Map();
      for (const attempt of sortedAttempts) {
        if (!attemptMap.has(attempt.routine_event_id)) attemptMap.set(attempt.routine_event_id, attempt);
      }
      return rows.map(schedule => ({
        ...schedule,
        event: schedule.routine_event_id ? eventMap.get(schedule.routine_event_id) : undefined,
        attempt: schedule.routine_event_id ? attemptMap.get(schedule.routine_event_id) : undefined,
      }));
    },
    refetchInterval: 15_000,
  });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const previousActiveIds = useRef<string[] | null>(null);
  const liveExams = useMemo(() => (data?.exams ?? []).filter(ex => {
    const ended = new Date(ex.ends_at).getTime() < now;
    const attempt = data?.attempts.find(item => item.exam_id === ex.id);
    return !ended || !!attempt || (ex.show_result && ended);
  }), [data?.exams, data?.attempts, now]);
  const routineSchedules = routineLiveQuery.data ?? [];
  const routineActiveCount = routineSchedules.filter(ex => now >= new Date(ex.starts_at).getTime() && now <= new Date(ex.ends_at).getTime()).length;
  const ordinaryActiveCount = liveExams.filter(ex => now >= new Date(ex.starts_at).getTime() && now <= new Date(ex.ends_at).getTime()).length;
  const activeCount = ordinaryActiveCount + routineActiveCount;
  const upcomingCount = liveExams.filter(ex => new Date(ex.starts_at).getTime() > now && !data?.attempts.some(a => a.exam_id === ex.id && a.submitted_at)).length
    + routineSchedules.filter(ex => new Date(ex.starts_at).getTime() > now && !ex.attempt?.submitted_at).length;
  const completedCount = liveExams.filter(ex => data?.attempts.some(a => a.exam_id === ex.id && a.submitted_at)).length
    + routineSchedules.filter(ex => !!ex.attempt?.submitted_at).length;
  const activeExamIds = [
    ...liveExams.filter(ex => now >= new Date(ex.starts_at).getTime() && now <= new Date(ex.ends_at).getTime()).map(ex => ex.id),
    ...routineSchedules.filter(ex => now >= new Date(ex.starts_at).getTime() && now <= new Date(ex.ends_at).getTime()).map(ex => ex.id),
  ];
  const activeExamKey = activeExamIds.join("|");
  useEffect(() => {
    if (isLoading || routineLiveQuery.isLoading) return;
    const nextIds = activeExamKey ? activeExamKey.split("|") : [];
    const previous = previousActiveIds.current;
    if (previous !== null && nextIds.some(id => !previous.includes(id))) playUiSound("live");
    previousActiveIds.current = nextIds;
  }, [isLoading, routineLiveQuery.isLoading, activeExamKey]);
  return <div className="live-exam-page">
    <PageTitle title={t("Live Examination Arena", "লাইভ পরীক্ষা")} sub={t("Join a scheduled exam when it opens. Your submitted results remain available in your dashboard.", "নির্ধারিত পরীক্ষা চালু হলে অংশ নাও। জমা দেওয়া ফলাফল Dashboard-এ পাবে।")} />
    <main className="exam-hub mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      {activeCount > 0 && <section className="live-exam-now-banner" role="status" aria-live="polite">
        <span className="live-exam-now-pulse" aria-hidden="true"><Radio /></span>
        <span className="live-exam-now-copy"><strong>{t("LIVE EXAM IS ON", "লাইভ পরীক্ষা চলছে")}</strong><small>{t("An exam is open right now. Join from the active exam card below.", "এখন পরীক্ষা চালু আছে। নিচের Active Exam কার্ড থেকে Join করো।")}</small></span>
        <span className="live-exam-now-count">{activeCount} {t("LIVE", "চলছে")}</span>
      </section>}
      <section className="exam-hub-overview live-exam-stats grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label={t("Live exam overview", "লাইভ পরীক্ষার সারসংক্ষেপ")}>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><Radio /></span><strong>{liveExams.length + routineSchedules.length}</strong><span>{t("Published exams", "প্রকাশিত পরীক্ষা")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><CalendarClock /></span><strong>{activeCount}</strong><span>{t("Open now", "এখন চালু")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><Clock3 /></span><strong>{upcomingCount}</strong><span>{t("Upcoming", "আসন্ন")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><CheckCircle2 /></span><strong>{completedCount}</strong><span>{t("Completed", "সম্পন্ন")}</span></div>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="eyebrow mb-1">{t("ROUTINE-BASED EXAMS", "রুটিনভিত্তিক পরীক্ষা")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Scheduled Model Tests", "নির্ধারিত মডেল টেস্ট")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("MCQ, CQ and short questions from the published routine.", "প্রকাশিত রুটিনের MCQ, CQ ও Short Question দিয়ে পরীক্ষা।")}</p></div><Link to="/model-test-2027" className={btnLight}>{t("View routine", "রুটিন দেখো")}</Link></div>
        {routineLiveQuery.isLoading ? <p role="status" className="rounded-xl border border-border p-4 text-sm text-muted-foreground">{t("Loading routine live exams…", "রুটিনভিত্তিক Live Exam লোড হচ্ছে…")}</p>
        : routineLiveQuery.error ? <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{routineLiveQuery.error.message}</p>
        : routineSchedules.length ? <div className="grid gap-3">{routineSchedules.map(ex => {
          const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
          const attempt = ex.attempt;
          const resumable = attempt?.status === "in_progress";
          const active = now >= start && now <= end;
          const ended = now > end;
          const event = ex.event;
          return <article key={ex.id} className="exam-live-card exam-live-card-routine">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className={`exam-live-status ${attempt?.submitted_at ? "is-done" : active || resumable ? "is-live" : ended ? "is-ended" : "is-upcoming"}`}>{attempt?.submitted_at ? t("COMPLETED", "জমা হয়েছে") : active || resumable ? <><Radio className="live-status-radio" />{t("LIVE NOW", "চলছে")}</> : ended ? t("FINISHED", "শেষ") : t("UPCOMING", "আসন্ন")}</span><span className="exam-live-duration"><Clock3 />{ex.duration_minutes} min</span></div>
            <h3>{event?.subject_bn ?? ex.title} · {event?.set_label ?? (event?.set_no ? "Set " + event.set_no : "")}</h3>
            <p className="exam-live-subject">{t("Step", "ধাপ")} {event?.stage ?? "—"} <span>·</span> {t("Test", "টেস্ট")} {event?.sequence_no ?? "—"} <span>·</span> {ex.batch === "boys" ? t("Boys' Batch", "ছেলেদের ব্যাচ") : t("Girls' Batch", "মেয়েদের ব্যাচ")}</p>
            <div className="exam-live-breakdown" aria-label={t("Exam time breakdown", "পরীক্ষার সময় বিভাজন")}>
              <span className="breakdown-mcq"><b>MCQ</b><strong>{ex.mcq_duration_minutes} min</strong></span>
              <span className="breakdown-written"><b>{t("Written", "লিখিত")}</b><strong>{ex.written_duration_minutes} min</strong></span>
              <span className="breakdown-grace"><b>{t("Upload grace", "আপলোড সময়")}</b><strong>{ex.submission_grace_minutes} min</strong></span>
            </div>
            <div className="exam-live-details">
              <span className="exam-live-detail-start"><CalendarClock /><span><b>{t("Started", "শুরু")}</b><strong>{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</strong></span></span>
              <span className="exam-live-detail-end"><Clock3 /><span><b>{t("Last join", "শেষ সময়")}</b><strong>{new Date(ex.ends_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</strong></span></span>
              <span className="exam-live-detail-total"><CheckCircle2 /><span><b>{t("Total duration", "মোট সময়")}</b><strong>{ex.duration_minutes} min</strong></span></span>
            </div>
            {resumable || active ? <Link to="/model-test-exam/$eventId" params={{eventId: ex.routine_event_id!}} search={{batch: ex.batch}} className={btn + " live-exam-join-cta w-full !border-0 !bg-gradient-to-r !from-emerald-600 !via-teal-600 !to-cyan-600 !text-white !shadow-[0_8px_20px_rgba(13,148,136,0.24)] hover:!from-emerald-700 hover:!via-teal-700 hover:!to-cyan-700"}><Radio className="h-5 w-5" />{resumable ? t("Resume exam", "পরীক্ষা চালিয়ে যাও") : t("Join live exam", "লাইভ পরীক্ষায় অংশ নাও")}<ChevronRight className="h-5 w-5" /></Link>
            : attempt?.submitted_at ? <Link to="/model-test-exam/$eventId" params={{eventId: ex.routine_event_id!}} search={{batch: ex.batch}} className={btnLight + " w-full"}><CheckCircle2 />{attempt.status === "graded" ? t("View result & marked answer", "ফলাফল ও চিহ্নিত খাতা দেখো") + " · " + Number(attempt.total_score ?? 0) + "/" + Number(event?.total_marks ?? 0) : t("View submitted answer", "জমা দেওয়া উত্তর দেখো · ফলাফল অপেক্ষমাণ")}</Link>
            : !ended ? <div className="exam-live-wait">{t("The exam opens at the scheduled time.", "নির্ধারিত সময়ে পরীক্ষা শুরু হবে।")}</div>
            : <div className="exam-live-wait">{t("This routine exam has ended.", "এই পরীক্ষার সময় শেষ হয়েছে।")}</div>}
          </article>;
        })}</div>
        : <div className="empty-state" role="status"><span className="empty-state-icon"><CalendarClock /></span><h3>{t("No routine live exam is scheduled", "এখনো কোনো রুটিনভিত্তিক Live Exam Schedule করা হয়নি")}</h3><p>{t("Published routine tests will appear here after the admin schedules them.", "Admin Routine থেকে Live Exam Schedule করলে এখানে দেখা যাবে।")}</p></div>}
      </section>
      <section className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow mb-1">{t("TEST YOUR READINESS", "নিজেকে যাচাই করো")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Scheduled live exams", "নির্ধারিত লাইভ পরীক্ষা")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Choose an exam and join when it becomes available.", "পরীক্ষা বেছে নাও এবং চালু হলে অংশ নাও।")}</p></div><span className="exam-live-indicator"><i />{t("LIVE ARENA", "লাইভ এরিনা")}</span></section>
      {isLoading ? <div role="status" aria-live="polite" aria-label={t("Loading live exams", "লাইভ পরীক্ষা লোড হচ্ছে")} className="grid gap-4">{[1,2].map(n => <div key={n} className="skeleton h-52" />)}</div>
      : error ? <div className="error-state" role="alert">{error.message}</div>
      : liveExams.length ? <div className="grid gap-4">{liveExams.map(ex => {
        const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
        const attempt = data?.attempts.find(a => a.exam_id === ex.id);
        const resumable = !!attempt && !attempt.submitted_at;
        const active = resumable || (now >= start && now <= end);
        const ended = now > end;
        const leaderboardVisible = !!ex.show_result && ended;
        return <article key={ex.id} className="exam-live-card exam-live-card-open">
          <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className={`exam-live-status ${attempt?.submitted_at ? "is-done" : active ? "is-live" : ended ? "is-ended" : "is-upcoming"}`}>{attempt?.submitted_at ? t("COMPLETED","সম্পন্ন") : active ? <><Radio className="live-status-radio" />{t("LIVE NOW","চলছে")}</> : ended ? t("FINISHED","শেষ") : t("UPCOMING","আসন্ন")}</span><span className="exam-live-indicator"><Radio className="h-3.5 w-3.5" /><i />{t("LIVE EXAM","লাইভ পরীক্ষা")}</span></div><span className="exam-live-duration"><Clock3 />{ex.duration_minutes} min</span></div>
          <h3>{ex.title}</h3>
          <p className="exam-live-subject">{subjectName(ex.subject,lang)}</p>
          <div className="exam-live-details"><span><CalendarClock />{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</span><span>{t("Negative mark", "নেগেটিভ মার্কিং")}: {ex.negative_mark}</span></div>
          {attempt?.submitted_at ? <Link to="/result" search={{id:attempt.id,live:true,timed:false}} className={btnLight+" w-full"}><CheckCircle2 />{t("View result", "ফলাফল দেখো")} · {Number(attempt.score)}</Link>
          : active ? <Link to="/exam/mcq" search={{s:ex.subject,chapter:undefined,set:undefined,exam:ex.id,mode:"practice",routine:undefined,religionTrack:undefined}} className={btn+" w-full"}><Radio />{attempt ? t("Resume exam","পরীক্ষা চালিয়ে যাও") : t("Join live exam","পরীক্ষায় অংশ নাও")}<ChevronRight /></Link>
          : !ended ? <div className="exam-live-wait">{t("The join button will appear when the exam opens.", "পরীক্ষা শুরু হলে অংশ নেওয়ার অপশন আসবে।")}</div>
          : <div className="exam-live-wait">{t("This exam has ended.", "এই পরীক্ষার সময় শেষ হয়েছে।")}</div>}
          {leaderboardVisible && <Link to="/leaderboard" className={btnLight+" mt-3 w-full"}><Trophy />{t("View leaderboard", "লিডারবোর্ড দেখো")}<ChevronRight /></Link>}
          {ended && !leaderboardVisible && <p className="mt-3 text-xs text-slate-500">{t("Results and leaderboard will appear here after the admin publishes them.", "Admin ফলাফল প্রকাশ করলে এখানে লিডারবোর্ড দেখা যাবে।")}</p>}
        </article>;
      })}</div>
      : <div className="empty-state" role="status"><span className="empty-state-icon"><CalendarClock /></span><h3>{t("No scheduled exams right now", "এই মুহূর্তে কোনো নির্ধারিত পরীক্ষা নেই")}</h3><p>{t("Published live exams will appear here. You can practise by subject in the meantime.", "প্রকাশিত Live Exam এখানে দেখা যাবে। এর মধ্যে বিষয়ভিত্তিক অনুশীলন করতে পারো।")}</p><Link to="/exams" className={btn+" mt-4"}>{t("Explore practice", "অনুশীলন দেখো")}<ChevronRight /></Link></div>}
    </main>
  </div>;
}
