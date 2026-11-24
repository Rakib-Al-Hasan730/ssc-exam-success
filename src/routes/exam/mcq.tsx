import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Flag, ChevronLeft, ChevronRight, Send, CheckCircle2, Circle, BookOpen, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { btn, btnLight, card, meta } from "@/components/site-shell";

type Question = { id: string; question: string; options: string[]; position?: number; points?: number };
type LivePayload = { attempt_id: string; exam_id: string; title: string; duration_minutes: number; negative_mark: number; started_at: string; server_time: string; deadline_at: string; saved_answers: Record<string, number>; questions: Question[] };
type Paper = { mode: "practice"; questions: Question[]; chapterTitle: string } | ({ mode: "live" } & LivePayload);
type Feedback = { correct: number; is_correct: boolean; explanation: string };

export const Route = createFileRoute("/exam/mcq")({
  validateSearch: (q: Record<string, unknown>) => ({
    s: typeof q["s"] === "string" ? q["s"] : "physics",
    chapter: typeof q["chapter"] === "string" ? q["chapter"] : undefined,
    exam: typeof q["exam"] === "string" ? q["exam"] : undefined,
    mode: q["mode"] === "timed" ? "timed" : "practice",
    duration: [15, 30, 45, 60].includes(Number(q["duration"])) ? Number(q["duration"]) : 30,
  }),
  head: () => meta("MCQ Examination", "Chapter-wise practice and scheduled live MCQ exams."),
  component: () => <RequireAuth><Mcq /></RequireAuth>,
});

function Mcq() {
  const { t, lang } = useLang();
  const { s, chapter, exam, mode, duration } = Route.useSearch();
  const nav = useNavigate();
  const { data: paper, isLoading, error } = useQuery({
    queryKey: ["mcq-paper", s, chapter, exam],
    queryFn: async (): Promise<Paper> => {
      if (exam) {
        const { data, error } = await supabase.rpc("start_live_exam", { _exam_id: exam });
        if (error) throw error;
        return { mode: "live", ...(data as unknown as LivePayload) };
      }
      let query = supabase.from("mcq_questions").select("id, question, options, chapter_id").eq("subject", s);
      if (chapter) query = query.eq("chapter_id", chapter);
      const { data: questions, error: questionError } = await query.order("created_at").limit(500);
      if (questionError) throw questionError;
      if (!questions?.length) throw new Error("এই Chapter-এ এখনো কোনো MCQ নেই।");
      let chapterTitle = "All Chapters";
      if (chapter) {
        const { data: ch } = await supabase.from("chapters").select("title, title_bn").eq("id", chapter).maybeSingle();
        chapterTitle = lang === "bn" ? (ch?.title_bn || ch?.title || "Chapter Practice") : (ch?.title || "Chapter Practice");
      }
      return { mode: "practice", questions, chapterTitle };
    },
    retry: false,
  });

  if (isLoading) return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"/><p className="text-sm text-muted-foreground">পরীক্ষার প্রশ্ন প্রস্তুত হচ্ছে…</p></div>;
  if (error || !paper) return <div className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-primary">{error?.message || "পরীক্ষা লোড করা যায়নি।"}</p><Link to="/subjects" search={{s}} className={btn+" mt-5"}>ফিরে যাও</Link></div></div>;
  if (mode === "timed" && paper.mode === "practice") return <TimedChapterExam key={chapter || s} subject={s} chapterId={chapter ?? null} durationMinutes={duration} paper={paper} onDone={id => nav({ to: "/result", search: { id, live: false, timed: true } })} />;
  return <McqPaper key={exam || chapter || s} subject={s} chapterId={chapter ?? null} paper={paper} onDone={(id, live) => nav({ to: "/result", search: { id, live, timed: false } })} />;
}


