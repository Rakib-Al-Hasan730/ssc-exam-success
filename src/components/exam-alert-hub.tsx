import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarClock, CheckCircle2, ChevronRight, Clock3, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

const db = supabase as unknown as SupabaseClient;
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";

type ExamRow = {
  id: string;
  title: string;
  subject: string | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number | null;
  routine_event_id: string | null;
  batch: string | null;
};
type RoutineEvent = {
  id: string;
  subject_bn: string | null;
  sequence_no: number | null;
  stage: number | null;
  set_label: string | null;
  set_no: number | null;
};
type ExamAttempt = { exam_id: string; submitted_at: string | null };
type RoutineAttempt = { routine_event_id: string; submitted_at: string | null; status: string | null };
type AlertExam = ExamRow & { event: RoutineEvent | undefined; submitted: boolean };

const dateKey = (value: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
}).format(value);
const timeLabel = (value: string, lang: string) => new Date(value).toLocaleTimeString(
  lang === "bn" ? "bn-BD" : "en-US",
  { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" },
);
const dateLabel = (value: string, lang: string) => new Date(value).toLocaleDateString(
  lang === "bn" ? "bn-BD" : "en-US",
  { day: "numeric", month: "short", timeZone: "Asia/Dhaka" },
);

function useExamAlerts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["central-exam-alerts", user?.id ?? "guest"],
    queryFn: async (): Promise<AlertExam[]> => {
      const now = new Date();
      const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: rows, error } = await supabase
        .from("live_exams")
        .select("id,title,subject,starts_at,ends_at,duration_minutes,routine_event_id,batch")
        .eq("status", "published")
        .gte("ends_at", cutoff)
        .lte("starts_at", future)
        .order("starts_at", { ascending: true })
        .limit(40);
      if (error) throw error;
      const exams = (rows ?? []) as ExamRow[];
      if (!exams.length) return [];
      const eventIds = exams.map(row => row.routine_event_id).filter((id): id is string => !!id);
      const [eventsResult, attemptsResult, routineAttemptsResult] = await Promise.all([
        eventIds.length
          ? db.from("routine_events").select("id,subject_bn,sequence_no,stage,set_label,set_no").in("id", eventIds)
          : Promise.resolve({ data: [], error: null }),
        user?.id
          ? db.from("live_exam_attempts").select("exam_id,submitted_at").eq("user_id", user.id)
          : Promise.resolve({ data: [], error: null }),
        user?.id && eventIds.length
          ? db.from("routine_exam_attempts").select("routine_event_id,submitted_at,status").eq("user_id", user.id).in("routine_event_id", eventIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (eventsResult.error) throw eventsResult.error;
      if (attemptsResult.error) throw attemptsResult.error;
      if (routineAttemptsResult.error) throw routineAttemptsResult.error;
      const eventMap = new Map(((eventsResult.data ?? []) as RoutineEvent[]).map(event => [event.id, event]));
      const attemptMap = new Map(((attemptsResult.data ?? []) as ExamAttempt[]).map(attempt => [attempt.exam_id, attempt]));
      const routineAttemptMap = new Map(((routineAttemptsResult.data ?? []) as RoutineAttempt[]).map(attempt => [attempt.routine_event_id, attempt]));
      return exams.map(exam => ({
        ...exam,
        event: exam.routine_event_id ? eventMap.get(exam.routine_event_id) : undefined,
        submitted: exam.routine_event_id
          ? !!routineAttemptMap.get(exam.routine_event_id)?.submitted_at
          : !!attemptMap.get(exam.id)?.submitted_at,
      }));
    },
    refetchInterval: 60_000,
    staleTime: 20_000,
  });
}

function getExamState(exam: AlertExam, now: number) {
  const start = new Date(exam.starts_at).getTime();
  const end = new Date(exam.ends_at).getTime();
  if (exam.submitted) return "completed" as const;
  if (now >= start && now <= end) return "live" as const;
  if (now < start && start - now <= 30 * 60_000) return "soon" as const;
  if (now < start) return "upcoming" as const;
  return "ended" as const;
}

