import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarClock, CheckCircle2, ChevronRight, Clock3, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";

const db = supabase as unknown as SupabaseClient;

type ExamRow = {
  id: string; title: string; subject: string | null; starts_at: string; ends_at: string;
  duration_minutes: number | null; routine_event_id: string | null; batch: string | null;
};
type RoutineEventRow = {
  id: string; subject_bn: string | null; sequence_no: number | null; stage: number | null;
  set_label: string | null; set_no: number | null; girls_exam_date: string; boys_exam_date: string;
  duration_minutes: number | null;
};
type RoutineEvent = {
  id: string; subject_bn: string | null; sequence_no: number | null; stage: number | null;
  set_label: string | null; set_no: number | null;
};
type ExamAttempt = { exam_id: string; submitted_at: string | null };
type RoutineAttempt = { routine_event_id: string; batch: string | null; submitted_at: string | null; status: string | null };
type AlertExam = {
  id: string; source: "live" | "routine"; title: string; subject: string | null;
  starts_at: string; ends_at: string; duration_minutes: number | null;
  routine_event_id: string | null; batch: string | null; routine_date: string | null;
  event: RoutineEvent | null; submitted: boolean;
};
type ExamState = "live" | "soon" | "hour" | "day" | "upcoming" | "today" | "completed" | "ended";

const dateKey = (value: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
}).format(value);
const dateFromRoutine = (value: string) => new Date(value + "T12:00:00+06:00");
const timeLabel = (value: string, lang: string) => new Date(value).toLocaleTimeString(
  lang === "bn" ? "bn-BD" : "en-US",
  { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" },
);
const dateLabel = (value: string, lang: string) => new Date(value).toLocaleDateString(
  lang === "bn" ? "bn-BD" : "en-US",
  { day: "numeric", month: "short", timeZone: "Asia/Dhaka" },
);
const routineDateLabel = (value: string, lang: string) => dateFromRoutine(value).toLocaleDateString(
  lang === "bn" ? "bn-BD" : "en-US", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" },
);

function useExamAlerts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["central-exam-alerts", user?.id ?? "guest"],
    queryFn: async (): Promise<AlertExam[]> => {
      const now = new Date();
      const today = dateKey(now);
      const until = dateKey(new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000));
      const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const future = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const [liveResult, programResult] = await Promise.all([
        supabase.from("live_exams")
          .select("id,title,subject,starts_at,ends_at,duration_minutes,routine_event_id,batch")
          .eq("status", "published").gte("ends_at", cutoff).lte("starts_at", future)
          .order("starts_at", { ascending: true }).limit(60),
        db.from("exam_programs").select("id").eq("slug", "ssc-model-test-2027-science")
          .eq("is_published", true).maybeSingle(),
      ]);
      if (liveResult.error) throw liveResult.error;
      if (programResult.error) throw programResult.error;

      const liveRows = (liveResult.data ?? []) as ExamRow[];
      let routineRows: RoutineEventRow[] = [];
      if (programResult.data?.id) {
        const { data, error } = await db.from("routine_events")
          .select("id,subject_bn,sequence_no,stage,set_label,set_no,girls_exam_date,boys_exam_date,duration_minutes")
          .eq("program_id", programResult.data.id).eq("status", "published")
          .order("girls_exam_date", { ascending: true }).limit(250);
        if (error) throw error;
        routineRows = (data ?? []) as RoutineEventRow[];
      }

      const eventIds = Array.from(new Set([
        ...liveRows.map(row => row.routine_event_id).filter((id): id is string => !!id),
        ...routineRows.map(row => row.id),
      ]));
      const [eventAttemptsResult, liveAttemptsResult, routineAttemptsResult] = await Promise.all([
        eventIds.length
          ? db.from("routine_events").select("id,subject_bn,sequence_no,stage,set_label,set_no").in("id", eventIds)
          : Promise.resolve({ data: [], error: null }),
        user?.id
          ? db.from("live_exam_attempts").select("exam_id,submitted_at").eq("user_id", user.id)
          : Promise.resolve({ data: [], error: null }),
        user?.id && eventIds.length
          ? db.from("routine_exam_attempts").select("routine_event_id,batch,submitted_at,status")
              .eq("user_id", user.id).in("routine_event_id", eventIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (eventAttemptsResult.error) throw eventAttemptsResult.error;
      if (liveAttemptsResult.error) throw liveAttemptsResult.error;
      if (routineAttemptsResult.error) throw routineAttemptsResult.error;

      const eventMap = new Map(((eventAttemptsResult.data ?? []) as RoutineEvent[]).map(event => [event.id, event]));
      const liveAttemptMap = new Map(((liveAttemptsResult.data ?? []) as ExamAttempt[]).map(attempt => [attempt.exam_id, attempt]));
      const routineAttemptMap = new Map(((routineAttemptsResult.data ?? []) as RoutineAttempt[])
        .map(attempt => [attempt.routine_event_id + ":" + (attempt.batch ?? "girls"), attempt]));

      const liveExams: AlertExam[] = liveRows.map(exam => ({
        id: exam.id, source: "live", title: exam.title, subject: exam.subject,
        starts_at: exam.starts_at, ends_at: exam.ends_at, duration_minutes: exam.duration_minutes,
        routine_event_id: exam.routine_event_id, batch: exam.batch, routine_date: null,
        event: exam.routine_event_id ? eventMap.get(exam.routine_event_id) ?? null : null,
        submitted: exam.routine_event_id
          ? !!routineAttemptMap.get(exam.routine_event_id + ":" + (exam.batch ?? "girls"))?.submitted_at
          : !!liveAttemptMap.get(exam.id)?.submitted_at,
      }));

      const routineExams: AlertExam[] = [];
      for (const event of routineRows) {
        const metadata: RoutineEvent = {
          id: event.id, subject_bn: event.subject_bn, sequence_no: event.sequence_no,
          stage: event.stage, set_label: event.set_label, set_no: event.set_no,
        };
        for (const batch of ["girls", "boys"] as const) {
          const routineDate = batch === "girls" ? event.girls_exam_date : event.boys_exam_date;
          const since = dateKey(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000));
          if (!routineDate || routineDate < since || routineDate > until) continue;
          if (liveRows.some(row => row.routine_event_id === event.id && (row.batch ?? "girls") === batch)) continue;
          const attempt = routineAttemptMap.get(event.id + ":" + batch);
          const startsAt = routineDate + "T00:00:00+06:00";
          routineExams.push({
            id: "routine-" + event.id + "-" + batch, source: "routine",
            title: event.subject_bn ?? "Model Test", subject: event.subject_bn,
            starts_at: startsAt, ends_at: routineDate + "T23:59:59+06:00",
            duration_minutes: event.duration_minutes, routine_event_id: event.id, batch,
            routine_date: routineDate, event: metadata, submitted: !!attempt?.submitted_at,
          });
        }
      }
      return [...liveExams, ...routineExams].sort((a, b) => {
        const aTime = a.routine_date ? dateFromRoutine(a.routine_date).getTime() : new Date(a.starts_at).getTime();
        const bTime = b.routine_date ? dateFromRoutine(b.routine_date).getTime() : new Date(b.starts_at).getTime();
        return aTime - bTime;
      });
    },
    refetchInterval: 60_000,
    staleTime: 20_000,
  });
}