function TimedChapterExam({ subject, chapterId, durationMinutes, paper, onDone }: { subject: string; chapterId: string | null; durationMinutes: number; paper: Extract<Paper, { mode: "practice" }>; onDone: (id: string) => void }) {
  const { t, lang } = useLang();
  const [session, setSession] = useState<{ attempt_id: string; deadline_at: string; server_time: string; questions: Question[]; saved_answers?: Record<string, number> } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remaining, setRemaining] = useState(0);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(true);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const answerRef = useRef(answers);
  const sent = useRef(false);
  const serverOffset = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  answerRef.current = answers;

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        if (!chapterId) throw new Error("A chapter must be selected for a timed exam.");
        const { data, error } = await supabase.rpc("start_timed_chapter_exam", {
          _subject: subject, _chapter_id: chapterId, _duration_seconds: durationMinutes * 60,
        });
        if (error) throw error;
        if (!active) return;
        const payload = data as unknown as { attempt_id: string; deadline_at: string; server_time: string; questions: Question[]; saved_answers?: Record<string, number> };
        if (!payload?.attempt_id || !payload.deadline_at || !payload.questions?.length) throw new Error("Timed exam could not be started.");
        serverOffset.current = Date.parse(payload.server_time) - Date.now();
        const restored = payload.saved_answers ?? {};
        answerRef.current = restored;
        setAnswers(restored);
        setSession(payload);
        setRemaining(Math.max(0, Math.ceil((Date.parse(payload.deadline_at) - (Date.now() + serverOffset.current)) / 1000)));
      } catch (error) {
        if (active) toast.error(error instanceof Error ? error.message : "পরীক্ষা শুরু করা যায়নি।");
      } finally {
        if (active) setStarting(false);
      }
    })();
    return () => { active = false; if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [subject, chapterId, durationMinutes]);

  useEffect(() => {
    if (!session) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((Date.parse(session.deadline_at) - (Date.now() + serverOffset.current)) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (!session || !Object.keys(answers).length || sent.current) return;
    setSaveState("saving");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void supabase.rpc("save_timed_chapter_answers", {
        _attempt_id: session.attempt_id, _answers: answerRef.current,
      }).then(({ error }) => setSaveState(error ? "offline" : "saved"));
    }, 500);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
  }, [answers, session]);

  const submit = useCallback(async (automatic = false) => {
    if (!session || sent.current) return;
    if (!automatic && !window.confirm("পরীক্ষা Submit করবে? Submit করার পর আর পরিবর্তন করা যাবে না।")) return;
    sent.current = true;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("submit_timed_chapter_exam", {
        _attempt_id: session.attempt_id, _answers: answerRef.current,
      });
      if (error) throw error;
      onDone(data);
    } catch (error) {
      sent.current = false;
      setBusy(false);
      toast.error(error instanceof Error ? error.message : "Submit করা যায়নি।");
    }
  }, [session, onDone]);

  useEffect(() => {
    if (session && remaining === 0 && !starting && !sent.current) void submit(true);
  }, [remaining, session, starting, submit]);

  if (starting) return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary"/><p className="text-sm text-muted-foreground">নিরাপদ পরীক্ষা প্রস্তুত হচ্ছে…</p></div>;
  if (!session) return <div className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-primary">Timed exam শুরু করা যায়নি। আবার Subjects থেকে Chapter নির্বাচন করো।</p><Link to="/subjects/chapters" search={{ s: subject }} className={btn+" mt-5"}>ফিরে যাও</Link></div></div>;

  const questions = session.questions;
  const answered = Object.keys(answers).length;
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.10),_transparent_42%),var(--surface-muted)] px-4 pb-12">
      <header className="sticky top-0 z-30 -mx-4 border-b border-border/70 bg-background/95 px-4 py-4 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-blue-600">TIMED CHAPTER EXAM</p><h1 className="font-display text-lg font-extrabold text-primary">{paper.chapterTitle}</h1><p className="text-xs text-muted-foreground">{subjectName(subject, lang)} · {questions.length} questions · {answered} answered</p><p className={`text-[10px] font-semibold ${saveState === "saved" ? "text-emerald-600" : saveState === "offline" ? "text-destructive" : "text-amber-600"}`}>{saveState === "saved" ? "Answers saved" : saveState === "offline" ? "Save pending — check connection" : "Saving answers…"}</p></div>
          <div className={`rounded-xl border px-4 py-2 text-right shadow-sm ${remaining < 60 ? "border-rose-300 bg-rose-50 text-rose-700" : "border-blue-200 bg-blue-50 text-blue-800"}`}><p className="text-[10px] font-bold uppercase tracking-wider">{t("Time remaining", "সময় বাকি")}</p><p className="font-mono text-2xl font-extrabold">{formatTime(remaining)}</p></div>
          <button type="button" disabled={busy} onClick={() => void submit(false)} className={btn}><Send className="h-4 w-4"/> {t("Submit Exam", "পরীক্ষা জমা দাও")}</button>
        </div>
        <div className="mx-auto mt-3 h-1.5 max-w-5xl overflow-hidden rounded-full bg-muted"><div className="h-full bg-blue-600 transition-all" style={{ width: `${(answered / questions.length) * 100}%` }}/></div>
      </header>
      <section className="mx-auto mt-6 max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-primary">{t("All Questions", "সব প্রশ্ন")}</h2><span className="text-xs text-muted-foreground">{answered}/{questions.length} {t("answered", "উত্তর দেওয়া হয়েছে")}</span></div>
        {questions.map((question, index) => <article key={question.id} className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3"><span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700">QUESTION {String(index + 1).padStart(2, "0")}</span><span className="text-xs text-muted-foreground">{answers[question.id] === undefined ? t("Not answered", "উত্তর দেওয়া হয়নি") : t("Answered", "উত্তর দেওয়া হয়েছে")}</span></div>
          <h3 className="font-semibold leading-relaxed text-foreground">{question.question}</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => <button key={optionIndex} type="button" disabled={busy} onClick={() => setAnswers(previous => { const next = { ...previous, [question.id]: optionIndex }; answerRef.current = next; return next; })} className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition ${answers[question.id] === optionIndex ? "border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-100" : "border-border bg-background hover:border-blue-300"}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-xs font-bold">{"ABCD"[optionIndex]}</span><span>{option}</span></button>)}</div>
        </article>)}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5"><p className="text-sm text-muted-foreground">{t("Review your answers, then submit the exam.", "উত্তরগুলো দেখে নিয়ে পরীক্ষা Submit করো।")}</p><button type="button" disabled={busy} onClick={() => void submit(false)} className={btn}><Send className="h-4 w-4"/> {t("Submit Exam", "পরীক্ষা জমা দাও")}</button></div>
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
  const [marked, setMarked] = useState<string[]>([]);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "offline">("saved");
  const [serverOffset, setServerOffset] = useState(0);
  const [answersHydrated, setAnswersHydrated] = useState(!live);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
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
  }, [live, paper, questions, subject, elapsed, onDone]);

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
    if (live && left === 0 && !sent.current) void submit(true);
  }, [live, left, submit]);

  const choose = async (option: number) => {
    if (busy || !q) return;
    const next = { ...answerRef.current, [q.id]: option };
    answerRef.current = next;
    setAnswers(next);
    if (!live) {
      const { data, error } = await supabase.rpc("check_practice_answer", { _question_id: q.id, _picked: option });
      if (!error && data) setFeedback(previous => ({ ...previous, [q.id]: data as unknown as Feedback }));
    }
  };
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  if (!q) return <div className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}>No questions are available for this exam.</div></div>;
  const toggleMark = () => setMarked(previous => previous.includes(q.id) ? previous.filter(id => id !== q.id) : [...previous, q.id]);
  const activeFeedback = feedback[q.id];

  return (
    <div className="exam-page min-h-[85vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_42%),var(--surface-muted)] pb-12">
      <div className="exam-toolbar sticky top-[72px] z-20 border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-xl">
        <div className="page-container mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className={`grid h-12 w-12 place-items-center rounded-2xl shadow-lg ${live ? "bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-900/20" : "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-900/20"}`}>{live ? <ShieldCheck className="h-5 w-5"/> : <BookOpen className="h-5 w-5"/>}</div>
            <div><div className="font-display text-base font-extrabold tracking-tight text-foreground sm:text-lg">{live && paper.mode === "live" ? paper.title : (paper.mode === "practice" ? paper.chapterTitle : "")}</div><div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"><span>{subjectName(subject,lang)}</span><span className="h-1 w-1 rounded-full bg-muted-foreground/50"/><span className={live ? "text-blue-600" : "text-emerald-600"}>{live ? "LIVE EXAM" : "PRACTICE MODE"}</span></div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border/70 bg-card px-3 py-2 text-right shadow-sm"><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{live ? "Time remaining" : "Time spent"}</div><div className={`flex items-center gap-1 font-mono text-lg font-bold ${live && left < 60 ? "text-destructive" : live && left < 300 ? "text-amber-600" : "text-primary"}`}><Clock className="h-4 w-4"/>{formatTime(live ? left : elapsed)}</div>{live && <div className={`mt-1 text-[10px] font-semibold ${saveState === "saved" ? "text-emerald-600" : saveState === "offline" ? "text-destructive" : "text-amber-600"}`}>{saveState === "saved" ? t("Answers saved", "উত্তর সংরক্ষিত") : saveState === "offline" ? t("Save pending — check connection", "সংযোগ এলে উত্তর সংরক্ষিত হবে") : t("Saving answers…", "উত্তর সংরক্ষণ হচ্ছে…")}</div>}</div>
            <button disabled={busy} onClick={() => void submit(false)} className={btn+" hidden sm:inline-flex"}><Send className="h-4 w-4"/>{live ? "Submit Exam" : "Finish Practice"}</button>
          </div>
        </div>
        <div className="h-1.5 bg-muted"><div className={`h-full transition-all ${live ? "bg-blue-600" : "bg-emerald-600"}`} style={{width: `${percent}%`}}/></div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-7 sm:px-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold text-primary">Question {current+1} <span className="font-normal text-muted-foreground">of {questions.length}</span></span><span className="text-muted-foreground">{answered} answered · {marked.length} marked</span></div>
          <div className="exam-question rounded-[1.75rem] border border-border/70 bg-card p-5 shadow-[0_16px_50px_-28px_rgba(8,27,63,0.28)] sm:p-8">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-full bg-primary/8 px-3 py-1.5 text-[10px] font-extrabold tracking-[0.16em] text-primary">QUESTION {String(current+1).padStart(2,"0")}</span><button onClick={toggleMark} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${marked.includes(q.id) ? "border-amber-400 bg-amber-50 text-amber-700" : "text-muted-foreground"}`}><Flag className="h-3.5 w-3.5"/>{marked.includes(q.id) ? "Marked" : "Mark for review"}</button></div>
            <h2 className="text-lg font-semibold leading-relaxed text-foreground sm:text-xl">{q.question}</h2>
            <div className="mt-7 grid gap-3">
              {q.options.map((option,index) => {
                const selected = answers[q.id] === index;
                const isCorrect = activeFeedback?.correct === index;
                const isWrongPick = !!activeFeedback && selected && !activeFeedback.is_correct;
                return <button key={index} disabled={busy} onClick={() => void choose(index)} className={`exam-option group flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${selected ? (!live && activeFeedback ? (activeFeedback.is_correct ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200" : "border-rose-400 bg-rose-50 ring-2 ring-rose-100") : "border-primary bg-primary/[0.06] shadow-[0_6px_20px_-12px_rgba(29,78,216,0.45)] ring-2 ring-primary/15") : (!live && activeFeedback && isCorrect ? "border-emerald-400 bg-emerald-50" : "border-border/70 bg-background/70 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.025] hover:shadow-md")}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-sm font-bold ${selected ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground group-hover:border-primary"}`}>{"ABCD"[index]}</span>
                  <span className="flex-1 text-sm font-medium leading-relaxed">{option}</span>
                  {selected && !live && activeFeedback && (activeFeedback.is_correct ? <CheckCircle2 className="h-5 w-5 text-emerald-600"/> : <Circle className="h-5 w-5 text-rose-500"/>)}
                  {isWrongPick && <span className="sr-only">Incorrect</span>}
                </button>;
              })}
            </div>
            {!live && activeFeedback && <div className={`mt-5 rounded-xl border p-4 text-sm ${activeFeedback.is_correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}><div className="font-bold">{activeFeedback.is_correct ? "সঠিক উত্তর! দারুণ!" : `সঠিক উত্তর: ${"ABCD"[activeFeedback.correct]}`}</div>{activeFeedback.explanation && <p className="mt-1 leading-relaxed">{activeFeedback.explanation}</p>}</div>}
          </div>
          <div className="exam-action-bar mt-5 flex items-center justify-between gap-3">
            <button disabled={current===0} onClick={()=>setCurrent(value=>value-1)} className={btnLight+" disabled:opacity-40"}><ChevronLeft className="h-4 w-4"/>Previous</button>
            {current < questions.length-1 ? <button onClick={()=>setCurrent(value=>value+1)} className={btn}>Next Question<ChevronRight className="h-4 w-4"/></button> : <button disabled={busy} onClick={()=>void submit(false)} className={btn}><Send className="h-4 w-4"/>Finish & Submit</button>}
          </div>
        </section>

        <aside className="space-y-4">
          <div className={card}>
            <div className="flex items-center justify-between"><h3 className="font-bold text-primary">Question Palette</h3><span className="text-xs text-muted-foreground">{answered}/{questions.length}</span></div>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((item,index)=><button key={item.id} onClick={()=>setCurrent(index)} className={`relative grid aspect-square place-items-center rounded-lg border text-sm font-bold transition ${current===index ? "border-primary bg-primary text-primary-foreground ring-2 ring-primary/20" : answers[item.id]!==undefined ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "bg-background text-muted-foreground hover:border-primary"}`}>{index+1}{marked.includes(item.id)&&<span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-500"/>}</button>)}
            </div>
            <div className="mt-4 space-y-2 border-t pt-3 text-xs text-muted-foreground"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500"/>Answered</div><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm border bg-background"/>Not answered</div><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500"/>Marked for review</div></div>
          </div>
          <div className={card+" space-y-3 rounded-2xl border-border/70 shadow-sm"}>
            <div className="text-sm font-bold text-foreground">Your progress</div><div className="text-3xl font-display font-extrabold tracking-tight text-primary">{percent}%</div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{width:`${percent}%`}}/></div><p className="text-xs text-muted-foreground">{questions.length-answered} question(s) remaining</p>
            {live && paper.mode==="live" && paper.negative_mark>0 && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Negative marking: {paper.negative_mark} per wrong answer</p>}
          </div>
          <button disabled={busy} onClick={()=>void submit(false)} className={btn+" w-full"}><Send className="h-4 w-4"/>Submit {live ? "Exam" : "Practice"}</button>
          {busy && <p className="text-center text-xs text-muted-foreground">ফলাফল তৈরি হচ্ছে…</p>}
        </aside>
      </div>
    </div>
  );
}