function ExamAction({ exam, state }: { exam: AlertExam; state: ReturnType<typeof getExamState> }) {
  const { t } = useLang();
  if (exam.routine_event_id) {
    const href = `/model-test-exam/${exam.routine_event_id}?batch=${encodeURIComponent(exam.batch ?? "boys")}`;
    if (state === "live") return <a href={href} className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></a>;
    if (state === "completed") return <a href={href} className="exam-alert-action is-secondary">{t("View submission", "জমা দেওয়া উত্তর দেখো")}<ChevronRight /></a>;
    return <a href="/model-test-2027" className="exam-alert-action is-secondary">{t("View routine", "রুটিন দেখো")}<ChevronRight /></a>;
  }
  const href = `/exam/mcq?s=${encodeURIComponent(exam.subject ?? "")}&exam=${encodeURIComponent(exam.id)}&mode=practice`;
  if (state === "live") return <a href={href} className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></a>;
  if (state === "completed") return <Link to="/live-exams" className="exam-alert-action is-secondary">{t("View exam", "পরীক্ষা দেখো")}<ChevronRight /></Link>;
  return <Link to="/live-exams" className="exam-alert-action is-secondary">{t("Exam details", "পরীক্ষার বিস্তারিত")}<ChevronRight /></Link>;
}

function ExamAlertList({ exams, now, lang, compact = false }: { exams: AlertExam[]; now: number; lang: string; compact?: boolean }) {
  const { t } = useLang();
  return <div className={compact ? "exam-alert-list is-compact" : "exam-alert-list"}>
    {exams.map(exam => {
      const state = getExamState(exam, now);
      const title = exam.event?.subject_bn || exam.title;
      const subtitle = exam.event
        ? `${t("Step", "ধাপ")} ${exam.event.stage ?? "—"} · ${t("Test", "টেস্ট")} ${exam.event.sequence_no ?? "—"} · ${exam.batch === "girls" ? t("Girls' batch", "মেয়েদের ব্যাচ") : t("Boys' batch", "ছেলেদের ব্যাচ")}`
        : exam.subject ?? t("Scheduled examination", "নির্ধারিত পরীক্ষা");
      const status = state === "live" ? t("LIVE NOW", "এখন চলছে")
        : state === "soon" ? t("STARTING SOON", "শিগগিরই শুরু")
        : state === "completed" ? t("SUBMITTED", "জমা হয়েছে")
        : state === "ended" ? t("ENDED", "সময় শেষ")
        : t("UPCOMING", "আসন্ন");
      const start = new Date(exam.starts_at).getTime();
      const remaining = Math.max(0, start - now);
      const remainingLabel = remaining >= 60 * 60_000
        ? `${Math.floor(remaining / 3_600_000)}${t("h", "ঘণ্টা")} ${Math.floor((remaining % 3_600_000) / 60_000)}${t("m", "মি.")}`
        : `${Math.max(1, Math.ceil(remaining / 60_000))} ${t("min left", "মিনিট বাকি")}`;
      return <article key={exam.id} className={`exam-alert-card state-${state}`}>
        <div className="exam-alert-card-main">
          <div className="exam-alert-title-row">
            <h3>{title}</h3>
            <span className={`exam-alert-status status-${state}`}>{status}</span>
          </div>
          <p className="exam-alert-subtitle">{subtitle}</p>
          <div className="exam-alert-meta">
            <span><CalendarClock />{dateLabel(exam.starts_at, lang)} · {timeLabel(exam.starts_at, lang)}</span>
            <span><Clock3 />{exam.duration_minutes ?? "—"} {t("min", "মিনিট")}</span>
          </div>
          {state === "live" ? <p className="exam-alert-live-note"><span />{t("Your exam is open now. Join before the closing time.", "পরীক্ষা এখন চালু। সময় শেষ হওয়ার আগে অংশ নাও।")}</p>
            : state === "soon" ? <p className="exam-alert-countdown">{t("Starts in", "শুরু হবে")} {remainingLabel}</p>
            : state === "upcoming" ? <p className="exam-alert-next-note">{t("Starts", "শুরু")} {remainingLabel}</p>
            : state === "completed" ? <p className="exam-alert-done-note">{t("Your submission has been recorded.", "তোমার উত্তর জমা হয়েছে।")}</p>
            : <p className="exam-alert-next-note">{t("Exam window has closed.", "পরীক্ষার সময় শেষ হয়েছে।")}</p>}
        </div>
        {!compact && <ExamAction exam={exam} state={state} />}
      </article>;
    })}
  </div>;
}

