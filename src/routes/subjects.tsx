import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  BookOpen, BookText, Languages, Calculator, Atom, FlaskConical, Dna, Monitor, Ruler, Leaf, BriefcaseBusiness, WalletCards, Landmark, Globe2, HeartPulse, House,
  Clock3, Radio, ChevronRight, Sparkles, Search, CheckCircle2, Layers3, Target, ArrowUpRight, CalendarClock,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : undefined }),
  head: () => meta("Select Subject", "Choose a subject, chapter and practice or live exam."),
  component: () => <RequireAuth><Subjects /></RequireAuth>,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, "bangla-grammar": BookText, english: Languages, math: Calculator, accounting: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler, agriculture: Leaf, business: BriefcaseBusiness, finance: WalletCards, economics: Landmark, bgs: Globe2, history: Landmark, geography: Globe2, civics: Landmark, "home-science": House };
const subjectDescriptions: Record<string, { en: string; bn: string }> = {
  bangla: { en: "Literature, reading comprehension and language skills.", bn: "সাহিত্য, অনুধাবন, ব্যাকরণ ও ভাষাদক্ষতা চর্চা।" },
  "bangla-grammar": { en: "Grammar, writing, composition and exam-focused practice.", bn: "ব্যাকরণ, নির্মিতি, লিখন ও পরীক্ষাভিত্তিক অনুশীলন।" },
  english: { en: "Grammar, vocabulary, reading and writing practice.", bn: "Grammar, Vocabulary, Reading ও Writing অনুশীলন।" },
  math: { en: "Build problem-solving skills with chapter-wise MCQs.", bn: "অধ্যায়ভিত্তিক অঙ্ক ও সমস্যা সমাধানের দক্ষতা বাড়াও।" },
  physics: { en: "Understand concepts, formulas and numerical problems.", bn: "ধারণা, সূত্র ও গাণিতিক সমস্যা ভালোভাবে আয়ত্ত করো।" },
  chemistry: { en: "Master reactions, concepts and important equations.", bn: "বিক্রিয়া, ধারণা ও গুরুত্বপূর্ণ সমীকরণ অনুশীলন করো।" },
  biology: { en: "Revise life science, diagrams and key concepts.", bn: "জীববিজ্ঞান, চিত্র ও গুরুত্বপূর্ণ বিষয়গুলো ঝালিয়ে নাও।" },
  ict: { en: "Learn digital concepts, systems and practical topics.", bn: "ডিজিটাল ধারণা, সিস্টেম ও ব্যবহারিক বিষয় শিখে নাও।" },
  hmath: { en: "Practice advanced formulas and multi-step problems.", bn: "উচ্চতর সূত্র ও ধাপে ধাপে সমাধানের অনুশীলন করো।" },
  bgs: { en: "Explore Bangladesh, society and the wider world.", bn: "বাংলাদেশ, সমাজ ও বিশ্বসম্পর্কিত বিষয় জানো।" },
  history: { en: "Study historical events, timelines and civilization.", bn: "ঐতিহাসিক ঘটনা, সময়রেখা ও সভ্যতা সম্পর্কে জানো।" },
  geography: { en: "Explore maps, environment and physical geography.", bn: "মানচিত্র, পরিবেশ ও প্রাকৃতিক ভূগোল অনুশীলন করো।" },
  civics: { en: "Understand citizenship, rights and government.", bn: "নাগরিকতা, অধিকার ও রাষ্ট্রব্যবস্থা বুঝে নাও।" },
  economics: { en: "Learn markets, resources and economic principles.", bn: "বাজার, সম্পদ ও অর্থনীতির মৌলিক ধারণা আয়ত্ত করো।" },
  accounting: { en: "Practice transactions, statements and calculations.", bn: "লেনদেন, হিসাব ও আর্থিক বিবরণী অনুশীলন করো।" },
  business: { en: "Explore entrepreneurship, planning and management.", bn: "উদ্যোক্তা, পরিকল্পনা ও ব্যবস্থাপনার ধারণা শেখো।" },
  finance: { en: "Understand banking, savings and financial decisions.", bn: "ব্যাংকিং, সঞ্চয় ও আর্থিক সিদ্ধান্ত সম্পর্কে জানো।" },
  agriculture: { en: "Learn crops, soil, farming and sustainable practices.", bn: "ফসল, মাটি, কৃষিকাজ ও টেকসই পদ্ধতি শিখে নাও।" },
  "home-science": { en: "Explore family life, nutrition and daily living skills.", bn: "পারিবারিক জীবন, পুষ্টি ও দৈনন্দিন জীবনদক্ষতা শেখো।" },
};

