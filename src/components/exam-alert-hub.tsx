import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, CalendarClock, CheckCircle2, ChevronRight, Clock3, Radio, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";
import { playLiveExamAnnouncement } from "@/lib/sound-effects";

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
type NotificationSettings = {
  enabled: boolean;
  live_exam_alerts: boolean;
  routine_test_alerts: boolean;
  remind_24h: boolean;
  remind_1h: boolean;
  remind_15m: boolean;
};
const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true, live_exam_alerts: true, routine_test_alerts: true,
  remind_24h: true, remind_1h: true, remind_15m: true,
};
function useNotificationSettings() {
  return useQuery({
    queryKey: ["exam-notification-settings"],
    queryFn: async (): Promise<NotificationSettings> => {
      const { data, error } = await db.from("exam_notification_settings").select(
        "enabled,live_exam_alerts,routine_test_alerts,remind_24h,remind_1h,remind_15m"
      ).eq("id", 1).maybeSingle();
      if (error) throw error;
      return data ? { ...DEFAULT_NOTIFICATION_SETTINGS, ...data } : DEFAULT_NOTIFICATION_SETTINGS;
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}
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

function getExamState(exam: AlertExam, now: number, settings: NotificationSettings = DEFAULT_NOTIFICATION_SETTINGS): ExamState {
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
    if (settings.remind_15m && remaining <= 15 * 60_000) return "soon";
    if (settings.remind_1h && remaining <= 60 * 60_000) return "hour";
    if (settings.remind_24h && remaining <= 24 * 60 * 60_000) return "day";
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
    if (state === "live") return <Link to="/model-test-exam/$eventId"
      params={{ eventId: exam.routine_event_id }}
      search={{ batch: exam.batch === "boys" ? "boys" : "girls" }}
      className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></Link>;
    if (state === "completed") return <Link to="/model-test-exam/$eventId"
      params={{ eventId: exam.routine_event_id }}
      search={{ batch: exam.batch === "boys" ? "boys" : "girls" }}
      className="exam-alert-action is-secondary">{t("View submission", "জমা দেওয়া উত্তর দেখো")}<ChevronRight /></Link>;
    return <Link to="/live-exams" className="exam-alert-action is-secondary">{t("View exam", "পরীক্ষা দেখো")}<ChevronRight /></Link>;
  }
  if (state === "live") return <Link to="/exam/mcq"
    search={{ s: exam.subject ?? "", chapter: undefined, set: undefined, exam: exam.id, mode: "practice", routine: undefined, religionTrack: undefined }}
    className="exam-alert-action is-primary">{t("Join exam", "পরীক্ষায় অংশ নাও")}<ChevronRight /></Link>;
  return <Link to="/live-exams" className="exam-alert-action is-secondary">
    {state === "completed" ? t("View result", "ফলাফল দেখো") : t("Exam details", "পরীক্ষার বিস্তারিত")}<ChevronRight />
  </Link>;
}

function getExamCardHref(exam: AlertExam, state: ExamState) {
  const batch = exam.batch === "boys" ? "boys" : "girls";
  if (exam.routine_event_id && exam.source === "routine") return `/model-test-event/${exam.routine_event_id}?batch=${batch}`;
  if (exam.routine_event_id && (state === "live" || state === "completed")) return `/model-test-exam/${exam.routine_event_id}?batch=${batch}`;
  if (state === "live" && exam.source === "live") {
    const params = new URLSearchParams({ s: exam.subject ?? "", exam: exam.id, mode: "practice" });
    return `/exam/mcq?${params.toString()}`;
  }
  return "/live-exams";
}

function ExamAlertList({ exams, now, lang, compact = false, unreadIds = [], settings = DEFAULT_NOTIFICATION_SETTINGS }: { exams: AlertExam[]; now: number; lang: string; compact?: boolean; unreadIds?: string[]; settings?: NotificationSettings }) {
  const { t } = useLang();
  return <div className={compact ? "exam-alert-list is-compact" : "exam-alert-list"}>
    {exams.map(exam => {
      const state = getExamState(exam, now, settings);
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
      const cardHref = getExamCardHref(exam, state);
      return <article key={exam.id} role="link" tabIndex={0} aria-label={t("Open exam", "পরীক্ষা খুলুন") + ": " + title}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a,button")) return;
          window.location.assign(cardHref);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            window.location.assign(cardHref);
          }
        }}
        className={"exam-alert-card exam-alert-card-clickable state-" + visualState + (unreadIds.includes(exam.id) ? " is-unread" : "")}>
        {state === "live" && <div className="exam-alert-live-feature">
          <span className="exam-alert-live-feature-badge"><Radio aria-hidden="true" />LIVE NOW</span>
          <span className="exam-alert-live-feature-copy"><strong>{t("LIVE EXAM", "লাইভ পরীক্ষা চলছে")}</strong></span>
        </div>}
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
  const { data: allExams = [], isLoading, isError } = useExamAlerts();
  const { data: settings = DEFAULT_NOTIFICATION_SETTINGS } = useNotificationSettings();
  const data = allExams.filter(exam => settings.enabled && (exam.source === "live" ? settings.live_exam_alerts : settings.routine_test_alerts));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = dateKey(new Date(now));
  const todays = useMemo(() => data.filter(exam =>
    exam.routine_date === today || (!exam.routine_date && (dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now, settings) === "live"))
  ), [data, today, now, settings]);
  const active = todays.filter(exam => getExamState(exam, now, settings) === "live");
  const soon = todays.filter(exam => ["soon", "hour", "day"].includes(getExamState(exam, now, settings)));
  const nextScheduled = data.filter(exam => getExamState(exam, now, settings) === "upcoming");
  const visible = todays.length ? todays.slice(0, 3) : nextScheduled.slice(0, 2);
  const featuredLive = active[0];
  const [showLiveWelcome, setShowLiveWelcome] = useState(false);
  useEffect(() => {
    if (!featuredLive) {
      setShowLiveWelcome(false);
      return;
    }
    setShowLiveWelcome(true);
    const timeout = window.setTimeout(() => setShowLiveWelcome(false), 4500);
    return () => window.clearTimeout(timeout);
  }, [featuredLive?.id]);
  const announcedLiveId = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || !featuredLive || announcedLiveId.current === featuredLive.id) return;
    announcedLiveId.current = featuredLive.id;
    let played = false;
    const announce = () => {
      if (played || document.visibilityState === "hidden") return;
      if (!playLiveExamAnnouncement()) return;
      played = true;
      window.removeEventListener("pointerdown", announce);
      window.removeEventListener("keydown", announce);
      window.removeEventListener("touchstart", announce);
    };
    // Each visit to Home gets a fresh announcement attempt.
    // Browser autoplay restrictions are handled by retrying after the first gesture.
    announce();
    window.addEventListener("pointerdown", announce, { passive: true });
    window.addEventListener("keydown", announce);
    window.addEventListener("touchstart", announce, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", announce);
      window.removeEventListener("keydown", announce);
      window.removeEventListener("touchstart", announce);
    };
  }, [isLoading, featuredLive?.id]);
  if (!settings.enabled || (!settings.live_exam_alerts && !settings.routine_test_alerts)) return null;
  return <>
    {showLiveWelcome && featuredLive && <div className="home-live-dialog-layer">
      <div className="home-live-toast" role="status" aria-live="polite">
        <span className="home-live-toast-icon"><Radio aria-hidden="true" /></span>
        <span className="home-live-toast-copy">
          <strong>{t("LIVE EXAM IS RUNNING", "লাইভ পরীক্ষা চলছে")}</strong>
          <small>{featuredLive.title} · {t("Join now before time runs out", "সময় শেষ হওয়ার আগে অংশ নাও")}</small>
        </span>
        <span className="home-live-toast-action"><ExamAction exam={featuredLive} state="live" /></span>
      </div>
    </div>}

    <section className="exam-alert-hub page-container" aria-labelledby="exam-alert-heading">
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
        : visible.length ? <ExamAlertList exams={visible} now={now} lang={lang} settings={settings} />
        : <div className="exam-alert-empty"><CheckCircle2 />{t("No exam is scheduled for today or the next 7 days.", "আজ বা আগামী ৭ দিনে কোনো পরীক্ষা নির্ধারিত নেই।")}</div>}
      <div className="exam-alert-hub-footer">
        <span>{t("Live exam times use Bangladesh time; routine tests show their scheduled date.", "লাইভ পরীক্ষার সময় বাংলাদেশ সময় অনুযায়ী; রুটিন পরীক্ষায় নির্ধারিত তারিখ দেখানো হয়।")}</span>
        <Link to="/live-exams">{t("View all exams", "সব পরীক্ষা দেখো")}<ChevronRight /></Link>
      </div>
    </div>
  </section>;
  </>;
}

