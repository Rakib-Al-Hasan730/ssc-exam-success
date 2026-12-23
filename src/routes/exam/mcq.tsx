import { MathText } from "@/components/math-text";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, ChevronLeft, ChevronRight, Send, CheckCircle2, XCircle, BookOpen, ShieldCheck, ArrowUp, Home, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { btn, btnLight, card, meta } from "@/components/site-shell";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildRoutineMcqPaper } from "@/lib/routine-mcq";
import { playUiSound } from "@/lib/sound-effects";
const routineDb = supabase as unknown as SupabaseClient;

type Question = { id: string; question: string; options: string[]; position?: number; points?: number };
type LivePayload = { attempt_id: string; exam_id: string; title: string; duration_minutes: number; negative_mark: number; started_at: string; server_time: string; deadline_at: string; saved_answers: Record<string, number>; questions: Question[] };
type Paper = { mode: "practice"; questions: Question[]; chapterTitle: string; durationSeconds?: number | undefined } | ({ mode: "live" } & LivePayload);
type Feedback = { correct: number; is_correct: boolean; explanation: string };

export const Route = createFileRoute("/exam/mcq")({
  validateSearch: (q: Record<string, unknown>) => ({
    s: typeof q["s"] === "string" ? q["s"] : "physics",
    chapter: typeof q["chapter"] === "string" ? q["chapter"] : undefined,
    set: typeof q["set"] === "string" ? q["set"] : undefined,
    exam: typeof q["exam"] === "string" ? q["exam"] : undefined,
    mode: q["mode"] === "timed" ? "timed" : "practice",
    routine: typeof q["routine"] === "string" ? q["routine"] : undefined,
    religionTrack: typeof q["religionTrack"] === "string" ? q["religionTrack"] : undefined,
  }),
  head: () => meta("MCQ Examination", "Chapter-wise practice and scheduled live MCQ exams."),
  component: () => <RequireAuth><Mcq /></RequireAuth>,
});

function Mcq() {
  const { t, lang } = useLang();
  const { s, chapter, set, exam, mode, routine, religionTrack } = Route.useSearch();
  const nav = useNavigate();
  const { data: paper, isLoading, error } = useQuery({
    queryKey: ["mcq-paper", s, chapter, set, exam, routine, religionTrack],
    queryFn: async (): Promise<Paper> => {
      if (exam) {
        const { data, error } = await supabase.rpc("start_live_exam", { _exam_id: exam });
        if (error) throw error;
        return { mode: "live", ...(data as unknown as LivePayload) };
      }
      if (routine) {
        const { data: event, error: eventError } = await routineDb.from("routine_events").select("subject, subject_bn, stage, duration_minutes, total_marks").eq("id", routine).single() ;
        if (eventError) throw eventError;
        if (!event || ![1,2,3].includes(event.stage)) throw new Error("এই Routine Event-এর MCQ পরীক্ষা এখনো চালু নয়।");
        let linkQuery = routineDb.from("routine_event_mcqs").select("question_id,position").eq("routine_event_id", routine);
        if (event.subject === "religion") {
          if (!religionTrack) throw new Error("ধর্মের পরীক্ষা দিতে নিজের ধর্মীয় Track নির্বাচন করো।");
          linkQuery = linkQuery.eq("religion_track", religionTrack);
        }
        const { data: links, error: linkError } = await linkQuery.order("position") ;
        if (linkError) throw linkError;
        const ids = (links ?? []).map(row => row.question_id);
        if (!ids.length) throw new Error("এই MCQ Booster Test-এর সঙ্গে Admin এখনো প্রশ্ন যুক্ত করেনি।");
        const { data: rows, error: rowsError } = await supabase.from("mcq_questions").select("id, question, options").eq("subject", event.subject).in("id", ids);
        if (rowsError) throw rowsError;
        const paper = buildRoutineMcqPaper(event, links ?? [], rows ?? []);
        return { mode: "practice", ...paper };
      }
      let query = supabase.from("mcq_questions").select("id, question, options, chapter_id, set_name").eq("subject", s);
      if (chapter) query = query.eq("chapter_id", chapter);
      if (set) query = query.eq("set_name", set);
      const { data: questions, error: questionError } = await query.order("created_at").limit(500);
      if (questionError) throw questionError;
      if (!questions?.length) throw new Error("এই Chapter-এ এখনো কোনো MCQ নেই।");
      let chapterTitle = "All Chapters";
      if (chapter) {
        const { data: ch } = await supabase.from("chapters").select("title, title_bn").eq("id", chapter).maybeSingle();
        chapterTitle = lang === "bn" ? (ch?.title_bn || ch?.title || "Chapter Practice") : (ch?.title || "Chapter Practice");
        if (set) chapterTitle += ` · ${set}`;
      }
      return { mode: "practice", questions, chapterTitle };
    },
    retry: false,
  });

  if (isLoading) return <div role="status" aria-live="polite" aria-label={t("Loading exam questions", "পরীক্ষার প্রশ্ন লোড হচ্ছে")} className="mx-auto max-w-3xl px-4 py-24 text-center"><div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"/><p className="text-sm text-muted-foreground">পরীক্ষার প্রশ্ন প্রস্তুত হচ্ছে…</p></div>;
  if (error || !paper) return <div role="alert" className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-primary">{error?.message || "পরীক্ষা লোড করা যায়নি।"}</p><Link to="/subjects" search={{s}} className={btn+" mt-5"}>ফিরে যাও</Link></div></div>;
  if (mode === "timed" && paper.mode === "practice") return <TimedChapterExam key={`${routine || chapter || s}-${set || "all"}`} subject={s} chapterId={chapter ?? null} paper={paper} onDone={id => nav({ to: "/result", search: { id, live: false, timed: true } })} />;
  return <McqPaper key={exam || `${chapter || s}-${set || "all"}`} subject={s} chapterId={chapter ?? null} paper={paper} onDone={(id, live) => nav({ to: "/result", search: { id, live, timed: false } })} />;
}


