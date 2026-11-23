import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen, BookText, Languages, Calculator, Atom, FlaskConical, Dna, Monitor, Ruler,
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

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };

function Subjects() {
  const { t, lang } = useLang();
  const [sel, setSel] = useState(Route.useSearch().s ?? "chemistry");
  const [chapterSearch, setChapterSearch] = useState("");
  const [rulesChapter, setRulesChapter] = useState<{ id: string; chapter_no: number; title: string; title_bn: string | null } | null>(null);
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
  const filteredChapters = useMemo(() => (data?.chapters ?? []).filter(ch => {
    const title = lang === "bn" ? (ch.title_bn || ch.title) : ch.title;
    return `${title} ${ch.title} ${ch.title_bn || ""} ${ch.chapter_no}`.toLowerCase().includes(chapterSearch.toLowerCase());
  }), [data?.chapters, chapterSearch, lang]);

  return (
    <>
      <PageTitle title={t("Choose Your Subject", "বিষয় নির্বাচন করো")} sub={t("Learn chapter by chapter. Practice anytime or join a scheduled live exam.", "অধ্যায়ভিত্তিক প্রস্তুতি নাও। নিজের মতো Practice করো অথবা Live Exam-এ অংশ নাও।")} />
      <div className="subjects-page-stage mx-auto max-w-7xl space-y-9 px-4 py-8 sm:px-6 lg:px-8">
        <section className="subject-card-stage">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="eyebrow mb-2">{t("YOUR LEARNING PATH", "তোমার পড়াশোনার পথ")}</p><h2 className="font-display text-2xl font-extrabold tracking-tight text-primary">{t("Explore subjects", "বিষয়গুলো দেখো")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Choose a subject to unlock its chapters and exams.", "অধ্যায় ও পরীক্ষা দেখতে একটি বিষয় বেছে নাও।")}</p></div>
            <span className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground">SSC 2027 · {subjects.length} subjects</span>
          </div>
          <div className="subject-grid grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {subjects.map((s, index) => {
              const active = sel === s.id;
              const SubjectIcon = subjectIcons[s.id] ?? BookOpen;
              return (
                <button key={s.id} type="button" onClick={() => { setSel(s.id); setChapterSearch(""); }} aria-pressed={active}
                  className={`subject-choice-card subject-tone-${index % 8} ${active ? "subject-choice-active" : ""} group relative min-h-[142px] overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`}>
                  {!active && <span className="subject-choice-number">{String(index + 1).padStart(2, "0")}</span>}
                  {active && <span className="subject-choice-check" aria-hidden="true"><CheckCircle2 className="h-4 w-4" /></span>}
                  <span className="subject-choice-icon"><SubjectIcon className="h-[26px] w-[26px]" strokeWidth={1.9} /></span>
                  <span className="subject-choice-title mt-4 flex items-center gap-2 text-xl font-bold leading-snug">{active && <span className="subject-choice-number-inline">{String(index + 1).padStart(2, "0")}</span>}{lang === "bn" ? s.bn : s.en}</span>
                  <span className="subject-choice-description mt-2">{t("Explore lessons and build confidence in this subject.", "এই বিষয়ের পাঠ অন্বেষণ করো এবং আত্মবিশ্বাস বাড়াও।")}</span>
                  <span className="subject-choice-chips mt-4 flex flex-wrap gap-2"><span>{t("Chapters", "অধ্যায়")}</span><span>{t("MCQ practice", "MCQ অনুশীলন")}</span></span>
                  <span className="subject-choice-meta mt-auto flex items-center gap-1 pt-5 text-sm font-semibold">{active ? <><CheckCircle2 className="h-4 w-4"/> Selected</> : <>Explore <ArrowUpRight className="h-4 w-4"/></>}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="relative overflow-hidden rounded-[28px] bg-hero p-6 text-primary-foreground shadow-card sm:p-8 lg:p-9">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-white/10" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90"><Sparkles className="h-3.5 w-3.5"/> Smart Learning Space</div>
              <div className="flex items-center gap-3"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10"><SelectedSubjectIcon className="h-7 w-7" /></span><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-white/60">Currently exploring</p><h2 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{lang === "bn" ? selected?.bn : selected?.en}</h2></div></div>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">{t("Build confidence one chapter at a time. Practice the full question bank or prepare for a live challenge.", "একটি একটি অধ্যায় শেষ করে আত্মবিশ্বাস বাড়াও। সব MCQ অনুশীলন করো অথবা Live Exam-এর প্রস্তুতি নাও।")}</p>
              <Link to="/exam/mcq" search={{ s: sel, chapter: undefined, exam: undefined }} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-primary shadow-lg transition hover:-translate-y-0.5 hover:bg-white/90"><BookOpen className="h-4 w-4"/> Practice all questions <ChevronRight className="h-4 w-4"/></Link>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[330px]">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Layers3 className="mx-auto h-4 w-4 text-sky-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{data?.chapters.length ?? "—"}</div><div className="mt-1 text-[11px] font-medium text-white/65">Chapters</div></div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Target className="mx-auto h-4 w-4 text-teal-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{data ? Object.values(data.questionCounts).reduce((sum, count) => sum + count, 0) : "—"}</div><div className="mt-1 text-[11px] font-medium text-white/65">MCQ Bank</div></div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3 text-center backdrop-blur-sm sm:p-4"><Radio className="mx-auto h-4 w-4 text-amber-200"/><div className="mt-2 text-2xl font-extrabold tabular-nums">{liveExams.length}</div><div className="mt-1 text-[11px] font-medium text-white/65">Live Exams</div></div>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="eyebrow mb-2">PRACTICE BY CHAPTER</p><h2 className="font-display text-2xl font-extrabold tracking-tight text-primary">Chapter-wise practice</h2><p className="mt-1 text-sm text-muted-foreground">প্রতিটি অধ্যায়ের MCQ আলাদাভাবে অনুশীলন করো।</p></div>
            <span className="rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-primary">{data?.chapters.length ?? 0} chapters</span>
          </div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={chapterSearch} onChange={e => setChapterSearch(e.target.value)} placeholder="Search chapters..." aria-label="Search chapters" className="form-control-premium w-full pl-10"/></div>
            <p className="text-xs text-muted-foreground">{filteredChapters.length} of {data?.chapters.length ?? 0} chapters shown</p>
          </div>
          {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(n => <div key={n} className="h-48 animate-pulse rounded-2xl border border-border bg-muted/60"/>)}</div> : error ? <div className={card + " border-destructive/30 text-sm text-destructive"}>{error.message}</div> : !data?.chapters.length ? <div className={card + " py-12 text-center"}><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-secondary text-primary"><FlaskConical className="h-7 w-7"/></span><p className="mt-4 font-bold text-primary">এখনো কোনো Chapter যোগ করা হয়নি।</p><p className="mt-1 text-sm text-muted-foreground">Admin Panel → Chapters থেকে প্রথমে অধ্যায়গুলো তৈরি করতে হবে।</p></div> : !filteredChapters.length ? <div className={card + " py-10 text-center text-sm text-muted-foreground"}>No chapters match “{chapterSearch}”. Try another search.</div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredChapters.map(ch => {
              const count = data.questionCounts[ch.id] ?? 0;
              return <button key={ch.id} type="button" onClick={() => setRulesChapter(ch)} className="group flex min-h-[104px] w-full flex-col rounded-xl border border-border bg-card p-3 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-[112px] sm:p-3.5">
                <div className="flex w-full items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-2 py-1 text-[10px] font-bold text-primary"><BookOpen className="h-3 w-3"/> {t("Chapter", "অধ্যায়")} {ch.chapter_no}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"/></div>
                <h3 className="mt-2 line-clamp-2 w-full font-display text-sm font-bold leading-snug text-primary">{lang === "bn" ? (ch.title_bn || ch.title) : ch.title}</h3>
                {lang === "bn" && ch.title_bn && <p className="mt-0.5 w-full truncate text-[10px] text-muted-foreground">{ch.title}</p>}
                <div className="mt-auto flex w-full items-center gap-1.5 pt-2 text-[10px] font-medium text-muted-foreground"><Target className="h-3 w-3"/>{count} {t("MCQ questions", "টি MCQ প্রশ্ন")}</div>
              </button>;
            })}
          </div>}
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="eyebrow mb-2">TEST YOUR READINESS</p><h2 className="font-display text-2xl font-extrabold tracking-tight text-primary">Scheduled live exams</h2><p className="mt-1 text-sm text-muted-foreground">নির্ধারিত সময়ে সবার সঙ্গে পরীক্ষা দাও।</p></div>
            <span className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-600"><span className="h-2 w-2 animate-pulse rounded-full bg-rose-500"/><Radio className="h-3.5 w-3.5"/> LIVE ARENA</span>
          </div>
          {liveExams.length ? <div className="grid gap-4 md:grid-cols-2">{liveExams.map(ex => {
            const start = new Date(ex.starts_at).getTime(), end = new Date(ex.ends_at).getTime();
            const active = now >= start && now <= end;
            const attempt = data?.attempts.find(a => a.exam_id === ex.id);
            return <article key={ex.id} className="flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/25 hover:shadow-card sm:p-6">
              <div><div className="flex flex-wrap items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-[10px] font-extrabold tracking-wide ${attempt?.submitted_at ? "bg-emerald-50 text-emerald-700" : active ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-blue-700"}`}>{attempt?.submitted_at ? "COMPLETED" : active ? "LIVE NOW" : "UPCOMING"}</span><span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Clock3 className="h-3.5 w-3.5"/>{ex.duration_minutes} min</span></div>
                <h3 className="mt-4 font-display text-lg font-bold text-primary">{ex.title}</h3>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5"/>{new Date(ex.starts_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</span><span>Negative marking: {ex.negative_mark}</span></div>
              </div>
              {attempt?.submitted_at ? <Link to="/result" search={{ id: attempt.id, live: true }} className={btnLight + " w-full"}>View result · {Number(attempt.score)} marks <ChevronRight className="h-4 w-4"/></Link> : active ? <Link to="/exam/mcq" search={{ s: sel, chapter: undefined, exam: ex.id }} className={btn + " w-full"}><Radio className="h-4 w-4"/>{attempt ? "Resume exam" : "Join live exam"} <ChevronRight className="h-4 w-4"/></Link> : <div className="rounded-xl bg-muted/70 px-4 py-3 text-center text-xs font-medium text-muted-foreground">{attempt ? "তোমার পরীক্ষা শুরু হয়েছে; Resume করে চালিয়ে যাও" : "পরীক্ষা শুরু হলে Join করতে পারবে"}</div>}
            </article>;
          })}</div> : <div className={card + " py-10 text-center"}><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-secondary text-primary"><CalendarClock className="h-6 w-6"/></span><p className="mt-3 font-semibold text-primary">এই Subject-এর জন্য বর্তমানে কোনো Scheduled Live Exam নেই।</p><p className="mt-1 text-xs text-muted-foreground">নতুন পরীক্ষা প্রকাশিত হলে এখানে দেখা যাবে।</p></div>}
        </section>
      </div>

      {rulesChapter && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/65 px-4 py-6 backdrop-blur-sm" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRulesChapter(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="exam-rules-title" className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-card shadow-2xl">
          <div className="relative overflow-hidden bg-hero px-5 py-6 text-white sm:px-6">
            <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border border-white/10"/>
            <div className="relative flex items-start justify-between gap-3"><div><span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/85"><ShieldCheck className="h-3 w-3"/> {t("Before you begin", "শুরু করার আগে")}</span><h2 id="exam-rules-title" className="mt-3 font-display text-xl font-extrabold">{t("Exam Rules", "পরীক্ষার নিয়মাবলি")}</h2><p className="mt-1 text-sm text-white/75">{lang === "bn" ? (rulesChapter.title_bn || rulesChapter.title) : rulesChapter.title}</p></div><button type="button" onClick={() => setRulesChapter(null)} aria-label={t("Close", "বন্ধ করো")} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20">×</button></div>
          </div>
          <div className="space-y-3 p-5 sm:p-6">
            <p className="text-sm font-semibold text-foreground">{t("Please read these rules before starting.", "শুরু করার আগে নিয়মগুলো পড়ে নাও।")}</p>
            <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("The practice timer starts only after you click Start Exam.", "Start Exam চাপার পরই অনুশীলনের সময় গণনা শুরু হবে।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("Choose one answer for each MCQ question.", "প্রতিটি MCQ প্রশ্নের জন্য একটি উত্তর নির্বাচন করো।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("You can move between questions and review your answers.", "প্রশ্নগুলোর মধ্যে যাওয়া এবং উত্তর পুনরায় দেখা যাবে।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("Submit when finished to view your result.", "শেষ হলে Submit করে ফলাফল দেখো।")}</li>
            </ul>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row"><button type="button" onClick={() => setRulesChapter(null)} className={btnLight + " flex-1 justify-center"}>{t("Not now", "এখন নয়")}</button><Link to="/exam/mcq" search={{ s: sel, chapter: rulesChapter.id, exam: undefined }} onClick={() => setRulesChapter(null)} className={btn + " flex-1 justify-center"}>{t("Start Exam", "পরীক্ষা শুরু করো")} <ChevronRight className="h-4 w-4"/></Link></div>
          </div>
        </section>
      </div>}
    </>
  );
}