export function ExamAlertBell() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { data: allExams = [] } = useExamAlerts();
  const { data: settings = DEFAULT_NOTIFICATION_SETTINGS } = useNotificationSettings();
  const data = allExams.filter(exam => settings.enabled && (exam.source === "live" ? settings.live_exam_alerts : settings.routine_test_alerts));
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
    exam.routine_date === today || (!exam.routine_date && (dateKey(new Date(exam.starts_at)) === today || getExamState(exam, now, settings) === "live"))
  );
  const recent = data.filter(exam => exam.routine_date
    ? exam.routine_date >= since && exam.routine_date <= today
    : new Date(exam.starts_at).getTime() >= now - 7 * 24 * 60 * 60 * 1000
  ).sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()).slice(0, 6);
  const unreadIds = recent.filter(exam => !readIds.includes(exam.id)).map(exam => exam.id);
  const count = unreadIds.length;
  const markAllRead = () => setReadIds(previous => Array.from(new Set([...previous, ...recent.map(exam => exam.id)])).slice(-150));
  if (!settings.enabled || (!settings.live_exam_alerts && !settings.routine_test_alerts)) return null;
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
      {recent.length ? <ExamAlertList exams={recent} now={now} lang={lang} compact unreadIds={unreadIds} settings={settings} />
        : <p className="exam-alert-popover-empty">{t("No recent exam updates.", "সাম্প্রতিক কোনো পরীক্ষার আপডেট নেই।")}</p>}
      <Link to="/live-exams" onClick={() => setOpen(false)}>{t("Open Exam Hub", "Exam Hub দেখো")}<ChevronRight /></Link>
    </div>}
  </div>;
}

