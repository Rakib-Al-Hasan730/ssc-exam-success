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
  return <>
    <PageTitle title={t("Practice Exam", "অনুশীলন পরীক্ষা")} sub={t("Choose a subject first. Then select a chapter and start practising MCQs.", "প্রথমে বিষয় বেছে নাও। এরপর অধ্যায় নির্বাচন করে MCQ অনুশীলন শুরু করো।")} />
    <div className="rk-wrap rk-page">
      <Link to="/model-test-2027" className="rk-cta rk-banner">
        <div>
          <span className="rk-explore-badge">NEW · ROUTINE BASED</span>
          <h2 style={{ marginTop: 14 }}>{t("SSC Model Test 2027","এসএসসি মডেল টেস্ট ২০২৭")}</h2>
          <p>{t("Follow the UDVASH routine: chapter-wise CQ, MCQ booster and final model tests.","উদ্ভাসের রুটিন অনুযায়ী অধ্যায়ভিত্তিক CQ, MCQ Booster ও Final Model Test।")}</p>
        </div>
        <span className="rk-btn rk-btn-light">{t("Open routine","রুটিন দেখো")}<ChevronRight /></span>
      </Link>
      <section>
        <div className="rk-section-head">
          <div><span className="rk-eyebrow">{t("Your practice space", "তোমার অনুশীলনের জায়গা")}</span><h2 className="rk-h2">{t("Choose a subject", "বিষয় নির্বাচন করো")}</h2><p className="rk-lead">{t("Open any subject to see its chapters and available MCQs.", "যেকোনো বিষয় খুলে অধ্যায় ও MCQ দেখো।")}</p></div>
          <label className="rk-search"><Search aria-hidden="true" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("Find a subject", "বিষয় খুঁজুন")} aria-label={t("Find a subject", "বিষয় খুঁজুন")} /></label>
        </div>
        {isLoading ? <div role="status" aria-live="polite" aria-label={t("Loading practice subjects", "অনুশীলনের বিষয়গুলো লোড হচ্ছে")} className="rk-subjects">{[1,2,3,4,5,6,7,8].map(n => <div key={n} className="rk-skeleton" />)}</div>
        : error ? <div className="rk-empty is-error" role="alert">{error.message}</div>
        : !filtered.length ? <div className="rk-empty" role="status">{t("No subjects match your search.", "কোনো বিষয় পাওয়া যায়নি।")}</div>
        : <div className="rk-subjects">{filtered.map((subject,index) => {
          const chapterCount = data?.chapters.filter(ch => ch.subject === subject.id).length ?? 0;
          const questionCount = data?.questions[subject.id] ?? 0;
          return <Link key={subject.id} to="/subjects" search={{s:subject.id}} className="rk-subject rk-chapter">
            <span className="rk-subject-top"><span className="rk-subject-icon" aria-hidden="true" style={{ fontSize: 22 }}>{subject.icon}</span><span className="rk-subject-num">{String(index + 1).padStart(2,"0")}</span></span>
            <h3>{lang === "bn" ? subject.bn : subject.en}</h3>
            <span className="rk-subject-meta"><span><BookOpen />{chapterCount} {t("chapters", "অধ্যায়")}</span><span><Target />{questionCount} MCQ</span></span>
          </Link>;
        })}</div>}
      </section>
    </div>
  </>;
}
