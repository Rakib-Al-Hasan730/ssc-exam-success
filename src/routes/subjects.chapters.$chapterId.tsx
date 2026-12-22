import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Radio } from "lucide-react";
import { useLang } from "@/lib/i18n";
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
      const { data: questionRows, error: countError } = await supabase
        .from("mcq_questions")
        .select("id, set_name")
        .eq("chapter_id", data.id);
      if (countError) throw countError;
      const counts = new Map<string, number>();
      for (const row of questionRows ?? []) {
        const name = row.set_name || "Set 1";
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
      const sets = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
      return { ...data, sets, questionCount: questionRows?.length ?? 0 };
    },
  });

  if (isLoading) {
    return <div role="status" aria-live="polite" aria-label={t("Loading chapter", "অধ্যায় লোড হচ্ছে")} className="mx-auto max-w-4xl px-4 py-20 text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" /><p className="mt-3 text-sm text-muted-foreground">{t("Loading chapter...", "অধ্যায় লোড হচ্ছে...")}</p></div>;
  }

  if (error || !chapter) {
    return <main role="alert" className="mx-auto max-w-xl px-4 py-16"><div className={card + " text-center"}><p className="font-semibold text-primary">{error?.message ?? t("Chapter not found.", "অধ্যায়টি পাওয়া যায়নি।")}</p><Link to="/subjects" search={{ s: undefined }} className={btnLight + " mt-5"}>{t("Back to subjects", "বিষয় তালিকায় ফিরে যাও")}</Link></div></main>;
  }

  const title = lang === "bn" ? (chapter.title_bn || chapter.title) : chapter.title;
  const number = lang === "bn" ? chapter.chapter_no.toLocaleString("bn-BD") : chapter.chapter_no;

  return (
    <>
      <PageTitle title={t("Choose Exam Mode", "পরীক্ষার ধরন বেছে নাও")} sub={t("Choose a question set, then select Live Exam or Practice.", "প্রথমে প্রশ্নের Set বেছে নাও, তারপর Live Exam অথবা Practice নির্বাচন করো।")} />
      <main className="mx-auto max-w-5xl px-4 pb-12">
        <main className="mx-auto max-w-5xl px-4 pb-12 sm:px-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><Link to="/subjects/chapters" search={{ s: chapter.subject }} className={btnLight + " gap-2"}>← {t("Back to chapters", "অধ্যায় তালিকায় ফিরে যাও")}</Link><span className="rounded-full border border-white/40 bg-white/60 px-3 py-1.5 text-xs font-bold text-slate-600">{t("SSC 2027 · Practice Centre", "SSC ২০২৭ · অনুশীলন কেন্দ্র")}</span></div><div className="chapter-summary-glass mb-6 rounded-2xl border p-4 sm:p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Chapter {number}</div>
          <h1 className="mt-1 break-words text-2xl font-extrabold text-primary [overflow-wrap:anywhere]">{title}</h1>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm"><div className="rounded-xl border border-white/30 bg-white/35 px-3 py-2"><p className="text-lg font-extrabold tabular-nums text-primary">{chapter.questionCount.toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</p><p className="text-[11px] font-semibold text-muted-foreground">{t("MCQ questions", "MCQ প্রশ্ন")}</p></div><div className="rounded-xl border border-white/30 bg-white/35 px-3 py-2"><p className="text-lg font-extrabold tabular-nums text-primary">{chapter.sets.length.toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</p><p className="text-[11px] font-semibold text-muted-foreground">{t("Question sets", "প্রশ্ন সেট")}</p></div></div>
        </div>
        {chapter.sets.length ? <div className="space-y-5">
          {chapter.sets.map(([setName, count]) => <section key={setName} className="chapter-set-card rounded-2xl border p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="break-words text-xl font-bold text-primary [overflow-wrap:anywhere]">{setName}</h2><p className="text-sm text-muted-foreground">{count}টি প্রশ্ন</p></div><span className="chapter-set-badge rounded-full px-3 py-1 text-xs font-semibold">{t("Question Set", "প্রশ্ন সেট")} · {count}</span></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, set: setName, exam: undefined, mode: "timed", routine: undefined, religionTrack: undefined }} className="chapter-mode-link chapter-mode-live flex items-center justify-between rounded-xl border p-4 transition"><span><b className="block">{t("Timed Test", "সময়-নির্ধারিত পরীক্ষা")}</b><span className="text-xs">{t("Full set · countdown timer · exam feel", "সম্পূর্ণ সেট · কাউন্টডাউন টাইমার · পরীক্ষার পরিবেশ")}</span></span><Radio className="h-5 w-5"/></Link>
              <Link to="/exam/mcq" search={{ s: chapter.subject, chapter: chapter.id, set: setName, exam: undefined, mode: "practice", routine: undefined, religionTrack: undefined }} className="chapter-mode-link chapter-mode-practice flex items-center justify-between rounded-xl border p-4 transition"><span><b className="block">{t("Practice Mode", "অনুশীলন মোড")}</b><span className="text-xs">{t("One question at a time · learn at your pace", "একটি করে প্রশ্ন · নিজের গতিতে অনুশীলন")}</span></span><BookOpen className="h-5 w-5"/></Link>
            </div>
          </section>)}
        </div> : <div role="status" className={card+" p-6 text-center text-sm text-muted-foreground"}>এই অধ্যায়ে এখনো কোনো MCQ নেই।</div>}
      </main></main>
    </>
  );
}