export function AdminExamNotificationSettings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useLang();
  const { data, isLoading, isError } = useNotificationSettings();
  const [draft, setDraft] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setDraft(data); }, [data]);
  const items: { key: keyof NotificationSettings; title: string; description: string }[] = [
    { key: "enabled", title: t("Notification system", "নোটিফিকেশন সিস্টেম"), description: t("Master switch for homepage alerts and the header bell.", "হোমপেজ অ্যালার্ট ও Header Bell চালু বা বন্ধ রাখবে।") },
    { key: "live_exam_alerts", title: t("Live Exam alerts", "Live Exam অ্যালার্ট"), description: t("Show published live exams and their start times.", "প্রকাশিত Live Exam ও শুরুর সময় দেখাবে।") },
    { key: "routine_test_alerts", title: t("Routine Model Test alerts", "রুটিন Model Test অ্যালার্ট"), description: t("Show girls' and boys' routine dates separately.", "ছেলে ও মেয়েদের রুটিনের তারিখ আলাদাভাবে দেখাবে।") },
    { key: "remind_24h", title: t("24-hour reminder", "২৪ ঘণ্টা আগে"), description: t("Show an upcoming reminder during the day before.", "পরীক্ষার আগের ২৪ ঘণ্টার মধ্যে রিমাইন্ডার দেখাবে।") },
    { key: "remind_1h", title: t("1-hour reminder", "১ ঘণ্টা আগে"), description: t("Highlight exams starting within one hour.", "এক ঘণ্টার মধ্যে শুরু হবে এমন পরীক্ষা হাইলাইট করবে।") },
    { key: "remind_15m", title: t("15-minute reminder", "১৫ মিনিট আগে"), description: t("Use the urgent starting-soon status.", "শুরু হওয়ার আগের জরুরি স্ট্যাটাস দেখাবে।") },
  ];
  const save = async () => {
    setSaving(true);
    const { error } = await db.from("exam_notification_settings").upsert({
      id: 1, ...draft, updated_by: user?.id ?? null, updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await queryClient.invalidateQueries({ queryKey: ["exam-notification-settings"] });
    toast.success(t("Notification settings saved.", "নোটিফিকেশন সেটিংস সংরক্ষণ হয়েছে।"));
  };
  return <section className="exam-notification-admin rounded-2xl border p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><span className="exam-notification-admin-kicker">{t("STUDENT EXPERIENCE", "শিক্ষার্থী নোটিফিকেশন")}</span>
        <h2 className="mt-1 text-lg font-extrabold">{t("Smart Notification Controls", "স্মার্ট নোটিফিকেশন নিয়ন্ত্রণ")}</h2>
        <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">{t("Control which exam updates students see. Changes apply across devices after refresh; browser push is not enabled by these settings.", "শিক্ষার্থীরা কোন পরীক্ষার আপডেট দেখবে তা নিয়ন্ত্রণ করো। পরিবর্তন সব ডিভাইসে Refresh-এর পর কার্যকর হবে; এতে Browser Push চালু হয় না।")}</p>
      </div>
      <span className="exam-notification-admin-live"><span />{t("GLOBAL SETTINGS", "সবার জন্য")}</span>
    </div>
    {isLoading ? <p className="mt-4 text-sm text-muted-foreground">{t("Loading settings…", "সেটিংস লোড হচ্ছে…")}</p>
      : isError ? <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{t("Could not load settings. Refresh and try again.", "সেটিংস লোড হয়নি। Refresh করে আবার চেষ্টা করো।")}</p>
      : <div className="exam-notification-admin-grid mt-4">
        {items.map((item, index) => <label key={item.key} className={"exam-notification-toggle tone-" + (index % 4)}>
          <span className="min-w-0"><strong>{item.title}</strong><small>{item.description}</small></span>
          <input type="checkbox" checked={draft[item.key]} onChange={event => setDraft(current => ({ ...current, [item.key]: event.target.checked }))} aria-label={item.title}/>
          <span className="exam-notification-switch" aria-hidden="true"/>
        </label>)}
      </div>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/70 pt-3">
      <span className="text-[11px] text-muted-foreground">{t("Only admins can change these global controls.", "শুধু Admin এই Global সেটিংস পরিবর্তন করতে পারবে।")}</span>
      <button type="button" onClick={() => void save()} disabled={saving || isLoading || isError} className="exam-notification-save">
        {saving ? t("Saving…", "সংরক্ষণ হচ্ছে…") : t("Save notification settings", "নোটিফিকেশন সেটিংস সংরক্ষণ")}
      </button>
    </div>
  </section>;
}
