import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronRight, Search, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exams")({
  head: () => meta("Practice Exam", "Choose an SSC subject and practise MCQs chapter by chapter."),
  component: () => <RequireAuth><PracticeExams /></RequireAuth>,
});

function PracticeExams() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["practice-exam-hub", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [questionCounts, chapters] = await Promise.all([
        Promise.all(subjects.map(subject =>
          supabase.from("mcq_questions").select("id", { count: "exact", head: true }).eq("subject", subject.id)
        )),
        supabase.from("chapters").select("id, subject"),
      ]);
      const failure = questionCounts.find(result => result.error)?.error ?? chapters.error;
      if (failure) throw failure;
      return {
        questions: Object.fromEntries(subjects.map((subject, index) => [subject.id, questionCounts[index]?.count ?? 0])),
        chapters: chapters.data ?? [],
      };
    },
  });
  const filtered = useMemo(() => subjects.filter(subject => {
    const name = lang === "bn" ? subject.bn : subject.en;
    return name.toLowerCase().includes(search.toLowerCase()) || subject.en.toLowerCase().includes(search.toLowerCase());
  }), [lang, search]);
  const colors = ["violet","blue","cyan","teal","amber","rose","indigo","green"];
  return <>
    <PageTitle title={t("Practice Exam", "অনুশীলন পরীক্ষা")} sub={t("Choose a subject first. Then select a chapter and start practising MCQs.", "প্রথমে বিষয় বেছে নাও। এরপর অধ্যায় নির্বাচন করে MCQ অনুশীলন শুরু করো।")} />
    <main className="exam-hub mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
      <Link to="/model-test-2027" className="practice-routine-banner group relative block overflow-hidden rounded-3xl border p-5 text-white shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/15"/>
        <span aria-hidden="true" className="pointer-events-none absolute right-24 -top-24 h-48 w-48 rounded-full border border-[#F6D99E]/20"/>
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-[38%] h-56 w-56 rounded-full bg-[#71D6C4]/15 blur-3xl"/>
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="min-w-0 flex-1">
            <span className="practice-routine-eyebrow inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.16em] shadow-sm">NEW · ROUTINE BASED</span>
            <h2 className="mt-3 font-display text-xl font-extrabold tracking-tight !text-white drop-shadow-sm sm:text-2xl">{t("SSC Model Test 2027","এসএসসি মডেল টেস্ট ২০২৭")}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 !text-[#E8F2FF]">{t("Follow the UDVASH routine: chapter-wise CQ, MCQ booster and final model tests.","উদ্ভাসের রুটিন অনুযায়ী অধ্যায়ভিত্তিক CQ, MCQ Booster ও Final Model Test।")}</p>
          </div>
          <span className="practice-routine-cta inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold shadow-lg transition group-hover:-translate-y-0.5">{t("Open routine","রুটিন দেখো")}<ChevronRight className="h-4 w-4"/></span>
        </div>
      </Link>
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow mb-1">{t("YOUR PRACTICE SPACE", "তোমার অনুশীলনের জায়গা")}</p><h2 className="font-display text-2xl font-extrabold text-foreground">{t("Choose a subject", "বিষয় নির্বাচন করো")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Open any subject to see its chapters and available MCQs.", "যেকোনো বিষয় খুলে অধ্যায় ও MCQ দেখো।")}</p></div>
        <label className="exam-hub-search"><Search /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("Find a subject", "বিষয় খুঁজুন")} aria-label={t("Find a subject", "বিষয় খুঁজুন")} /></label>
      </section>
      {isLoading ? <div role="status" aria-live="polite" aria-label={t("Loading practice subjects", "অনুশীলনের বিষয়গুলো লোড হচ্ছে")} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map(n => <div key={n} className="skeleton h-44" />)}</div>
      : error ? <div className="error-state" role="alert">{error.message}</div>
      : !filtered.length ? <div className="empty-state" role="status">{t("No subjects match your search.", "কোনো বিষয় পাওয়া যায়নি।")}</div>
      : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((subject,index) => {
        const chapterCount = data?.chapters.filter(ch => ch.subject === subject.id).length ?? 0;
        const questionCount = data?.questions[subject.id] ?? 0;
        return <Link key={subject.id} to="/subjects" search={{s:subject.id}} className="exam-subject-card-link">
          <article className={`exam-subject-card tone-${colors[index % colors.length]}`}>
            <div className="flex items-start justify-between gap-3"><span className="exam-subject-emoji">{subject.icon}</span><span className="exam-subject-index">{String(index + 1).padStart(2,"0")}</span></div>
            <h3>{lang === "bn" ? subject.bn : subject.en}</h3>
            <div className="exam-subject-meta"><span><BookOpen />{chapterCount} {t("chapters", "অধ্যায়")}</span><span><Target />{questionCount} MCQ</span></div>
            <span className="exam-subject-link">{t("Explore chapters", "অধ্যায় দেখো")}<ChevronRight /></span>
          </article>
        </Link>;
      })}</div>}
    </main>
  </>;
}
