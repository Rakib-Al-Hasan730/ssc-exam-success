import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarClock, CheckCircle2, ChevronRight, Clock3, Radio, Search, Sparkles, Target, Trophy } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects, subjectName } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exams")({
  validateSearch: (search: Record<string, unknown>) => ({ mode: search.mode === "live" ? "live" as const : "practice" as const }),
  head: () => meta("Exams", "Explore chapter practice and scheduled live exams."),
  component: () => <RequireAuth><Exams /></RequireAuth>,
});

type ExamMode = "practice" | "live";

function Exams() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { mode } = Route.useSearch();
  const navigate = Route.useNavigate();
  const setMode = (nextMode: ExamMode) => navigate({ search: { mode: nextMode } });
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["exam-hub", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [questionCounts, chapters, exams, attempts] = await Promise.all([
        Promise.all(subjects.map(subject =>
          supabase.from("mcq_questions").select("id", { count: "exact", head: true }).eq("subject", subject.id)
        )),
        supabase.from("chapters").select("id, subject"),
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark").eq("status", "published").order("starts_at").limit(100),
        supabase.from("live_exam_attempts").select("id, exam_id, submitted_at, score").eq("user_id", user!.id),
      ]);
      const questionCountError = questionCounts.find(result => result.error)?.error;
      const failure = questionCountError ?? chapters.error ?? exams.error ?? attempts.error;
      if (failure) throw failure;
      const questionCountBySubject = Object.fromEntries(subjects.map((subject, index) => [
        subject.id,
        questionCounts[index]?.count ?? 0,
      ]));
      return { questionCountBySubject, chapters: chapters.data ?? [], exams: exams.data ?? [], attempts: attempts.data ?? [] };
    },
  });
  const now = Date.now();
  const liveExams = useMemo(() => (data?.exams ?? []).filter(ex =>
    new Date(ex.ends_at).getTime() >= now ||
    data?.attempts.some(attempt => attempt.exam_id === ex.id && !attempt.submitted_at)
  ), [data?.exams, data?.attempts, now]);
  const filteredSubjects = subjects.filter(subject => {
    const name = lang === "bn" ? subject.bn : subject.en;
    return name.toLowerCase().includes(search.toLowerCase()) || subject.en.toLowerCase().includes(search.toLowerCase());
  });
  const counts = (id: string) => ({
    questions: data?.questionCountBySubject[id] ?? 0,
    chapters: data?.chapters.filter(ch => ch.subject === id).length ?? 0,
  });
  const completed = data?.attempts.filter(a => a.submitted_at).length ?? 0;

  return <>
    <PageTitle title={t("Exams & Practice", "পরীক্ষা ও অনুশীলন")} sub={t("Choose a subject to practise chapter-wise, or join a scheduled live exam.", "বিষয় বেছে অধ্যায়ভিত্তিক অনুশীলন করো অথবা নির্ধারিত Live Exam-এ অংশ নাও।")} />
    <main className="exam-hub mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <section className="exam-hub-overview grid grid-cols-3 gap-3 sm:gap-4">
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><BookOpen /></span><strong>{data ? Object.values(data.questionCountBySubject).reduce((sum, count) => sum + count, 0) : "—"}</strong><span>{t("MCQ questions", "MCQ প্রশ্ন")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><CalendarClock /></span><strong>{liveExams.length}</strong><span>{t("Live exams", "লাইভ পরীক্ষা")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><Trophy /></span><strong>{completed}</strong><span>{t("Completed", "সম্পন্ন")}</span></div>
      </section>

      <section className="exam-hub-switch" aria-label={t("Exam type", "পরীক্ষার ধরন")}>
        <button type="button" onClick={() => setMode("practice")} className={mode === "practice" ? "is-active" : ""}><BookOpen />{t("Chapter Practice", "অধ্যায় অনুশীলন")}<span>{subjects.length}</span></button>
        <button type="button" onClick={() => setMode("live")} className={mode === "live" ? "is-active" : ""}><Radio />{t("Live Exams", "লাইভ পরীক্ষা")}<span>{liveExams.length}</span></button>
      </section>

      {mode === "practice" ? <>
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow mb-1">{t("PICK YOUR SUBJECT", "বিষয় বেছে নাও")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Practice by subject", "বিষয়ভিত্তিক অনুশীলন")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Open a subject to explore chapters and start practising.", "অধ্যায় দেখতে ও অনুশীলন শুরু করতে বিষয় নির্বাচন করো।")}</p></div>
          <label className="exam-hub-search"><Search /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("Find a subject", "বিষয় খুঁজুন")} /></label>
        </section>
        {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map(n => <div key={n} className="skeleton h-44" />)}</div>
        : error ? <div className="error-state">{error.message}</div>
        : !filteredSubjects.length ? <div className="empty-state">{t("No subjects match your search.", "কোনো বিষয় পাওয়া যায়নি।")}</div>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filteredSubjects.map((subject,index) => {
          const total = counts(subject.id);
          const colors = ["violet","blue","cyan","teal","amber","rose","indigo","green"];
          return <Link key={subject.id} to="/subjects" search={{s:subject.id}} className="exam-subject-card-link">
            <article className={`exam-subject-card tone-${colors[index % colors.length]}`}>
              <div className="flex items-start justify-between gap-3"><span className="exam-subject-emoji">{subject.icon}</span><span className="exam-subject-index">{String(index + 1).padStart(2,"0")}</span></div>
              <h3>{lang === "bn" ? subject.bn : subject.en}</h3>
              <div className="exam-subject-meta"><span><BookOpen />{total.chapters} {t("chapters", "অধ্যায়")}</span><span><Target />{total.questions} MCQ</span></div>
              <span className="exam-subject-link">{t("Explore chapters", "অধ্যায় দেখো")}<ChevronRight /></span>
            </article>
          </Link>;
        })}</div>}
      </> : <>
        <section className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow mb-1">{t("TEST YOUR READINESS", "নিজেকে যাচাই করো")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Scheduled live exams", "নির্ধারিত লাইভ পরীক্ষা")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Join when an exam is open. Your submitted results stay in your dashboard.", "পরীক্ষা চালু হলে অংশ নাও। জমা দেওয়া ফলাফল Dashboard-এ থাকবে।")}</p></div><span className="exam-live-indicator"><i />{t("LIVE ARENA", "লাইভ এরিনা")}</span></section>
        {isLoading ? <div className="grid gap-4 md:grid-cols-2">{[1,2].map(n => <div key={n} className="skeleton h-52" />)}</div>
        : error ? <div className="error-state">{error.message}</div>
        : liveExams.length ? <div className="grid gap-4 md:grid-cols-2">{liveExams.map(ex => {
          const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
          const attempt = data?.attempts.find(a => a.exam_id === ex.id);
          const resumable = !!attempt && !attempt.submitted_at;
          const active = resumable || (now >= start && now <= end);
          return <article key={ex.id} className="exam-live-card">
            <div className="flex items-center justify-between gap-3"><span className={`exam-live-status ${attempt?.submitted_at ? "is-done" : active ? "is-live" : "is-upcoming"}`}>{attempt?.submitted_at ? t("COMPLETED","সম্পন্ন") : active ? t("LIVE NOW","চলছে") : t("UPCOMING","আসন্ন")}</span><span className="exam-live-duration"><Clock3 />{ex.duration_minutes} min</span></div>
            <h3>{ex.title}</h3>
            <p className="exam-live-subject">{subjectName(ex.subject,lang)}</p>
            <div className="exam-live-details"><span><CalendarClock />{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</span><span>{t("Negative mark", "নেগেটিভ মার্কিং")}: {ex.negative_mark}</span></div>
            {attempt?.submitted_at ? <Link to="/result" search={{id:attempt.id,live:true,timed:false}} className={btnLight+" w-full"}><CheckCircle2 />{t("View result", "ফলাফল দেখো")} · {Number(attempt.score)}</Link>
            : active ? <Link to="/exam/mcq" search={{s:ex.subject,chapter:undefined,set:undefined,exam:ex.id,mode:"practice"}} className={btn+" w-full"}><Radio />{attempt ? t("Resume exam","পরীক্ষা চালিয়ে যাও") : t("Join live exam","পরীক্ষায় অংশ নাও")}<ChevronRight /></Link>
            : <div className="exam-live-wait">{t("The join button will appear when the exam opens.", "পরীক্ষা শুরু হলে অংশ নেওয়ার অপশন আসবে।")}</div>}
          </article>;
        })}</div>
        : <div className="empty-state"><span className="empty-state-icon"><CalendarClock /></span><h3>{t("No scheduled exams right now", "এই মুহূর্তে কোনো নির্ধারিত পরীক্ষা নেই")}</h3><p>{t("Published live exams will appear here. You can practise by subject in the meantime.", "প্রকাশিত Live Exam এখানে দেখা যাবে। এর মধ্যে বিষয়ভিত্তিক অনুশীলন করতে পারো।")}</p><button type="button" onClick={() => setMode("practice")} className={btn+" mt-4"}>{t("Explore practice", "অনুশীলন দেখো")}<ChevronRight /></button></div>}
      </>}
    </main>
  </>;
}