function TimedChapterExam({ subject, chapterId, paper, onDone }: { subject: string; chapterId: string | null; paper: Extract<Paper, { mode: "practice" }>; onDone: (id: string) => void }) {
  const { t, lang } = useLang();
  const questions = paper.questions;
  const duration = paper.durationSeconds ?? Math.max(10, questions.length) * 60;
  const [remaining, setRemaining] = useState(duration);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [savingBeforeExit, setSavingBeforeExit] = useState(false);
  const answerRef = useRef(answers);
  const sent = useRef(false);
  answerRef.current = answers;
  const submit = useCallback(async (automatic = false) => {
    if (sent.current) return;
    if (!automatic && !window.confirm("পরীক্ষা Submit করবে? Submit করার পর আর পরিবর্তন করা যাবে না।")) return;
    sent.current = true;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("submit_practice_mcq", {
        _subject: subject,
        _chapter_id: chapterId as string,
        _question_ids: questions.map(item => item.id),
        _answers: answerRef.current,
        _duration_seconds: duration - remaining,
      });
      if (error) throw error;
      onDone(data);
    } catch (err) {
      sent.current = false;
      setBusy(false);
      toast.error(err instanceof Error ? err.message : "Submit করা যায়নি।");
    }
  }, [subject, chapterId, questions, duration, remaining, onDone]);
  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (remaining === 60) playUiSound("warning");
    if (remaining === 0 && !sent.current) void submit(true);
  }, [remaining, submit]);
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const saveLiveBeforeLeaving = async () => {
    if (!live || paper.mode !== "live" || savingBeforeExit) return false;
    setSavingBeforeExit(true);
    try {
      await saveQueue.current;
      const { error } = await supabase.rpc("save_live_exam_answers", { _attempt_id: paper.attempt_id, _answers: answerRef.current });
      if (error) throw error;
      setSaveState("saved");
      try { window.localStorage.removeItem(`ssc-live-answers:${paper.attempt_id}`); } catch { /* optional recovery cache */ }
      return true;
    } catch (error) {
      setSaveState("offline");
      toast.error(error instanceof Error ? error.message : "উত্তর Save করা যায়নি।");
      return false;
    } finally {
      setSavingBeforeExit(false);
    }
  };
  const answered = Object.keys(answers).length;
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.10),_transparent_42%),var(--surface-muted)] px-4 pb-12">
      <header className="exam-sticky-header sticky top-0 z-30 -mx-4 border-b border-border/70 bg-background/95 px-4 py-4 shadow-sm backdrop-blur-xl">
        <div className="exam-header-row mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="exam-header-copy"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-blue-600">{paper.durationSeconds ? "MCQ BOOSTER TEST" : "CHAPTER LIVE EXAM"}</p><h1 className="break-words font-display text-lg font-extrabold text-primary">{paper.chapterTitle}</h1><p className="text-xs text-muted-foreground">{subjectName(subject, lang)} · {questions.length} questions · {answered} answered</p></div>
          <div className={`rounded-xl border px-4 py-2 text-right shadow-sm ${remaining < 60 ? "border-rose-300 bg-rose-50 text-rose-700" : "border-blue-200 bg-blue-50 text-blue-800"}`}><p className="text-[10px] font-bold uppercase tracking-wider">{t("Time remaining", "সময় বাকি")}</p><p role="timer" aria-label={`${t("Time remaining", "সময় বাকি")}: ${formatTime(remaining)}`} className="font-mono text-2xl font-extrabold">{formatTime(remaining)}</p></div>
          <button type="button" disabled={busy} onClick={() => void submit(false)} className={btn+" min-h-11 w-full justify-center sm:w-auto"}><Send className="h-4 w-4"/> {t("Submit Exam", "পরীক্ষা জমা দাও")}</button>
        </div>
        <div role="progressbar" aria-label={t("Answered questions", "উত্তর দেওয়া প্রশ্ন")} aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered} className="mx-auto mt-3 h-1.5 max-w-5xl overflow-hidden rounded-full bg-muted"><div className="h-full bg-blue-600 transition-all" style={{ width: `${(answered / questions.length) * 100}%` }}/></div>
      </header>
      <section className="mx-auto mt-6 max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-primary">{t("All Questions", "সব প্রশ্ন")}</h2><span className="text-xs text-muted-foreground">{answered}/{questions.length} {t("answered", "উত্তর দেওয়া হয়েছে")}</span></div>
        {questions.map((question, index) => <article key={question.id} className="mcq-question-card rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700">QUESTION {String(index + 1).padStart(2, "0")}</span><span className="text-xs text-muted-foreground">{answers[question.id] === undefined ? t("Not answered", "উত্তর দেওয়া হয়নি") : t("Answered", "উত্তর দেওয়া হয়েছে")}</span></div>
          <h3 className="break-words [overflow-wrap:anywhere] font-semibold leading-relaxed text-foreground"><MathText>{question.question}</MathText></h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => {
            const selected = answers[question.id] === optionIndex;
            return <button key={optionIndex} type="button" disabled={busy} onClick={() => {
              const next = { ...answerRef.current, [question.id]: optionIndex };
              answerRef.current = next;
              setAnswers(next);
              playUiSound("tap");
            }} aria-pressed={selected} className={`mcq-option flex min-h-11 items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${selected ? "live-selected border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-200" : "border-border bg-background hover:border-blue-300"}`}><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-bold ${selected ? "border-white/70 bg-white text-blue-700" : "border-border bg-background text-muted-foreground"}`}>{"ABCD"[optionIndex]}</span><span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]"><MathText>{option}</MathText></span></button>;
          })}</div>
        </article>)}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{t("Review your answers, then submit the exam.", "উত্তরগুলো দেখে নিয়ে পরীক্ষা Submit করো।")}</p><button type="button" disabled={busy} onClick={() => void submit(false)} className={btn+" min-h-11 w-full justify-center sm:w-auto"}><Send className="h-4 w-4"/> {t("Submit Exam", "পরীক্ষা জমা দাও")}</button></div>
        {busy && <p className="text-center text-sm text-muted-foreground">{t("Preparing your result…", "ফলাফল তৈরি হচ্ছে…")}</p>}
      </section>
    </main>
  );
}

function McqPaper({ subject, chapterId, paper, onDone }: { subject: string; chapterId: string | null; paper: Paper; onDone: (id: string, live: boolean) => void }) {
  const { t, lang } = useLang();
  const live = paper.mode === "live";
  const questions = paper.questions;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(() => live && paper.mode === "live" ? paper.saved_answers ?? {} : {});
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const [serverOffset, setServerOffset] = useState(0);
  const [answersHydrated, setAnswersHydrated] = useState(!live);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const feedbackRequestRef = useRef<Record<string, number>>({});
  const [elapsed, setElapsed] = useState(0);
  const [left, setLeft] = useState(live ? paper.duration_minutes * 60 : 0);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);
  const answerRef = useRef(answers);
  answerRef.current = answers;
  const q = questions[current] ?? questions[0];

  useEffect(() => {
    if (!live || paper.mode !== "live") return;
    const serverTime = Date.parse(paper.server_time);
    setServerOffset(Number.isFinite(serverTime) ? serverTime - Date.now() : 0);
    try {
      const local = window.localStorage.getItem(`ssc-live-answers:${paper.attempt_id}`);
      if (local) {
        const parsed = JSON.parse(local) as Record<string, number>;
        const restored = { ...(paper.saved_answers ?? {}), ...parsed };
        answerRef.current = restored;
        setAnswers(restored);
      }
    } catch {
      // Server-saved answers remain the recovery source if local storage is unavailable.
    }
    setAnswersHydrated(true);
  }, [live, paper]);

  useEffect(() => {
    if (!live || paper.mode !== "live" || !answersHydrated) return;
    const key = `ssc-live-answers:${paper.attempt_id}`;
    try {
      if (Object.keys(answers).length) window.localStorage.setItem(key, JSON.stringify(answers));
    } catch {
      // The server autosave below still works when browser storage is blocked.
    }
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      saveQueue.current = saveQueue.current.then(async () => {
        const { error } = await supabase.rpc("save_live_exam_answers", {
          _attempt_id: paper.attempt_id,
          _answers: answerRef.current,
        });
        if (error) {
          setSaveState("offline");
          return;
        }
        setSaveState("saved");
        try { window.localStorage.removeItem(key); } catch { /* optional recovery cache */ }
      }).catch(() => setSaveState("offline"));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [answers, answersHydrated, live, paper]);
  const answered = Object.keys(answers).length;
  const percent = Math.round((answered / questions.length) * 100);

  const submit = useCallback(async (automatic = false) => {
    if (sent.current) return;
    if (!automatic && !window.confirm(live ? "পরীক্ষা Submit করবে? Submit করার পর আর পরিবর্তন করা যাবে না।" : "Practice শেষ করে Result দেখতে চাও?")) return;
    sent.current = true;
    setBusy(true);
    try {
      if (live && paper.mode === "live") {
        const { data, error } = await supabase.rpc("submit_live_exam", { _attempt_id: paper.attempt_id, _answers: answerRef.current });
        if (error) throw error;
        onDone(data, true);
      } else {
        const { data, error } = await supabase.rpc("submit_practice_mcq", {
          _subject: subject,
          _chapter_id: chapterId as string,
          _question_ids: questions.map(item => item.id),
          _answers: answerRef.current,
          _duration_seconds: elapsed,
        });
        if (error) throw error;
        onDone(data, false);
      }
    } catch (err) {
      sent.current = false;
      setBusy(false);
      toast.error(err instanceof Error ? err.message : "Submit করা যায়নি।");
    }
  }, [live, paper, questions, subject, chapterId, elapsed, onDone]);

  useEffect(() => {
    if (!live || paper.mode !== "live" || !answersHydrated) return;
    const retryWhenOnline = () => {
      if (left === 0) {
        if (!sent.current) void submit(true);
        return;
      }
      saveQueue.current = saveQueue.current.then(async () => {
        const { error } = await supabase.rpc("save_live_exam_answers", {
          _attempt_id: paper.attempt_id,
          _answers: answerRef.current,
        });
        if (error) {
          setSaveState("offline");
          return;
        }
        setSaveState("saved");
        try { window.localStorage.removeItem(`ssc-live-answers:${paper.attempt_id}`); } catch { /* optional recovery cache */ }
      }).catch(() => setSaveState("offline"));
    };
    window.addEventListener("online", retryWhenOnline);
    return () => window.removeEventListener("online", retryWhenOnline);
  }, [live, paper, answersHydrated, left, submit]);

  useEffect(() => {
    if (!live || paper.mode !== "live") {
      const timer = window.setInterval(() => setElapsed(value => value + 1), 1000);
      return () => window.clearInterval(timer);
    }
    const parsedDeadline = Date.parse(paper.deadline_at);
    const deadline = Number.isFinite(parsedDeadline)
      ? parsedDeadline
      : Date.parse(paper.started_at) + paper.duration_minutes * 60_000;
    const update = () => setLeft(Math.max(0, Math.ceil((deadline - (Date.now() + serverOffset)) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [live, paper, serverOffset]);

  useEffect(() => {
    if (live && left === 60) playUiSound("warning");
    if (live && left === 0 && !sent.current) void submit(true);
  }, [live, left, submit]);

  const choose = async (option: number) => {
    if (busy || !q) return;
    const next = { ...answerRef.current, [q.id]: option };
    answerRef.current = next;
    setAnswers(next);
              playUiSound("tap");
    if (!live) {
      const requestId = (feedbackRequestRef.current[q.id] ?? 0) + 1;
      feedbackRequestRef.current[q.id] = requestId;
      setFeedback(previous => { const nextFeedback = { ...previous }; delete nextFeedback[q.id]; return nextFeedback; });
      const { data, error } = await supabase.rpc("check_practice_answer", { _question_id: q.id, _picked: option });
      if (!error && data && feedbackRequestRef.current[q.id] === requestId && answerRef.current[q.id] === option) {
        playUiSound((data as unknown as Feedback).is_correct ? "success" : "warning");
        setFeedback(previous => ({ ...previous, [q.id]: data as unknown as Feedback }));
      }
    }
  };
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  if (!q) return <div role="status" className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}>No questions are available for this exam.</div></div>;
  const activeFeedback = feedback[q.id];

  if (live && paper.mode === "live") {
    return (
      <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_42%),var(--surface-muted)] pb-12">
        <header className="exam-sticky-header sticky top-0 z-30 border-b border-border/70 bg-background/95 px-4 py-4 shadow-sm backdrop-blur-xl">
          <div className="exam-header-row mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
            <div className="exam-header-copy"><p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">LIVE EXAM</p><h1 className="break-words font-display text-lg font-extrabold text-primary">{paper.title}</h1><p className="text-xs text-muted-foreground">{questions.length}টি প্রশ্ন · {answered}টি উত্তর দেওয়া হয়েছে</p></div>
            <div className="rounded-xl border bg-card px-4 py-2 text-right"><p className="text-[10px] font-bold uppercase text-muted-foreground">Time remaining</p><p role="timer" aria-label={`Time remaining: ${formatTime(left)}`} className={"font-mono text-2xl font-extrabold " + (left < 60 ? "text-destructive" : "text-primary")}>{formatTime(left)}</p><p className="text-[10px] font-semibold">{saveState === "saved" ? "Answers saved" : saveState === "offline" ? "Save pending — check connection" : "Saving answers…"}</p></div>
            <button type="button" disabled={busy || !answersHydrated} onClick={() => void submit(false)} className={btn}><Send className="h-4 w-4"/>Submit Exam</button>
          </div>
          <div role="progressbar" aria-label="Answered questions" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered} className="mx-auto mt-3 h-1.5 max-w-4xl overflow-hidden rounded-full bg-muted"><div className="h-full bg-blue-600 transition-all" style={{width: percent + "%"}}/></div>
        </header>
        <section className="mx-auto max-w-4xl space-y-4 px-4 py-6">
          {questions.map((question,index)=><article key={question.id} className="mcq-question-card rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3"><span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700">QUESTION {String(index+1).padStart(2,"0")}</span><span className="text-xs text-muted-foreground">{answers[question.id] === undefined ? "Not answered" : "Answered"}</span></div>
            <h2 className="break-words font-semibold leading-relaxed text-foreground [overflow-wrap:anywhere]"><MathText>{question.question}</MathText></h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">{question.options.map((option,optionIndex)=><button key={optionIndex} type="button" disabled={busy || !answersHydrated} onClick={()=>{const next={...answerRef.current,[question.id]:optionIndex};answerRef.current=next;setAnswers(next);
              playUiSound("tap");}} aria-pressed={answers[question.id]===optionIndex} className={"mcq-option flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition " + (answers[question.id]===optionIndex ? "live-selected border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-200" : "border-border bg-background text-foreground hover:border-blue-300 hover:bg-blue-50")}><span className={"grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-bold " + (answers[question.id]===optionIndex ? "border-white/70 bg-white text-blue-700" : "border-border bg-background text-muted-foreground")}>{"ABCD"[optionIndex]}</span><span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]"><MathText>{option}</MathText></span></button>)}</div>
          </article>)}
          <div className="rounded-2xl border bg-card p-5"><div className="mb-3 flex items-center justify-between text-sm"><span className="font-semibold">Answered: {answered}/{questions.length}</span><span className="text-muted-foreground">{questions.length-answered} বাকি</span></div><button disabled={busy || !answersHydrated} onClick={()=>void submit(false)} className={btn+" w-full justify-center"}><Send className="h-4 w-4"/>Submit Exam</button>{busy&&<p className="mt-3 text-center text-xs text-muted-foreground">ফলাফল তৈরি হচ্ছে…</p>}</div>
        <div className="fixed inset-x-0 bottom-0 z-[90] border-t border-slate-200/80 bg-white/95 px-3 pt-2 shadow-[0_-8px_28px_-18px_rgba(15,23,42,.35)] backdrop-blur-xl [padding-bottom:calc(env(safe-area-inset-bottom)+.5rem)]"><div className="mx-auto flex max-w-4xl items-center gap-2"><button type="button" disabled={savingBeforeExit||busy} onClick={()=>{if(window.confirm("পরীক্ষা Submit হবে না। সংরক্ষিত উত্তর রেখে Live Exam তালিকায় ফিরে যাবে?"))void (async()=>{const saved=await saveLiveBeforeLeaving();if(saved)window.location.assign("/live-exams");})();}} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-700 disabled:opacity-50"><LogOut className="h-4 w-4"/>বের হও</button><button type="button" disabled={savingBeforeExit||busy} onClick={()=>{if(window.confirm("উত্তর Save করে Home-এ ফিরে যাবে? পরীক্ষা Submit হবে না।"))void (async()=>{const saved=await saveLiveBeforeLeaving();if(saved)window.location.assign("/");})();}} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 text-[11px] font-extrabold text-indigo-700 disabled:opacity-50"><Home className="h-4 w-4"/>Home</button><button type="button" onClick={()=>window.scrollTo({top:0,behavior:"smooth"})} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-bold text-slate-700"><ArrowUp className="h-4 w-4"/>উপরে</button><button type="button" disabled={savingBeforeExit||busy} onClick={()=>void saveLiveBeforeLeaving().then(saved=>{if(saved){toast.success("উত্তর Save হয়েছে। পরীক্ষা Reload হচ্ছে…");window.location.reload();}})} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2 text-xs font-extrabold text-blue-700 disabled:opacity-50"><RefreshCw className={"h-4 w-4 "+(savingBeforeExit?"animate-spin":"")}/>{savingBeforeExit?"Refresh…":"Refresh"}</button></div></div><div className="h-16" aria-hidden="true"/>
        </section>
      </main>
    );
  }

  return (
    <div className="exam-page min-h-[85vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_42%),var(--surface-muted)] pb-12">
      <div className="exam-toolbar sticky top-[72px] z-20 border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-xl">
        <div className="page-container mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className={`grid h-12 w-12 place-items-center rounded-2xl shadow-lg ${live ? "bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-900/20" : "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-900/20"}`}>{live ? <ShieldCheck className="h-5 w-5"/> : <BookOpen className="h-5 w-5"/>}</div>
            <div><div className="font-display text-base font-extrabold tracking-tight text-foreground sm:text-lg">{paper.mode === "practice" ? paper.chapterTitle : ""}</div><div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"><span>{subjectName(subject,lang)}</span><span className="h-1 w-1 rounded-full bg-muted-foreground/50"/><span className={live ? "text-blue-600" : "text-emerald-600"}>{live ? "LIVE EXAM" : "PRACTICE MODE"}</span></div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border/70 bg-card px-3 py-2 text-right shadow-sm"><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{live ? "Time remaining" : "Time spent"}</div><div role={live ? "timer" : undefined} aria-label={live ? `Time remaining: ${formatTime(left)}` : `Time spent: ${formatTime(elapsed)}`} className={`flex items-center gap-1 font-mono text-lg font-bold ${live && left < 60 ? "text-destructive" : live && left < 300 ? "text-amber-600" : "text-primary"}`}><Clock className="h-4 w-4"/>{formatTime(live ? left : elapsed)}</div>{live && <div className={`mt-1 text-[10px] font-semibold ${saveState === "saved" ? "text-emerald-600" : saveState === "offline" ? "text-destructive" : "text-amber-600"}`}>{saveState === "saved" ? t("Answers saved", "উত্তর সংরক্ষিত") : saveState === "offline" ? t("Save pending — check connection", "সংযোগ এলে উত্তর সংরক্ষিত হবে") : t("Saving answers…", "উত্তর সংরক্ষণ হচ্ছে…")}</div>}</div>
            <button type="button" disabled={busy} onClick={() => void submit(false)} className={btn+" hidden sm:inline-flex"}><Send className="h-4 w-4"/>{live ? "Submit Exam" : "Finish Practice"}</button>
          </div>
        </div>
        <div role="progressbar" aria-label="Answered questions" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered} className="h-1.5 bg-muted"><div className={`h-full transition-all ${live ? "bg-blue-600" : "bg-emerald-600"}`} style={{width: `${percent}%`}}/></div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold text-primary">Question {current+1} <span className="font-normal text-muted-foreground">of {questions.length}</span></span><span className="text-muted-foreground">{answered} answered</span></div>
          <div className="exam-question mcq-question-card rounded-2xl border border-border/70 bg-card p-3.5 shadow-[0_10px_28px_-20px_rgba(8,27,63,0.28)] sm:p-5">
            

            <h2 className="break-words text-[15px] font-semibold leading-snug text-foreground [overflow-wrap:anywhere] sm:text-base"><MathText>{q.question}</MathText></h2>
            <div className="mt-3 grid gap-2">
              {q.options.map((option,index) => {
                const selected = answers[q.id] === index;
                const isCorrect = activeFeedback?.correct === index;
                const isWrongPick = !!activeFeedback && selected && !activeFeedback.is_correct;
                return <button key={index} type="button" disabled={busy} onClick={() => void choose(index)} aria-pressed={selected} className={`exam-option mcq-option group flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all ${selected ? (!live && activeFeedback ? (activeFeedback.is_correct ? "practice-correct" : "practice-wrong") : "live-selected") : (!live && activeFeedback && isCorrect ? "practice-answer-correct" : "")} ${selected ? (!live && activeFeedback ? (activeFeedback.is_correct ? "border-emerald-700 bg-emerald-600 text-white shadow-md ring-2 ring-emerald-300" : "border-rose-700 bg-rose-600 text-white shadow-md ring-2 ring-rose-300") : "border-blue-600 bg-blue-600 text-white shadow-md ring-2 ring-blue-200") : (!live && activeFeedback && isCorrect ? "border-emerald-600 bg-emerald-600 text-white shadow-md" : "border-border/70 bg-background/70 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.025] hover:shadow-md")}`}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md border text-xs font-bold ${selected ? (!live && activeFeedback ? (activeFeedback.is_correct ? "border-white/80 bg-white text-emerald-700" : "border-white/80 bg-white text-rose-700") : "border-white/70 bg-white text-blue-700") : (!live && activeFeedback && isCorrect ? "border-white/80 bg-white text-emerald-700" : "bg-background text-muted-foreground group-hover:border-primary")}`}>{"ABCD"[index]}</span>
                  <span className="min-w-0 flex-1 break-words text-[13px] font-medium leading-snug [overflow-wrap:anywhere]"><MathText>{option}</MathText></span>
                  {selected && !live && activeFeedback && (activeFeedback.is_correct ? <CheckCircle2 className="h-5 w-5 shrink-0 text-white"/> : <XCircle className="h-5 w-5 shrink-0 text-white"/>)}
                  {isWrongPick && <span className="sr-only">Incorrect</span>}
                </button>;
              })}
            </div>
            {!live && activeFeedback && <div className={`mt-3 rounded-lg border p-3 text-[13px] ${activeFeedback.is_correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}><div className="font-bold">{activeFeedback.is_correct ? "সঠিক উত্তর! দারুণ!" : `সঠিক উত্তর: ${"ABCD"[activeFeedback.correct]}`}</div>{activeFeedback.explanation && <p className="mt-1 leading-relaxed"><MathText>{activeFeedback.explanation}</MathText></p>}</div>}
          </div>
          <div className="exam-action-bar mt-3 flex items-center justify-between gap-2">
            <button type="button" disabled={current===0} onClick={()=>{setCurrent(value=>value-1); window.scrollTo({top:0,behavior:"auto"});}} className={btnLight+" disabled:opacity-40"}><ChevronLeft className="h-4 w-4"/>Previous</button>
            {current < questions.length-1 ? <button type="button" onClick={()=>{setCurrent(value=>value+1); window.scrollTo({top:0,behavior:"auto"});}} className={btn}>Next Question<ChevronRight className="h-4 w-4"/></button> : <button type="button" disabled={busy} onClick={()=>void submit(false)} className={btn}><Send className="h-4 w-4"/>Finish & Submit</button>}
          </div>
        </section>

      </div>
    </div>
  );
}