function getExamState(exam: AlertExam, now: number): ExamState {
  if (exam.submitted) return "completed";
  if (exam.source === "routine" && exam.routine_date) {
    const today = dateKey(new Date(now));
    if (exam.routine_date === today) return "today";
    return exam.routine_date < today ? "ended" : "upcoming";
  }
  const start = new Date(exam.starts_at).getTime();
  const end = new Date(exam.ends_at).getTime();
  if (now >= start && now <= end) return "live";
  if (now < start) {
    const remaining = start - now;
    if (remaining <= 15 * 60_000) return "soon";
    if (remaining <= 60 * 60_000) return "hour";
    if (remaining <= 24 * 60 * 60_000) return "day";
    return "upcoming";
  }
  return "ended";
}

function ExamAction({ exam, state }: { exam: AlertExam; state: ExamState }) {
  const { t } = useLang();
  if (exam.routine_event_id) {
    if (exam.source === "routine") {
      return <Link to="/model-test-event/$eventId" params={{ eventId: exam.routine_event_id }}
        search={{ batch: exam.batch === "boys" ? "boys" : "girls" }}
        className="exam-alert-action is-secondary">
        {state === "completed" ? t("View submission", "জমা দেওয়া উত্তর দেখো") : t("Open model test", "মডেল টেস্ট দেখো")}<ChevronRight />
      </Link>;
    }
    const href = "/model-test-exam/" + exam.routine_event_id + "?batch=" + encodeURIComponent(exam.batch ?? "boys");
    if (state === "live") return <a href={href} className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></a>;
    if (state === "completed") return <a href={href} className="exam-alert-action is-secondary">{t("View submission", "জমা দেওয়া উত্তর দেখো")}<ChevronRight /></a>;
    return <Link to="/live-exams" className="exam-alert-action is-secondary">{t("View exam", "পরীক্ষা দেখো")}<ChevronRight /></Link>;
  }
  if (state === "live") return <Link to="/exam/mcq"
    search={{ s: exam.subject ?? "", chapter: undefined, set: undefined, exam: exam.id, mode: "practice", routine: undefined, religionTrack: undefined }}
    className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></Link>;
  return <Link to="/live-exams" className="exam-alert-action is-secondary">
    {state === "completed" ? t("View result", "ফলাফল দেখো") : t("Exam details", "পরীক্ষার বিস্তারিত")}<ChevronRight />
  </Link>;
}

