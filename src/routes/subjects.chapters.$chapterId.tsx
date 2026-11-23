import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, ListChecks, ShieldCheck, Sparkles, Timer, Wifi } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects/chapters/$chapterId")({
  head: () => meta("Exam Rules", "Review the exam rules before starting a chapter exam."),
  component: () => <RequireAuth><ChapterExamRules /></RequireAuth>,
});

function ChapterExamRules() {
  const { t, lang } = useLang();
  const { chapterId } = Route.useParams();
  const { user } = useAuth();
  const [durationMinutes, setDurationMinutes] = useState(30);
  const { data: chapter, isLoading, error } = useQuery({
    queryKey: ["chapter-exam-rules", chapterId, user?.id],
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

  if (isLoading) return <div className="mx-auto max-w-4xl px-4 py-20 text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"/><p className="mt-3 text-sm text-muted-foreground">{t("Loading chapter...", "অধ্যায় লোড হচ্ছে...")}</p></div>;
  if (error || !chapter) return <main className="mx-auto max-w-xl px-4 py-16"><div className={card + " text-center"}><p className="font-semibold text-primary">{error?.message ?? t("Chapter not found.", "অধ্যায়টি পাওয়া যায়নি।")}</p><Link to="/subjects" search={{ s: undefined }} className={btnLight + " mt-5"}>{t("Back to subjects", "বিষয় তালিকায় ফিরে যাও")}</Link></div></main>;

  const title = lang === "bn" ? (chapter.title_bn || chapter.title) : chapter.title;
  const number = lang === "bn" ? chapter.chapter_no.toLocaleString("bn-BD") : chapter.chapter_no;
  const count = chapter.questionCount.toLocaleString(lang === "bn" ? "bn-BD" : "en-US");

  return (
    <>
      <PageTitle title={t("Exam Rules", "পরীক্ষার নিয়মাবলি")} sub={t("Please review the instructions before you begin.", "পরীক্ষা শুরু করার আগে নিয়মগুলো দেখে নাও।")} />
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        <Link to="/subjects/chapters" search={{ s: chapter.subject }} className={btnLight + " gap-2"}><ArrowLeft className="h-4 w-4"/>{t("Back to chapters", "অধ্যায় তালিকায় ফিরে যাও")}</Link>

        <section className="relative isolate overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br from-[#102A50] via-[#253F83] to-[#116477] p-5 text-white shadow-[0_24px_70px_-32px_rgba(20,45,100,.55)] sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/15"/>
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl"/>
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl"><BookOpen className="h-7 w-7"/></span>
              <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-cyan-100/75">{t("SELECTED CHAPTER", "নির্বাচিত অধ্যায়")}</p><h1 className="mt-1 break-words font-display text-2xl font-extrabold sm:text-3xl">{title}</h1><p className="mt-1 text-sm text-white/70">{subjectName(chapter.subject, lang)} · {t("Chapter", "অধ্যায়")} {number} · {count} MCQ</p></div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center backdrop-blur-xl"><div className="text-2xl font-extrabold tabular-nums">{count}</div><div className="text-[10px] font-bold uppercase tracking-wider text-white/65">{t("Questions", "প্রশ্ন")}</div></div>
          </div>
        </section>

        <section className="rounded-[26px] border border-indigo-200/60 bg-gradient-to-br from-white via-slate-50 to-indigo-50 p-5 shadow-[0_18px_50px_-32px_rgba(49,46,129,.35)] dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950 sm:p-7">
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200"><ShieldCheck className="h-5 w-5"/></span><div><h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">{t("Before you start", "শুরু করার আগে")}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{t("A few important things to remember", "কয়েকটি গুরুত্বপূর্ণ বিষয় মনে রাখবে")}</p></div></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex gap-3 rounded-2xl border border-indigo-100 bg-white/75 p-4 dark:border-white/10 dark:bg-white/5"><Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300"/><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t("Countdown starts after confirmation", "Start Exam চাপার পর সময় গণনা শুরু হবে")}</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{t("The exam session and timer are created only when you press Start Exam.", "তুমি Start Exam চাপলেই শুধু পরীক্ষা ও টাইমার শুরু হবে।")}</p></div></div>
            <div className="flex gap-3 rounded-2xl border border-indigo-100 bg-white/75 p-4 dark:border-white/10 dark:bg-white/5"><ListChecks className="mt-0.5 h-5 w-5 shrink-0 text-cyan-600 dark:text-cyan-300"/><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t("Answer every question", "প্রতিটি প্রশ্নের উত্তর দাও")}</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{t("Review your answers before submitting the exam.", "জমা দেওয়ার আগে উত্তরগুলো দেখে নিতে পারবে।")}</p></div></div>
            <div className="flex gap-3 rounded-2xl border border-indigo-100 bg-white/75 p-4 dark:border-white/10 dark:bg-white/5"><Wifi className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300"/><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t("Keep your connection stable", "ইন্টারনেট সংযোগ সচল রাখো")}</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{t("Your answers are saved while you work. Avoid refreshing the page.", "পরীক্ষার সময় উত্তর সংরক্ষিত হবে। পেজ Refresh করা থেকে বিরত থাকো।")}</p></div></div>
            <div className="flex gap-3 rounded-2xl border border-indigo-100 bg-white/75 p-4 dark:border-white/10 dark:bg-white/5"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-300"/><div><p className="text-sm font-bold text-slate-800 dark:text-slate-100">{t("Submit to see your result", "ফলাফল দেখতে Submit করো")}</p><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{t("When time ends, a timed exam is submitted automatically.", "সময় শেষ হলে timed exam স্বয়ংক্রিয়ভাবে জমা হবে।")}</p></div></div>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-[24px] border border-white/60 bg-white/70 p-5 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/70 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div><div className="flex items-center gap-2"><Timer className="h-5 w-5 text-indigo-600 dark:text-indigo-300"/><h2 className="font-bold text-slate-900 dark:text-white">{t("Exam duration", "পরীক্ষার সময়")}</h2></div><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("Choose your countdown duration. This timer will not run until you start.", "কত সময় পরীক্ষা দেবে বেছে নাও। Start না করা পর্যন্ত সময় চলবে না।")}</p></div>
          <select aria-label={t("Exam duration", "পরীক্ষার সময়")} className="form-control-premium min-w-36 sm:w-40" value={durationMinutes} onChange={event => setDurationMinutes(Number(event.target.value))}>{[15, 30, 45, 60].map(minutes => <option key={minutes} value={minutes}>{minutes} {t("minutes", "মিনিট")}</option>)}</select>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, exam: undefined, mode: "timed", duration: durationMinutes }} className={btn + " min-h-14 w-full justify-center gap-2 rounded-2xl py-4 text-base shadow-lg shadow-indigo-900/15"}><Timer className="h-5 w-5"/>{t("Start Exam", "পরীক্ষা শুরু করো")}<Sparkles className="h-4 w-4"/></Link>
          <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, exam: undefined, mode: "practice", duration: 30 }} className={btnLight + " min-h-14 w-full justify-center gap-2 rounded-2xl py-4 text-base"}><BookOpen className="h-5 w-5"/>{t("Start Practice (No timer)", "অনুশীলন শুরু (সময় ছাড়া)")}</Link>
        </div>
        <p className="text-center text-xs text-muted-foreground">{t("By selecting Start Exam, you agree to follow these rules.", "Start Exam নির্বাচন করে তুমি এই নিয়মগুলো মেনে নিচ্ছ।")}</p>
      </main>
    </>
  );
}
