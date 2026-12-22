import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Atom, BookOpen, BookText, Calculator, ChevronRight, FlaskConical, Languages, Monitor, Search, Target, Dna, Ruler, TrendingDown, AlertCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjectName, subjects } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects/chapters")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : "physics" }),
  head: () => meta("Explore Chapters", "Browse subject chapters and start chapter-wise MCQ practice."),
  component: () => <RequireAuth><ChapterExplorer /></RequireAuth>,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };
const chapterTones = ["chapter-glass-blue", "chapter-glass-violet", "chapter-glass-teal", "chapter-glass-cyan"];

function ChapterExplorer() {
  const { t, lang } = useLang();
  const { s } = Route.useSearch();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [chapterFilter, setChapterFilter] = useState<"all" | "unpracticed" | "revise" | "ontrack">("all");

  const subject = subjects.find(item => item.id === s);
  const SubjectIcon = subjectIcons[s] ?? BookOpen;
  const { data, isLoading, error } = useQuery({
    queryKey: ["subject-chapters-page", s, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data: chapters, error: chapterError } = await supabase
        .from("chapters")
        .select("id, subject, chapter_no, title, title_bn")
        .eq("subject", s)
        .order("chapter_no");
      if (chapterError) throw chapterError;
      const rows = chapters ?? [];
      // routine tables are not yet represented in the generated client schema.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const looseSupabase = supabase as any;
      const [counts, attemptsResult, liveResult, routineResult] = await Promise.all([
        Promise.all(rows.map(ch =>
          supabase.from("mcq_questions").select("id", { count: "exact", head: true }).eq("chapter_id", ch.id)
        )),
        supabase.from("exam_attempts")
          .select("id, chapter_id, details, correct, incorrect, unanswered, total, created_at")
          .eq("user_id", user!.id).eq("subject", s).order("created_at", { ascending: false }).limit(200),
        supabase.from("live_exam_attempts")
          .select("id, exam_id, details, submitted_at, started_at")
          .eq("user_id", user!.id).not("submitted_at", "is", null).order("started_at", { ascending: false }).limit(200),
        looseSupabase.from("routine_exam_attempts")
          .select("id, routine_event_id, mcq_answers, submitted_at, status")
          .eq("user_id", user!.id).in("status", ["submitted", "graded"]).order("submitted_at", { ascending: false }).limit(200),
      ]);
      const countError = counts.find(result => result.error)?.error;
      if (countError || attemptsResult.error || liveResult.error || routineResult.error) throw countError ?? attemptsResult.error ?? liveResult.error ?? routineResult.error;
      const attempts = attemptsResult.data ?? [];
      type RoutineAttempt = { routine_event_id: string; mcq_answers: Record<string, unknown> | null; submitted_at: string | null };
      type RoutineEvent = { id: string; subject: string };
      type RoutineAnswerKey = { question_id: string; correct: number };
      const routineRows = (routineResult.data ?? []) as RoutineAttempt[];
      const routineIds: string[] = [...new Set(routineRows.map(row => row.routine_event_id))];
      const routineEventsResult = routineIds.length
        ? await looseSupabase.from("routine_events").select("id, subject").in("id", routineIds)
        : { data: [], error: null };
      if (routineEventsResult.error) throw routineEventsResult.error;
      const routineEvents = (routineEventsResult.data ?? []) as RoutineEvent[];
      const routineSubjects = new Map<string, string>(routineEvents.map(row => [row.id, row.subject]));
      const relevantRoutine = routineRows.filter(row => routineSubjects.get(row.routine_event_id) === s);
      const liveIds = [...new Set((liveResult.data ?? []).map(row => row.exam_id))];
      const liveExamsResult = liveIds.length
        ? await supabase.from("live_exams").select("id, subject").in("id", liveIds)
        : { data: [], error: null };
      if (liveExamsResult.error) throw liveExamsResult.error;
      const liveSubjects = new Map((liveExamsResult.data ?? []).map(row => [row.id, row.subject]));
      const relevantLive = (liveResult.data ?? []).filter(row => liveSubjects.get(row.exam_id) === s);
      const routineQuestionIds: string[] = [...new Set(relevantRoutine.flatMap(attempt =>
        attempt.mcq_answers && typeof attempt.mcq_answers === "object" && !Array.isArray(attempt.mcq_answers)
          ? Object.keys(attempt.mcq_answers) : []
      ))];
      const routineKeysResult = routineQuestionIds.length
        ? await supabase.from("mcq_answers").select("question_id, correct").in("question_id", routineQuestionIds)
        : { data: [], error: null };
      if (routineKeysResult.error) throw routineKeysResult.error;
      const routineKeyRows = (routineKeysResult.data ?? []) as RoutineAnswerKey[];
      const routineKeys = new Map<string, number>(routineKeyRows.map(row => [row.question_id, row.correct]));
      const allDetails = [
        ...attempts.flatMap(attempt => Array.isArray(attempt.details) ? attempt.details : []),
        ...relevantLive.flatMap(attempt => Array.isArray(attempt.details) ? attempt.details : []),
      ] as Array<{ id?: unknown }>;
      const questionIds = [...new Set([...allDetails.map(item =>
        typeof item?.id === "string" ? item.id : null
      ).filter((id): id is string => !!id), ...routineQuestionIds])];
      // The generated Supabase schema predates the additive topic column; keep this cast local.
      const questionRows = questionIds.length
        ? await (supabase as any).from("mcq_questions").select("id, chapter_id, topic").in("id", questionIds) // eslint-disable-line @typescript-eslint/no-explicit-any
        : { data: [], error: null };
      if (questionRows.error) throw questionRows.error;
      const questionMetadataRows = (questionRows.data ?? []) as Array<{ id: string; chapter_id: string | null; topic: string | null }>;
      const questionChapter = new Map<string, string>(questionMetadataRows.filter((row): row is { id: string; chapter_id: string; topic: string | null } => !!row.chapter_id).map(row => [row.id, row.chapter_id]));
      const questionTopic = new Map<string, string>(questionMetadataRows.filter((row): row is { id: string; chapter_id: string | null; topic: string } => typeof row.topic === "string" && !!row.topic.trim()).map(row => [row.id, row.topic.trim()]));
      const stats = new Map<string, { attempted: number; correct: number; lastAttempt: string | null }>();
      const topicStats = new Map<string, { attempted: number; correct: number }>();
      const addTopic = (questionId: string, isCorrect: boolean) => { const topic = questionTopic.get(questionId); if (!topic) return; const current = topicStats.get(topic) ?? { attempted: 0, correct: 0 }; current.attempted += 1; current.correct += isCorrect ? 1 : 0; topicStats.set(topic, current); };
      const add = (chapterId: string, attempted: number, correct: number, date: string) => {
        const current = stats.get(chapterId) ?? { attempted: 0, correct: 0, lastAttempt: null };
        current.attempted += attempted;
        current.correct += correct;
        if (!current.lastAttempt || date > current.lastAttempt) current.lastAttempt = date;
        stats.set(chapterId, current);
      };
      for (const attempt of attempts) {
        const details = Array.isArray(attempt.details) ? attempt.details : [];
        let mapped = 0;
        for (const item of details as Array<{ id?: string; picked?: number | null; correct?: number }>) {
          const chapterId = item.id ? questionChapter.get(item.id) : null;
          if (!chapterId || item.picked === null || item.picked === undefined) continue;
          mapped += 1;
          add(chapterId, 1, Number(item.picked) === Number(item.correct) ? 1 : 0, attempt.created_at);
          addTopic(item.id!, Number(item.picked) === Number(item.correct));
        }
        if (!mapped && attempt.chapter_id && Number(attempt.total) > 0) {
          const attempted = Math.max(0, Number(attempt.total) - Number(attempt.unanswered ?? 0));
          add(attempt.chapter_id, attempted, Math.min(attempted, Number(attempt.correct ?? 0)), attempt.created_at);
        }
      }
      for (const attempt of relevantLive) {
        const details = Array.isArray(attempt.details) ? attempt.details : [];
        for (const item of details as Array<{ id?: string; picked?: number | null; correct?: number }>) {
          const chapterId = item.id ? questionChapter.get(item.id) : null;
          if (!chapterId || item.picked === null || item.picked === undefined) continue;
          add(chapterId, 1, Number(item.picked) === Number(item.correct) ? 1 : 0, attempt.submitted_at ?? attempt.started_at);
          addTopic(item.id!, Number(item.picked) === Number(item.correct));
        }
      }
      for (const attempt of relevantRoutine) {
        const answers = attempt.mcq_answers && typeof attempt.mcq_answers === "object" && !Array.isArray(attempt.mcq_answers)
          ? attempt.mcq_answers as Record<string, unknown> : {};
        for (const [questionId, picked] of Object.entries(answers)) {
          const chapterId = questionChapter.get(questionId);
          const correct = routineKeys.get(questionId);
          if (!chapterId || picked === null || picked === undefined || correct === undefined) continue;
          add(chapterId, 1, Number(picked) === Number(correct) ? 1 : 0, attempt.submitted_at ?? "");
          addTopic(questionId, Number(picked) === Number(correct));
        }
      }
      return {
        chapters: rows,
        counts: Object.fromEntries(rows.map((ch, i) => [ch.id, counts[i]?.count ?? 0])),
        performance: Object.fromEntries(stats),
        topicPerformance: Object.fromEntries(topicStats),
      };
    },
  });
  const filtered = useMemo(() => (data?.chapters ?? []).filter(ch => {
    const title = lang === "bn" ? (ch.title_bn || ch.title) : ch.title;
    const matchesSearch = `${title} ${ch.title} ${ch.title_bn || ""} ${ch.chapter_no}`.toLowerCase().includes(search.trim().toLowerCase());
    const stat = data?.performance[ch.id];
    const accuracy = stat && stat.attempted ? stat.correct / stat.attempted * 100 : 0;
    const matchesFilter = chapterFilter === "all"
      || (chapterFilter === "unpracticed" && (!stat || stat.attempted === 0))
      || (chapterFilter === "revise" && !!stat && stat.attempted >= 5 && accuracy < 70)
      || (chapterFilter === "ontrack" && !!stat && stat.attempted >= 5 && accuracy >= 70);
    return matchesSearch && matchesFilter;
  }), [data?.chapters, data?.performance, lang, search, chapterFilter]);
  const displayNumber = (value: number) => lang === "bn" ? value.toLocaleString("bn-BD") : String(value);
  if (pathname !== "/subjects/chapters") return <Outlet />;
  return (
    <>
      <PageTitle title={t("Explore Chapters", "অধ্যায়গুলো দেখো")} sub={t("Choose a chapter and begin focused MCQ practice.", "একটি অধ্যায় বেছে নিয়ে MCQ অনুশীলন শুরু করো।")} />
      <main className="mx-auto w-full max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/subjects" search={{ s: undefined }} className={btnLight + " gap-2"}><ArrowLeft className="h-4 w-4"/>{t("All subjects", "সব বিষয়")}</Link>
          <span className="rounded-full border border-white/50 bg-white/55 px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm backdrop-blur-xl">{t("SSC 2027 · Chapter Library", "SSC ২০২৭ · অধ্যায় তালিকা")}</span>
        </div>

        <section className="relative isolate overflow-hidden rounded-[30px] border border-white/30 bg-gradient-to-br from-[#172554] via-[#3730A3] to-[#0E7490] p-5 text-white shadow-[0_24px_70px_-32px_rgba(30,41,100,.55)] sm:p-8">
          <div className="pointer-events-none absolute -right-14 -top-24 h-72 w-72 rounded-full border border-white/15"/>
          <div className="pointer-events-none absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl"/>
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/12 shadow-inner backdrop-blur-xl sm:h-[76px] sm:w-[76px]"><SubjectIcon className="h-8 w-8 sm:h-9 sm:w-9"/></span>
              <div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-cyan-100/75">{t("SUBJECT CHAPTERS", "বিষয়ের অধ্যায়সমূহ")}</p><h1 className="mt-1 break-words font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{subject ? (lang === "bn" ? subject.bn : subject.en) : subjectName(s, lang)}</h1><p className="mt-1 text-xs text-white/70 sm:text-sm">{t("Every chapter, neatly organized in one place.", "সব অধ্যায় এক জায়গায় সুন্দরভাবে সাজানো।")}</p></div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center shadow-inner backdrop-blur-xl"><div className="text-2xl font-extrabold tabular-nums">{data?.chapters.length ?? "—"}</div><div className="text-[10px] font-bold uppercase tracking-wider text-white/65">{t("Chapters", "অধ্যায়")}</div></div>
          </div>
        </section>

        {data && Object.keys(data.performance).length > 0 && <section className="chapter-insight-card chapter-insight-performance rounded-3xl border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/60 to-cyan-50/50 p-4 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><TrendingDown className="h-5 w-5"/></span>
            <div><h2 className="font-display text-lg font-extrabold text-primary">{t("Your chapter performance", "অধ্যায়ভিত্তিক অগ্রগতি")}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Based on your saved practice, submitted live-exam and routine Model Test answers. A chapter is flagged only after at least 5 answered questions.", "তোমার সংরক্ষিত অনুশীলন, জমা দেওয়া Live Exam ও Routine Model Test-এর উত্তরের ভিত্তিতে। অন্তত ৫টি উত্তর না থাকলে কোনো অধ্যায়কে দুর্বল বলা হবে না।")}</p></div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.chapters.flatMap(ch => {
              const stat = data.performance[ch.id];
              return stat && stat.attempted >= 1 ? [{ ch, stat }] : [];
            }).map(({ ch, stat }) => {
              const accuracy = Math.round(stat.correct / stat.attempted * 100);
              const enough = stat.attempted >= 5;
              const status = !enough ? t("Need more practice data", "আরও অনুশীলন প্রয়োজন") : accuracy < 50 ? t("Priority revision", "অগ্রাধিকার দিয়ে পড়তে হবে") : accuracy < 70 ? t("Needs revision", "পুনরাবৃত্তি প্রয়োজন") : t("On track", "ভালো অগ্রগতি");
              return <div key={ch.id} className="rounded-2xl border border-white bg-white/85 p-3.5">
                <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-bold text-primary">{lang === "bn" ? (ch.title_bn || ch.title) : ch.title}</p><p className="mt-1 text-[11px] text-muted-foreground">{displayNumber(stat.attempted)} {t("answered", "টি উত্তর")} · {displayNumber(accuracy)}% {t("accuracy", "সঠিক")}</p></div>{enough && accuracy < 50 ? <AlertCircle className="h-4 w-4 shrink-0 text-rose-600"/> : null}</div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500" style={{ width: accuracy + "%" }}/></div>
                <p className={`mt-2 text-[11px] font-bold ${enough && accuracy < 50 ? "text-rose-700" : "text-muted-foreground"}`}>{status}</p>
              </div>;
            })}
          </div>
        </section>}
        {data && Object.keys(data.topicPerformance).length > 0 && <section className="chapter-insight-card chapter-insight-topics rounded-3xl border border-cyan-100 bg-gradient-to-br from-white via-cyan-50/50 to-indigo-50/40 p-4 shadow-sm sm:p-6">
          <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-100 text-cyan-800"><Target className="h-5 w-5"/></span><div><h2 className="font-display text-lg font-extrabold text-primary">{t("Topic-wise performance", "টপিকভিত্তিক অগ্রগতি")}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("Only topics explicitly assigned by an admin are shown. A topic is flagged after at least 5 answered questions; untagged questions are excluded.", "শুধু Admin-এর নির্ধারিত টপিক দেখানো হয়। অন্তত ৫টি উত্তর হলে টপিকের অবস্থা নির্ধারণ করা হয়; টপিকবিহীন প্রশ্ন বাদ থাকে।")}</p></div></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(data.topicPerformance).sort((a,b)=>b[1].attempted-a[1].attempted).map(([topic,stat])=>{const accuracy=Math.round(stat.correct/stat.attempted*100);const enough=stat.attempted>=5;const status=!enough?t("Need more data","আরও তথ্য প্রয়োজন"):accuracy<50?t("Priority revision","অগ্রাধিকার দিয়ে পড়তে হবে"):accuracy<70?t("Needs revision","পুনরাবৃত্তি প্রয়োজন"):t("On track","ভালো অগ্রগতি");return <div key={topic} className="rounded-2xl border border-white bg-white/85 p-3.5"><div className="flex items-start justify-between gap-2"><p className="min-w-0 text-sm font-bold text-primary">{topic}</p>{enough&&accuracy<50?<AlertCircle className="h-4 w-4 shrink-0 text-rose-600"/>:null}</div><p className="mt-1 text-[11px] text-muted-foreground">{displayNumber(stat.attempted)} {t("answered","টি উত্তর")} · {displayNumber(accuracy)}% {t("accuracy","সঠিক")}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500" style={{width:accuracy+"%"}}/></div><p className="mt-2 text-[11px] font-bold text-muted-foreground">{status}</p></div>})}</div>
        </section>}
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-1 text-[10px] font-extrabold tracking-[.18em] text-indigo-500">{t("YOUR LEARNING PATH", "তোমার পড়াশোনার পথ")}</p><h2 className="font-display text-xl font-extrabold tracking-tight text-primary sm:text-2xl">{t("All Chapters", "সকল অধ্যায়")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Select any chapter to choose Live Exam or Practice Exam.", "Live Exam অথবা Practice Exam বেছে নিতে একটি অধ্যায় নির্বাচন করো।")}</p></div>
            <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Search chapter name or number...", "অধ্যায়ের নাম বা নম্বর খুঁজুন...")} aria-label={t("Search chapters", "অধ্যায় খুঁজুন")} className="form-control-premium w-full pl-10"/></div>
          </div>
          <div className="chapter-filter-bar mb-4 flex flex-wrap gap-2" role="group" aria-label={t("Filter chapters", "অধ্যায় ফিল্টার")}>
            {([
              ["all", t("All chapters", "সব অধ্যায়")],
              ["unpracticed", t("Not practiced", "অনুশীলন হয়নি")],
              ["revise", t("Needs revision", "পুনরাবৃত্তি দরকার")],
              ["ontrack", t("On track", "ভালো অগ্রগতি")],
            ] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={chapterFilter === value} onClick={() => setChapterFilter(value)} className={`chapter-filter-chip ${chapterFilter === value ? "is-active" : ""}`}>{label}</button>)}
            {(search || chapterFilter !== "all") && <button type="button" onClick={() => { setSearch(""); setChapterFilter("all"); }} className="chapter-filter-reset">{t("Reset filters", "ফিল্টার মুছুন")}</button>}
          </div>

          {isLoading ? <div role="status" aria-live="polite" aria-label={t("Loading chapters", "অধ্যায় লোড হচ্ছে")} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map(n => <div key={n} className="aspect-[3/4] h-auto animate-pulse rounded-2xl border border-white/60 bg-white/50 shadow-sm backdrop-blur-xl sm:aspect-auto sm:h-40"/>)}</div>
           : error ? <div role="alert" className={card + " border-destructive/30 text-sm text-destructive"}>{error.message}</div>
          : !data?.chapters.length ? <div role="status" className={card + " py-14 text-center"}><BookOpen className="mx-auto h-10 w-10 text-indigo-400"/><p className="mt-4 font-bold text-primary">{t("No chapters added yet.", "এখনো কোনো অধ্যায় যোগ করা হয়নি।")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Chapters will appear here once they are added from the Admin Panel.", "Admin Panel থেকে অধ্যায় যোগ করলে এখানে দেখা যাবে।")}</p></div>
          : !filtered.length ? <div role="status" className={card + " py-10 text-center text-sm text-muted-foreground"}>{t("No chapters match these filters.", "এই ফিল্টারে কোনো অধ্যায় পাওয়া যায়নি।")}<button type="button" onClick={() => { setSearch(""); setChapterFilter("all"); }} className="mx-auto mt-3 block rounded-xl px-4 py-2 font-bold text-primary">{t("Show all chapters", "সব অধ্যায় দেখাও")}</button></div>
          : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-4">
              {filtered.map((ch, index) => <Link key={ch.id} to="/subjects/chapters/$chapterId" params={{ chapterId: ch.id }} search={{ s: ch.subject }} className={`chapter-library-card ${chapterTones[index % chapterTones.length]} group relative isolate flex min-h-[112px] w-full flex-col overflow-hidden rounded-[17px] border p-3 text-left shadow-lg backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:scale-[1.015] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 sm:min-h-[116px] sm:rounded-[18px] sm:p-3.5`}>
                <span className="chapter-card-header relative z-10 flex w-full items-center justify-between gap-2"><span className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-sm backdrop-blur-xl"><BookOpen className="h-3.5 w-3.5"/>{t("CHAPTER", "অধ্যায়")} {displayNumber(ch.chapter_no)}</span><span className="grid h-7 w-7 place-items-center rounded-full border border-white/30 bg-white/15 text-white shadow-sm backdrop-blur-xl transition group-hover:translate-x-0.5 group-hover:bg-white/25"><ChevronRight className="h-4 w-4"/></span></span>
                <h3 className="chapter-card-title relative z-10 m-0 min-w-0 break-words font-display text-lg font-black leading-snug tracking-[-.02em] text-white [overflow-wrap:anywhere] sm:text-xl">{lang === "bn" ? (ch.title_bn || ch.title) : ch.title}</h3>
                {lang === "bn" && ch.title_bn && <span className="chapter-card-subtitle relative z-10 mt-0.5 block text-[11px] font-medium leading-snug text-white/80">{ch.title}</span>}
                <span className="chapter-card-count relative z-10 mt-auto flex items-center gap-1.5 pt-2 text-[11px] font-semibold text-white/90"><Target className="h-3.5 w-3.5"/>{displayNumber(data.counts[ch.id] ?? 0)} {t("MCQ questions", "টি MCQ প্রশ্ন")}</span>
                {(() => { const stat = data.performance[ch.id]; const accuracy = stat && stat.attempted ? Math.round(stat.correct / stat.attempted * 100) : null; return <span className={`chapter-card-progress relative z-10 mt-2 ${accuracy === null ? "is-new" : "is-practiced"}`}><span className="chapter-card-progress-label">{stat?.attempted ? `${displayNumber(stat.attempted)} ${t("answered", "টি উত্তর")}` : t("Not practiced yet", "এখনো অনুশীলন হয়নি")}</span><span className="chapter-card-progress-value">{accuracy === null ? t("Start now", "শুরু করো") : `${displayNumber(accuracy)}% ${t("accuracy", "সঠিক")}`}</span>{accuracy !== null && <span className="chapter-card-meter" aria-label={`${accuracy}% accuracy`}><span style={{ width: accuracy + "%" }}/></span>}</span>; })()}
              </Link>)}
            </div>}
        </section>
      </main>

    </>
  );
}