function ExamAlertList({ exams, now, lang, compact = false, unreadIds = [] }: { exams: AlertExam[]; now: number; lang: string; compact?: boolean; unreadIds?: string[] }) {
  const { t } = useLang();
  return <div className={compact ? "exam-alert-list is-compact" : "exam-alert-list"}>
    {exams.map(exam => {
      const state = getExamState(exam, now);
      const title = exam.event?.subject_bn || exam.title;
      const subtitle = exam.event
        ? t("Step", "ধাপ") + " " + (exam.event.stage ?? "—") + " · " + t("Test", "টেস্ট") + " " + (exam.event.sequence_no ?? "—") + " · " +
          (exam.batch === "boys" ? t("Boys' batch", "ছেলেদের ব্যাচ") : t("Girls' batch", "মেয়েদের ব্যাচ")) +
          (exam.event.set_label || exam.event.set_no ? " · " + (exam.event.set_label ?? "Set " + exam.event.set_no) : "")
        : exam.subject ?? t("Scheduled examination", "নির্ধারিত পরীক্ষা");
      const status = state === "live" ? t("LIVE NOW", "এখন চলছে")
        : state === "soon" ? t("STARTING SOON", "শিগগিরই শুরু")
        : state === "today" ? t("SCHEDULED TODAY", "আজ নির্ধারিত")
        : state === "hour" ? t("WITHIN 1 HOUR", "১ ঘণ্টার মধ্যে")
        : state === "day" ? t("WITHIN 24 HOURS", "২৪ ঘণ্টার মধ্যে")
        : state === "completed" ? t("SUBMITTED", "জমা হয়েছে")
        : state === "ended" ? t("ENDED", "সময় শেষ")
        : t("UPCOMING", "আসন্ন");
      const remaining = Math.max(0, new Date(exam.starts_at).getTime() - now);
      const remainingLabel = remaining >= 60 * 60_000
        ? Math.floor(remaining / 3_600_000) + t("h", "ঘণ্টা") + " " + Math.floor((remaining % 3_600_000) / 60_000) + t("m", "মি.")
        : Math.max(1, Math.ceil(remaining / 60_000)) + " " + t("min left", "মিনিট বাকি");
      const dateText = exam.routine_date
        ? routineDateLabel(exam.routine_date, lang)
        : dateLabel(exam.starts_at, lang) + " · " + timeLabel(exam.starts_at, lang);
      const visualState = state === "today" ? "today" : state === "hour" || state === "day" ? "upcoming" : state;
      return <article key={exam.id} className={"exam-alert-card state-" + visualState + (unreadIds.includes(exam.id) ? " is-unread" : "")}>
        <div className="exam-alert-card-main">
          <div className="exam-alert-title-row">
            <h3>{title}</h3>
            <span className={"exam-alert-status status-" + visualState}>{status}</span>
          </div>
          <p className="exam-alert-subtitle">{subtitle}</p>
          <div className="exam-alert-meta">
            <span><CalendarClock />{dateText}</span>
            <span><Clock3 />{exam.duration_minutes ?? "—"} {t("min", "মিনিট")}</span>
          </div>
          {state === "live" ? <p className="exam-alert-live-note"><span />{t("Your exam is open now. Join before the closing time.", "পরীক্ষা এখন চালু। সময় শেষ হওয়ার আগে অংশ নাও।")}</p>
            : state === "soon" ? <p className="exam-alert-countdown">{t("Starts in", "শুরু হবে")} {remainingLabel}</p>
            : state === "today" ? <p className="exam-alert-today-note">{t("Scheduled for today. Open the model test page to check availability.", "আজকের রুটিনে পরীক্ষা নির্ধারিত। চালু থাকলে অংশ নিতে পরীক্ষার পেজ খোলো।")}</p>
            : state === "hour" || state === "day" ? <p className="exam-alert-countdown">{t("Reminder", "রিমাইন্ডার")}: {remainingLabel}</p>
            : state === "upcoming" && exam.routine_date ? <p className="exam-alert-next-note">{t("Scheduled date", "নির্ধারিত তারিখ")}: {dateText}</p>
            : state === "upcoming" ? <p className="exam-alert-next-note">{t("Starts", "শুরু হবে")} {remainingLabel}</p>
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
    exam.routine_date === today || (!exam.routine_date && (dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now) === "live"))
  ), [data, today, now]);
  const active = todays.filter(exam => getExamState(exam, now) === "live");
  const soon = todays.filter(exam => ["soon", "hour", "day"].includes(getExamState(exam, now)));
  const nextScheduled = data.filter(exam => getExamState(exam, now) === "upcoming");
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
        <span>{t("Live exam times use Bangladesh time; routine tests show their scheduled date.", "লাইভ পরীক্ষার সময় বাংলাদেশ সময় অনুযায়ী; রুটিন পরীক্ষায় নির্ধারিত তারিখ দেখানো হয়।")}</span>
        <Link to="/live-exams">{t("View all exams", "সব পরীক্ষা দেখো")}<ChevronRight /></Link>
      </div>
    </div>
  </section>;
}

export function ExamAlertBell() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { data = [] } = useExamAlerts();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [readIds, setReadIds] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const storageKey = "rakib-exam-alert-read:" + (user?.id ?? "guest");
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    setStorageReady(false);
    try {
      const saved = window.localStorage.getItem(storageKey);
      setReadIds(saved ? JSON.parse(saved) as string[] : []);
    } catch {
      setReadIds([]);
    }
    setStorageReady(true);
  }, [storageKey]);
  useEffect(() => {
    if (storageReady) window.localStorage.setItem(storageKey, JSON.stringify(readIds.slice(-150)));
  }, [readIds, storageKey, storageReady]);

  const today = dateKey(new Date(now));
  const since = dateKey(new Date(now - 7 * 24 * 60 * 60 * 1000));
  const todays = data.filter(exam =>
    exam.routine_date === today || (!exam.routine_date && (dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now) === "live"))
  );
  const recent = data.filter(exam => exam.routine_date
    ? exam.routine_date >= since && exam.routine_date <= today
    : new Date(exam.starts_at).getTime() >= now - 7 * 24 * 60 * 60 * 1000
  ).sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()).slice(0, 6);
  const unreadIds = recent.filter(exam => !readIds.includes(exam.id)).map(exam => exam.id);
  const count = unreadIds.length;
  const markAllRead = () => setReadIds(previous => Array.from(new Set([...previous, ...recent.map(exam => exam.id)])).slice(-150));
  return <div className="exam-alert-bell-wrap">
    <button type="button" className="exam-alert-bell" aria-label={t("Exam alerts", "পরীক্ষার নোটিফিকেশন")} aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <Bell />
      {count > 0 && <span className="exam-alert-bell-count">{count > 9 ? "9+" : count}</span>}
    </button>
    {open && <div className="exam-alert-popover" role="dialog" aria-label={t("Exam alerts", "পরীক্ষার নোটিফিকেশন")}>
      <div className="exam-alert-popover-head">
        <div><strong>{t("Notification center", "নোটিফিকেশন সেন্টার")}</strong><small>{t("Recent exam updates · 7 days", "সাম্প্রতিক পরীক্ষার আপডেট · ৭ দিন")}</small></div>
        <span>{count} {t("new", "নতুন")}</span>
      </div>
      {count > 0 && <button type="button" className="exam-alert-mark-read" onClick={markAllRead}>{t("Mark all as read", "সব পড়া হয়েছে হিসেবে চিহ্নিত করো")}</button>}
      {recent.length ? <ExamAlertList exams={recent} now={now} lang={lang} compact unreadIds={unreadIds} />
        : <p className="exam-alert-popover-empty">{t("No recent exam updates.", "সাম্প্রতিক কোনো পরীক্ষার আপডেট নেই।")}</p>}
      <Link to="/live-exams" onClick={() => setOpen(false)}>{t("Open Exam Hub", "Exam Hub দেখো")}<ChevronRight /></Link>
    </div>}
  </div>;
}
