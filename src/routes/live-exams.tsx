import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, ChevronRight, Clock3, Radio } from "lucide-react";
import { useMemo } from "react";
import { useLang } from "@/lib/i18n";
import { subjects, subjectName } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, meta } from "@/components/site-shell";

export const Route = createFileRoute("/live-exams")({
  head: () => meta("Live Exams", "Join scheduled SSC live examinations and review your results."),
  component: () => <RequireAuth><LiveExams /></RequireAuth>,
});

function LiveExams() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["live-exam-page", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [exams, attempts] = await Promise.all([
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark").eq("status", "published").order("starts_at").limit(100),
        supabase.from("live_exam_attempts").select("id, exam_id, submitted_at, score").eq("user_id", user!.id),
      ]);
      if (exams.error) throw exams.error;
      if (attempts.error) throw attempts.error;
      return { exams: exams.data ?? [], attempts: attempts.data ?? [] };
    },
  });
  const now = Date.now();
  const liveExams = useMemo(() => (data?.exams ?? []).filter(ex =>
    new Date(ex.ends_at).getTime() >= now ||
    data?.attempts.some(attempt => attempt.exam_id === ex.id && !attempt.submitted_at)
  ), [data?.exams, data?.attempts, now]);
  const activeCount = liveExams.filter(ex => now >= new Date(ex.starts_at).getTime() && now <= new Date(ex.ends_at).getTime()).length;
  return <>
    <PageTitle title={t("Live Examination Arena", "লাইভ পরীক্ষা")} sub={t("Join a scheduled exam when it opens. Your submitted results remain available in your dashboard.", "নির্ধারিত পরীক্ষা চালু হলে অংশ নাও। জমা দেওয়া ফলাফল Dashboard-এ পাবে।")} />
    <main className="exam-hub mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <section className="exam-hub-overview grid grid-cols-2 gap-3 sm:gap-4">
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><Radio /></span><strong>{liveExams.length}</strong><span>{t("Published exams", "প্রকাশিত পরীক্ষা")}</span></div>
        <div className="exam-hub-stat"><span className="exam-hub-stat-icon"><CalendarClock /></span><strong>{activeCount}</strong><span>{t("Open now", "এখন চালু")}</span></div>
      </section>
      <section className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow mb-1">{t("TEST YOUR READINESS", "নিজেকে যাচাই করো")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Scheduled live exams", "নির্ধারিত লাইভ পরীক্ষা")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Choose an exam and join when it becomes available.", "পরীক্ষা বেছে নাও এবং চালু হলে অংশ নাও।")}</p></div><span className="exam-live-indicator"><i />{t("LIVE ARENA", "লাইভ এরিনা")}</span></section>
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
      : <div className="empty-state"><span className="empty-state-icon"><CalendarClock /></span><h3>{t("No scheduled exams right now", "এই মুহূর্তে কোনো নির্ধারিত পরীক্ষা নেই")}</h3><p>{t("Published live exams will appear here. You can practise by subject in the meantime.", "প্রকাশিত Live Exam এখানে দেখা যাবে। এর মধ্যে বিষয়ভিত্তিক অনুশীলন করতে পারো।")}</p><Link to="/exams" className={btn+" mt-4"}>{t("Explore practice", "অনুশীলন দেখো")}<ChevronRight /></Link></div>}
    </main>
  </>;
}
