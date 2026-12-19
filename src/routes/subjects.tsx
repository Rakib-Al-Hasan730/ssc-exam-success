import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen, BookText, Languages, Calculator, Atom, FlaskConical, Dna, Monitor, Ruler,
  Clock3, Radio, ChevronRight, Sparkles, Search, CheckCircle2, Layers3, Target, ArrowUpRight, CalendarClock,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : undefined }),
  head: () => meta("Select Subject", "Choose a subject, chapter and practice or live exam."),
  component: () => <RequireAuth><Subjects /></RequireAuth>,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };

function Subjects() {
  const { t, lang } = useLang();
  const sel = Route.useSearch().s ?? "chemistry";
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["chapter-explorer", sel, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const chaptersResult = await supabase
        .from("chapters")
        .select("id, subject, chapter_no, title, title_bn")
        .eq("subject", sel)
        .order("chapter_no");
      if (chaptersResult.error) throw chaptersResult.error;

      const chapterRows = chaptersResult.data ?? [];
      const [questionCounts, exams, attempts] = await Promise.all([
        Promise.all(chapterRows.map(ch =>
          supabase.from("mcq_questions").select("id", { count: "exact", head: true }).eq("chapter_id", ch.id)
        )),
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark").eq("subject", sel).eq("status", "published").order("starts_at"),
        supabase.from("live_exam_attempts").select("id, exam_id, submitted_at, score").eq("user_id", user!.id),
      ]);
      const questionCountError = questionCounts.find(result => result.error)?.error;
      const failure = questionCountError ?? exams.error ?? attempts.error;
      if (failure) throw failure;
      return {
        chapters: chapterRows,
        questionCounts: Object.fromEntries(chapterRows.map((ch, index) => [ch.id, questionCounts[index]?.count ?? 0])),
        exams: exams.data ?? [],
        attempts: attempts.data ?? [],
      };
    },
  });
  const selected = subjects.find(x => x.id === sel);
  const SelectedSubjectIcon = subjectIcons[selected?.id ?? ""] ?? BookOpen;
  const now = Date.now();
  const liveExams = (data?.exams ?? []).filter(ex => new Date(ex.ends_at).getTime() >= now);

  // Nested chapter routes must replace the subject explorer, not render below it.
  if (pathname.startsWith("/subjects/chapters")) return <Outlet />;

  return (
    <>
      <PageTitle title={t("Choose Your Subject", "বিষয় নির্বাচন করো")} sub={t("Learn chapter by chapter. Practice anytime or join a scheduled live exam.", "অধ্যায়ভিত্তিক প্রস্তুতি নাও। নিজের মতো Practice করো অথবা Live Exam-এ অংশ নাও।")} />
      <div className="rk-wrap rk-page">
        <section>
          <div className="rk-section-head">
            <div><span className="rk-eyebrow">{t("Your learning path", "তোমার পড়াশোনার পথ")}</span><h2 className="rk-h2">{t("Explore subjects", "বিষয়গুলো দেখো")}</h2><p className="rk-lead">{t("Choose a subject to unlock its chapters and exams.", "অধ্যায় ও পরীক্ষা দেখতে একটি বিষয় বেছে নাও।")}</p></div>
            <span className="rk-pill">SSC 2027 · {subjects.length} {t("subjects", "টি বিষয়")}</span>
          </div>
          <div className="rk-subjects">
            {subjects.map((s, index) => {
              const active = sel === s.id;
              const SubjectIcon = subjectIcons[s.id] ?? BookOpen;
              return (
                <Link key={s.id} to="/subjects/chapters" search={{ s: s.id }} aria-current={active ? "true" : undefined} className={`rk-subject ${active ? "is-active" : ""}`}>
                  <span className="rk-subject-top"><span className="rk-subject-icon"><SubjectIcon strokeWidth={1.9} /></span>{active ? <CheckCircle2 className="rk-subject-check" aria-hidden="true" /> : <span className="rk-subject-num">{String(index + 1).padStart(2, "0")}</span>}</span>
                  <h3>{lang === "bn" ? s.bn : s.en}</h3>
                  <span className="rk-subject-meta"><span>{active ? t("Selected", "নির্বাচিত") : t("Chapters · MCQ", "অধ্যায় · MCQ")}</span><ArrowUpRight /></span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="rk-explore">
          <div className="rk-explore-main">
            <span className="rk-explore-badge"><Sparkles />{t("Smart learning space", "স্মার্ট লার্নিং স্পেস")}</span>
            <div className="rk-explore-title"><span className="rk-explore-icon"><SelectedSubjectIcon /></span><div><small>{t("Currently exploring", "এখন দেখছ")}</small><h2>{lang === "bn" ? selected?.bn : selected?.en}</h2></div></div>
            <p>{t("Build confidence one chapter at a time. Practice the full question bank or prepare for a live challenge.", "একটি একটি অধ্যায় শেষ করে আত্মবিশ্বাস বাড়াও। সব MCQ অনুশীলন করো অথবা Live Exam-এর প্রস্তুতি নাও।")}</p>
          </div>
          <div className="rk-explore-stats">
            <div><Layers3 /><strong>{data?.chapters.length ?? "—"}</strong><span>{t("Chapters", "অধ্যায়")}</span></div>
            <div><Target /><strong>{data ? Object.values(data.questionCounts).reduce((sum, count) => sum + count, 0) : "—"}</strong><span>{t("MCQ Bank", "MCQ ভান্ডার")}</span></div>
            <div><Radio /><strong>{liveExams.length}</strong><span>{t("Live Exams", "লাইভ পরীক্ষা")}</span></div>
          </div>
        </section>

        <section aria-busy={isLoading}>
          <div className="rk-section-head">
            <div><span className="rk-eyebrow">{t("Test your readiness", "নিজেকে যাচাই করো")}</span><h2 className="rk-h2">{t("Scheduled live exams", "নির্ধারিত লাইভ পরীক্ষা")}</h2><p className="rk-lead">{t("Take the exam together with everyone at the scheduled time.", "নির্ধারিত সময়ে সবার সঙ্গে পরীক্ষা দাও।")}</p></div>
            <span className="rk-live-tag"><span className="rk-dot" /><Radio />{t("LIVE ARENA", "লাইভ অ্যারেনা")}</span>
          </div>
          {isLoading ? <div role="status" aria-live="polite" className="rk-empty">{t("Loading scheduled exams…", "নির্ধারিত পরীক্ষা লোড হচ্ছে…")}</div> : error ? <div role="alert" className="rk-empty is-error">{error.message}</div> : liveExams.length ? <div className="rk-live-grid">{liveExams.map(ex => {
            const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
            const active = now >= start && now <= end;
            const attempt = data?.attempts.find(a => a.exam_id === ex.id);
            return <article key={ex.id} className="rk-live-card">
              <div>
                <div className="rk-live-top"><span className={`rk-badge ${attempt?.submitted_at ? "is-done" : active ? "is-live" : "is-soon"}`}>{attempt?.submitted_at ? "COMPLETED" : active ? "LIVE NOW" : "UPCOMING"}</span><span className="rk-live-meta"><Clock3 />{ex.duration_minutes} min</span></div>
                <h3>{ex.title}</h3>
                <div className="rk-live-meta-row"><span><CalendarClock />{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</span><span>Negative marking: {ex.negative_mark}</span></div>
              </div>
              {attempt?.submitted_at ? <Link to="/result" search={{ id: attempt.id, live: true, timed: false }} className="rk-btn rk-btn-outline rk-btn-block">View result · {Number(attempt.score)} marks <ChevronRight /></Link> : active ? <Link to="/exam/mcq" search={{ s: sel, chapter: undefined, set: undefined, exam: ex.id, mode: "practice", routine: undefined, religionTrack: undefined }} className="rk-btn rk-btn-primary rk-btn-block"><Radio />{attempt ? "Resume exam" : "Join live exam"} <ChevronRight /></Link> : <div className="rk-note">{attempt ? "তোমার পরীক্ষা শুরু হয়েছে; Resume করে চালিয়ে যাও" : "পরীক্ষা শুরু হলে Join করতে পারবে"}</div>}
            </article>;
          })}</div> : <div role="status" className="rk-empty"><span className="rk-empty-icon"><CalendarClock /></span><strong>এই Subject-এর জন্য বর্তমানে কোনো Scheduled Live Exam নেই।</strong><small>নতুন পরীক্ষা প্রকাশিত হলে এখানে দেখা যাবে।</small></div>}
        </section>
      </div>

    </>
  );
}