function Subjects() {
  const { t, lang } = useLang();
  const [subjectSearch, setSubjectSearch] = useState("");
  const filteredSubjects = subjects.map((subject, index) => ({ subject, index })).filter(({ subject }) => `${subject.bn} ${subject.en}`.toLowerCase().includes(subjectSearch.trim().toLowerCase()));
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
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark, show_result").eq("subject", sel).eq("status", "published").order("starts_at"),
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
    staleTime: 60_000,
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
      <div className="subjects-page-stage mx-auto max-w-7xl space-y-9 px-4 py-8 sm:px-6 lg:px-8">
        <section className="subject-card-stage">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="eyebrow mb-2">{t("YOUR LEARNING PATH", "তোমার পড়াশোনার পথ")}</p><h2 className="font-display text-2xl font-extrabold tracking-tight text-primary">{t("Explore subjects", "বিষয়গুলো দেখো")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Choose a subject to unlock its chapters and exams.", "অধ্যায় ও পরীক্ষা দেখতে একটি বিষয় বেছে নাও।")}</p></div>
            <span className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground">SSC 2027 · {subjects.length} subjects</span>
          </div>
          <div className="subject-discovery-toolbar mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="subject-search-box flex min-h-12 flex-1 items-center gap-3 rounded-2xl border px-4">
              <Search className="h-5 w-5 shrink-0" />
              <input value={subjectSearch} onChange={event => setSubjectSearch(event.target.value)} type="search" aria-label={t("Search subjects", "বিষয় খুঁজুন")} placeholder={t("Search by subject name in Bangla or English…", "বাংলা বা ইংরেজিতে বিষয় খুঁজুন…")} className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:font-normal" />
              {subjectSearch && <button type="button" onClick={() => setSubjectSearch("")} className="rounded-lg px-2 py-1 text-xs font-bold">{t("Clear", "মুছুন")}</button>}
            </div>
            <span className="subject-result-count self-start rounded-full px-3 py-2 text-xs font-extrabold sm:self-auto">{t("Showing", "দেখানো হচ্ছে")} {filteredSubjects.length} / {subjects.length}</span>
          </div>
          <div className="subject-grid grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {filteredSubjects.map(({ subject: s, index }) => {
              const active = sel === s.id;
              const SubjectIcon = subjectIcons[s.id] ?? BookOpen;
              return (
                <Link key={s.id} to="/subjects/chapters" search={{ s: s.id }}
                  className={`subject-choice-card subject-tone-${index % 8} ${active ? "subject-choice-active" : ""} group relative flex min-h-[142px] flex-col overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`}>
                  {!active && <span className="subject-choice-number">{String(index + 1).padStart(2, "0")}</span>}
                  {active && <span className="subject-choice-check" aria-hidden="true"><CheckCircle2 className="h-4 w-4" /></span>}
                  <span className="subject-choice-icon"><SubjectIcon className="h-[26px] w-[26px]" strokeWidth={1.9} /></span>
                  <span className="subject-choice-title mt-4 flex items-center gap-2 text-xl font-bold leading-snug">{active && <span className="subject-choice-number-inline">{String(index + 1).padStart(2, "0")}</span>}{lang === "bn" ? s.bn : s.en}</span>
                  <span className="subject-choice-description mt-2">{lang === "bn" ? subjectDescriptions[s.id]?.bn : subjectDescriptions[s.id]?.en}</span>
                  <span className="subject-choice-chips mt-3 flex flex-wrap gap-1.5">{active && data ? <><span>{data.chapters.length} {t("Chapters", "অধ্যায়")}</span><span>{Object.values(data.questionCounts).reduce((sum, count) => sum + count, 0)} MCQ</span></> : <span>{t("Chapters · MCQ practice", "অধ্যায় · MCQ অনুশীলন")}</span>}</span>
                  <span className="subject-choice-meta mt-auto flex items-center gap-1 pt-5 text-sm font-semibold">{active ? <><CheckCircle2 className="h-4 w-4"/> {t("Selected", "নির্বাচিত")}</> : <>{t("Explore", "দেখো")} <ArrowUpRight className="h-4 w-4"/></>}</span>
                </Link>
              );
            })}
          </div>
          {filteredSubjects.length === 0 && <div className="subject-empty-state rounded-2xl border px-5 py-10 text-center"><Search className="mx-auto h-8 w-8" /><p className="mt-3 font-bold">{t("No matching subject found", "কোনো বিষয় পাওয়া যায়নি")}</p><p className="mt-1 text-sm">{t("Try another Bangla or English keyword.", "অন্য বাংলা বা ইংরেজি শব্দ দিয়ে খুঁজে দেখো।")}</p><button type="button" onClick={() => setSubjectSearch("")} className="mt-4 rounded-xl px-4 py-2 text-sm font-bold">{t("Show all subjects", "সব বিষয় দেখাও")}</button></div>}
        </section>

        <section className="relative overflow-hidden rounded-[28px] bg-hero p-6 text-primary-foreground shadow-card sm:p-8 lg:p-9">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90"><Sparkles className="h-3.5 w-3.5"/> Smart Learning Space</div>
              <div className="flex items-center gap-3"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10"><SelectedSubjectIcon className="h-7 w-7" /></span><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-white/60">Currently exploring</p><h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{lang === "bn" ? selected?.bn : selected?.en}</h2></div></div>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">{t("Build confidence one chapter at a time. Practice the full question bank or prepare for a live challenge.", "একটি একটি অধ্যায় শেষ করে আত্মবিশ্বাস বাড়াও। সব MCQ অনুশীলন করো অথবা Live Exam-এর প্রস্তুতি নাও।")}</p>
              
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[330px]">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Layers3 className="mx-auto h-4 w-4 text-sky-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{data?.chapters.length ?? "—"}</div><div className="mt-1 text-[11px] font-medium text-white/65">Chapters</div></div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Target className="mx-auto h-4 w-4 text-teal-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{data ? Object.values(data.questionCounts).reduce((sum, count) => sum + count, 0) : "—"}</div><div className="mt-1 text-[11px] font-medium text-white/65">{t("MCQ Bank", "MCQ ভান্ডার")}</div></div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Radio className="mx-auto h-4 w-4 text-amber-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{liveExams.length}</div><div className="mt-1 text-[11px] font-medium text-white/65">{t("Live Exams", "লাইভ পরীক্ষা")}</div></div>
            </div>
          </div>
        </section>

        <section aria-busy={isLoading}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="eyebrow mb-2">TEST YOUR READINESS</p><h2 className="font-display text-2xl font-extrabold tracking-tight text-primary">{t("Scheduled live exams", "নির্ধারিত লাইভ পরীক্ষা")}</h2><p className="mt-1 text-sm text-muted-foreground">নির্ধারিত সময়ে সবার সঙ্গে পরীক্ষা দাও।</p></div>
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600"><span className="h-2 w-2 animate-pulse rounded-full bg-rose-500"/><Radio className="h-3.5 w-3.5"/> LIVE ARENA</span>
          </div>
          {isLoading ? <div role="status" aria-live="polite" className={card + " py-8 text-center text-sm text-muted-foreground"}>{t("Loading scheduled exams…", "নির্ধারিত পরীক্ষা লোড হচ্ছে…")}</div> : error ? <div role="alert" className={card + " py-4 text-sm text-destructive"}>{error.message}</div> : liveExams.length ? <div className="grid gap-4 md:grid-cols-2">{liveExams.map(ex => {
            const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
            const active = now >= start && now <= end;
            const attempt = data?.attempts.find(a => a.exam_id === ex.id);
            return <article key={ex.id} className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/25 hover:shadow-card sm:p-6">
              <div><div className="flex flex-wrap items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wide ${attempt?.submitted_at ? "bg-emerald-50 text-emerald-700" : active ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-blue-700"}`}>{attempt?.submitted_at ? "COMPLETED" : active ? "LIVE NOW" : "UPCOMING"}</span><span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/>{ex.duration_minutes} min</span></div>
                <h3 className="mt-4 font-display text-lg font-bold text-primary">{ex.title}</h3>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5"/>{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</span><span>Negative marking: {ex.negative_mark}</span></div>
              </div>
              {attempt?.submitted_at ? (ex.show_result ? <Link to="/result" search={{ id: attempt.id, live: true, timed: false }} className={btnLight + " w-full"}>View result · {Number(attempt.score)} marks <ChevronRight className="h-4 w-4"/></Link> : <div className="rounded-xl bg-muted/70 px-4 py-3 text-center text-xs font-medium text-muted-foreground">পরীক্ষা জমা হয়েছে · ফলাফল প্রকাশের অপেক্ষায়</div>) : active ? <Link to="/exam/mcq" search={{ s: sel, chapter: undefined, set: undefined, exam: ex.id, mode: "practice", routine: undefined, religionTrack: undefined }} className={btn + " w-full"}><Radio className="h-4 w-4"/>{attempt ? "Resume exam" : "Join live exam"} <ChevronRight className="h-4 w-4"/></Link> : <div className="rounded-xl bg-muted/70 px-4 py-3 text-center text-xs font-medium text-muted-foreground">{attempt ? "তোমার পরীক্ষা শুরু হয়েছে; Resume করে চালিয়ে যাও" : "পরীক্ষা শুরু হলে Join করতে পারবে"}</div>}
            </article>;
          })}</div> : <div role="status" className={card + " py-10 text-center"}><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-secondary text-primary"><CalendarClock className="h-6 w-6"/></span><p className="mt-3 font-semibold text-primary">এই Subject-এর জন্য বর্তমানে কোনো Scheduled Live Exam নেই।</p><p className="mt-1 text-xs text-muted-foreground">নতুন পরীক্ষা প্রকাশিত হলে এখানে দেখা যাবে।</p></div>}
        </section>
      </div>

    </>
  );
}