export function ExamAlertHub() {
  const { t, lang } = useLang();
  const { data = [], isLoading, isError } = useExamAlerts();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = dateKey(new Date(now));
  const todays = useMemo(() => data.filter(exam =>
    dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now) === "live"
  ), [data, today, now]);
  const active = todays.filter(exam => getExamState(exam, now) === "live");
  const soon = todays.filter(exam => getExamState(exam, now) === "soon");
  const nextScheduled = data.filter(exam => new Date(exam.starts_at).getTime() > now);
  const visible = todays.length ? todays.slice(0, 3) : nextScheduled.slice(0, 2);
  return <section className="exam-alert-hub page-container" aria-labelledby="exam-alert-heading">
    <div className="exam-alert-hub-shell">
      <div className="exam-alert-hub-heading">
        <div className="exam-alert-heading-copy">
          <span className="exam-alert-kicker"><Sparkles />{t("SMART EXAM UPDATES", "স্মার্ট পরীক্ষা আপডেট")}</span>
          <h2 id="exam-alert-heading">{todays.length ? t("Today's exams", "আজকের পরীক্ষাসমূহ") : t("Exam schedule", "পরীক্ষার সময়সূচি")}</h2>
          <p>{todays.length ? t("Everything you need to know before your next exam.", "আজকের পরীক্ষা, সময় ও অংশ নেওয়ার তথ্য এক জায়গায়।") : t("Stay ready for the next scheduled examination.", "পরবর্তী পরীক্ষার সময় জেনে প্রস্তুত থাকো।")}</p>
        </div>
        <div className="exam-alert-summary">
          <span><strong>{todays.length}</strong><small>{t("Today", "আজ")}</small></span>
          <span><strong>{active.length}</strong><small>{t("Live", "চলছে")}</small></span>
          <span><strong>{soon.length}</strong><small>{t("Soon", "শিগগিরই")}</small></span>
        </div>
      </div>
      {isLoading ? <div className="exam-alert-loading" role="status">{t("Checking today's exam schedule…", "আজকের পরীক্ষার সময়সূচি দেখা হচ্ছে…")}</div>
        : isError ? <div className="exam-alert-empty" role="status">{t("Exam updates are temporarily unavailable. Please check the Live Exam page.", "পরীক্ষার আপডেট এখন পাওয়া যাচ্ছে না। Live Exam পেজ দেখো।")}</div>
        : visible.length ? <ExamAlertList exams={visible} now={now} lang={lang} />
        : <div className="exam-alert-empty"><CheckCircle2 />{t("No exam is scheduled for today or the next 7 days.", "আজ বা আগামী ৭ দিনে কোনো পরীক্ষা নির্ধারিত নেই।")}</div>}
      <div className="exam-alert-hub-footer">
        <span>{t("Times shown in Bangladesh time (BDT).", "সব সময় বাংলাদেশ সময় অনুযায়ী দেখানো হচ্ছে।")}</span>
        <Link to="/live-exams">{t("View all exams", "সব পরীক্ষা দেখো")}<ChevronRight /></Link>
      </div>
    </div>
  </section>;
}

export function ExamAlertBell() {
  const { t, lang } = useLang();
  const { data = [] } = useExamAlerts();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = dateKey(new Date(now));
  const todays = data.filter(exam =>
    dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now) === "live"
  );
  const urgent = todays.filter(exam => ["live", "soon"].includes(getExamState(exam, now)));
  const count = urgent.length;
  return <div className="exam-alert-bell-wrap">
    <button type="button" className="exam-alert-bell" aria-label={t("Exam alerts", "পরীক্ষার নোটিফিকেশন")} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Bell />
      {count > 0 && <span className="exam-alert-bell-count">{count > 9 ? "9+" : count}</span>}
    </button>
    {open && <div className="exam-alert-popover" role="dialog" aria-label={t("Exam alerts", "পরীক্ষার নোটিফিকেশন")}>
      <div className="exam-alert-popover-head"><div><strong>{t("Exam alerts", "পরীক্ষার নোটিফিকেশন")}</strong><small>{t("Today's schedule", "আজকের সময়সূচি")}</small></div><span>{todays.length}</span></div>
      {todays.length ? <ExamAlertList exams={todays.slice(0, 4)} now={now} lang={lang} compact /> : <p className="exam-alert-popover-empty">{t("No exam scheduled for today.", "আজ কোনো পরীক্ষা নির্ধারিত নেই।")}</p>}
      <Link to="/live-exams" onClick={() => setOpen(false)}>{t("Open Exam Hub", "Exam Hub দেখো")}<ChevronRight /></Link>
    </div>}
  </div>;
}
