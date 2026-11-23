import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, BookOpen, ChevronRight, Radio, Sparkles, Timer } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects/chapters/$chapterId")({
  head: () => meta("Choose Exam Mode", "Choose live exam or practice mode for this chapter."),
  component: () => <RequireAuth><ChapterExamMode /></RequireAuth>,
});

function ChapterExamMode() {
  const { t, lang } = useLang();
  const { chapterId } = Route.useParams();
  const { user } = useAuth();
  const [durationMinutes, setDurationMinutes] = useState(30);
  const { data: chapter, isLoading, error } = useQuery({
    queryKey: ["chapter-exam-mode", chapterId, user?.id],
    enabled: !!user?.id && !!chapterId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chapters")
        .select("id, subject, chapter_no, title, title_bn")
        .eq("id", chapterId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const { count, error: countError } = await supabase
        .from("mcq_questions")
        .select("id", { count: "exact", head: true })
        .eq("chapter_id", data.id);
      if (countError) throw countError;
      return { ...data, questionCount: count ?? 0 };
    },
  });

  if (isLoading) {
    return <div className="mx-auto max-w-4xl px-4 py-20 text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" /><p className="mt-3 text-sm text-muted-foreground">{t("Loading chapter...", "অধ্যায় লোড হচ্ছে...")}</p></div>;
  }

  if (error || !chapter) {
    return <main className="mx-auto max-w-xl px-4 py-16"><div className={card + " text-center"}><p className="font-semibold text-primary">{error?.message ?? t("Chapter not found.", "অধ্যায়টি পাওয়া যায়নি।")}</p><Link to="/subjects" search={{ s: undefined }} className={btnLight + " mt-5"}>{t("Back to subjects", "বিষয় তালিকায় ফিরে যাও")}</Link></div></main>;
  }

  const title = lang === "bn" ? (chapter.title_bn || chapter.title) : chapter.title;
  const number = lang === "bn" ? chapter.chapter_no.toLocaleString("bn-BD") : chapter.chapter_no;

  return (
    <>
      <PageTitle title={t("Choose Exam Mode", "পরীক্ষার ধরন বেছে নাও")} sub={t("Select how you want to take this chapter's exam.", "এই অধ্যায়ের পরীক্ষা কীভাবে দিতে চাও তা নির্বাচন করো।")} />
      <main className="mx-auto w-full max-w-5xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <Link to="/subjects/chapters" search={{ s: chapter.subject }} className={btnLight + " gap-2"}><ArrowLeft className="h-4 w-4"/>{t("Back to chapters", "অধ্যায় তালিকায় ফিরে যাও")}</Link>
        <section className="relative overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br from-[#172554] via-[#3730A3] to-[#0E7490] p-6 text-white shadow-xl sm:p-8">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10"><BookOpen className="h-7 w-7"/></span>
            <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-cyan-100/75">{t("SELECTED CHAPTER", "নির্বাচিত অধ্যায়")}</p><h1 className="mt-1 break-words text-2xl font-extrabold">{title}</h1><p className="mt-1 text-sm text-white/70">{subjectName(chapter.subject, lang)} · {t("Chapter", "অধ্যায়")} {number} · {chapter.questionCount.toLocaleString(lang === "bn" ? "bn-BD" : "en-US")} MCQ</p></div>
          </div>
        </section>
        <section className={card + " flex flex-wrap items-center justify-between gap-4 p-5"}>
          <div><h2 className="font-bold text-primary">{t("Timed exam duration", "সময় নির্ধারণ")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Choose how long you want for this chapter exam.", "এই অধ্যায়ের পরীক্ষার জন্য কত সময় চাও তা বেছে নাও।")}</p></div>
          <select aria-label={t("Timed exam duration", "সময় নির্ধারণ")} className="form-control-premium min-w-36" value={durationMinutes} onChange={event => setDurationMinutes(Number(event.target.value))}>
            {[15, 30, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} {t("minutes", "মিনিট")}</option>)}
          </select>
        </section>
        <div className="grid gap-5 md:grid-cols-2">
          <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, exam: undefined, mode: "timed", duration: durationMinutes }} className="group relative overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-100 p-6 shadow-lg transition hover:-translate-y-1 hover:shadow-xl sm:p-8">
            <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-300/20 blur-2xl"/>
            <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg"><Radio className="h-7 w-7"/></span>
            <h2 className="relative mt-5 text-2xl font-extrabold text-slate-900">{t("Live Exam", "লাইভ পরীক্ষা")}</h2><p className="relative mt-2 text-sm leading-6 text-slate-600">{t("Answer all chapter questions on one page with a countdown timer. Submit once and see your result.", "সব প্রশ্ন এক পেজে উত্তর দাও, টাইমারের মধ্যে পরীক্ষা শেষ করে Submit দিলে ফলাফল দেখবে।")}</p>
            <span className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white">{t("Start Live Exam", "লাইভ পরীক্ষা শুরু")}<ChevronRight className="h-4 w-4"/></span><span className="absolute right-6 top-6 text-blue-600"><Timer className="h-6 w-6"/></span>
          </Link>
          <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, exam: undefined, mode: "practice", duration: 30 }} className="group relative overflow-hidden rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-100 p-6 shadow-lg transition hover:-translate-y-1 hover:shadow-xl sm:p-8">
            <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-300/20 blur-2xl"/>
            <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg"><BookOpen className="h-7 w-7"/></span>
            <h2 className="relative mt-5 text-2xl font-extrabold text-slate-900">{t("Practice Exam", "অনুশীলন পরীক্ষা")}</h2><p className="relative mt-2 text-sm leading-6 text-slate-600">{t("Practice question by question with instant correct-answer feedback and explanations.", "একটি একটি প্রশ্ন অনুশীলন করো এবং সঙ্গে সঙ্গে সঠিক উত্তর ও ব্যাখ্যা দেখো।")}</p>
            <span className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white">{t("Start Practice", "অনুশীলন শুরু")}<ChevronRight className="h-4 w-4"/></span><span className="absolute right-6 top-6 text-emerald-600"><Sparkles className="h-6 w-6"/></span>
          </Link>
        </div>
      </main>
    </>
  );
}
