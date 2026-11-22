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
type LivePayload = { attempt_id: string; exam_id: string; title: string; duration_minutes: number; negative_mark: number; started_at: string; questions: Question[] };
type Paper = { mode: "practice"; questions: Question[]; chapterTitle: string } | ({ mode: "live" } & LivePayload);
type Feedback = { correct: number; is_correct: boolean; explanation: string };

export const Route = createFileRoute("/exam/mcq")({
  validateSearch: (q: Record<string, unknown>) => ({
    s: typeof q["s"] === "string" ? q["s"] : "physics",
    chapter: typeof q["chapter"] === "string" ? q["chapter"] : undefined,
    exam: typeof q["exam"] === "string" ? q["exam"] : undefined,
  }),
  head: () => meta("MCQ Examination", "Chapter-wise practice and scheduled live MCQ exams."),
  component: () => <RequireAuth><Mcq /></RequireAuth>,
});

function Mcq() {
  const { t, lang } = useLang();
  const { s, chapter, exam } = Route.useSearch();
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
      const { data: questions, error: questionError } = await query.order("created_at");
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
  return <McqPaper key={exam || chapter || s} subject={s} paper={paper} onDone={(id, live) => nav({ to: "/result", search: { id, live } })} />;
}

function McqPaper({ subject, paper, onDone }: { subject: string; paper: Paper; onDone: (id: string, live: boolean) => void }) {
  const { t, lang } = useLang();
  const live = paper.mode === "live";
  const questions = paper.questions;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});
  const [elapsed, setElapsed] = useState(0);
  const [left, setLeft] = useState(live ? paper.duration_minutes * 60 : 0);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);
  const answerRef = useRef(answers);
  answerRef.current = answers;
  const q = questions[current];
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
          _chapter_id: paper.mode === "practice" ? (Route.useSearch as unknown as { chapter?: string }).chapter ?? null : null,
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
    if (!live || paper.mode !== "live") {
      const timer = window.setInterval(() => setElapsed(value => value + 1), 1000);
      return () => window.clearInterval(timer);
    }
    const deadline = new Date(paper.started_at).getTime() + paper.duration_minutes * 60_000;
    const update = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [live, paper]);

  useEffect(() => {
    if (live && left === 0 && !sent.current) void submit(true);
  }, [live, left, submit]);

  const choose = async (option: number) => {
    if (busy || !q) return;
    setAnswers(previous => ({ ...previous, [q.id]: option }));
    if (!live) {
      const { data, error } = await supabase.rpc("check_practice_answer", { _question_id: q.id, _picked: option });
      if (!error && data) setFeedback(previous => ({ ...previous, [q.id]: data as unknown as Feedback }));
    }
  };
  const toggleMark = () => setMarked(previous => previous.includes(q.id) ? previous.filter(id => id !== q.id) : [...previous, q.id]);
  const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
  const activeFeedback = feedback[q.id];

  return (
    <div className="min-h-[85vh] bg-muted/40 pb-10">
      <div className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className={`grid h-11 w-11 place-items-center rounded-xl ${live ? "bg-blue-600 text-white" : "bg-emerald-600 text-white"}`}>{live ? <ShieldCheck className="h-5 w-5"/> : <BookOpen className="h-5 w-5"/>}</div>
            <div><div className="font-display font-bold text-primary">{live && paper.mode === "live" ? paper.title : (paper.mode === "practice" ? paper.chapterTitle : "")}</div><div className="text-xs text-muted-foreground">{subjectName(subject,lang)} · {live ? "LIVE EXAM" : "PRACTICE MODE"}</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right"><div className="text-xs text-muted-foreground">{live ? "Time remaining" : "Time spent"}</div><div className={`flex items-center gap-1 font-mono text-lg font-bold ${live && left < 300 ? "text-destructive" : "text-primary"}`}><Clock className="h-4 w-4"/>{formatTime(live ? left : elapsed)}</div></div>
            <button disabled={busy} onClick={() => void submit(false)} className={btn+" hidden sm:inline-flex"}><Send className="h-4 w-4"/>{live ? "Submit Exam" : "Finish Practice"}</button>
          </div>
        </div>
        <div className="h-1.5 bg-muted"><div className={`h-full transition-all ${live ? "bg-blue-600" : "bg-emerald-600"}`} style={{width: `${percent}%`}}/></div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6 lg:grid-cols-[1fr_280px]">
        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between text-sm"><span className="font-semibold text-primary">Question {current+1} <span className="font-normal text-muted-foreground">of {questions.length}</span></span><span className="text-muted-foreground">{answered} answered · {marked.length} marked</span></div>
          <div className="rounded-2xl border bg-card p-5 shadow-card sm:p-8">
            <div className="mb-5 flex items-center justify-between"><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">QUESTION {String(current+1).padStart(2,"0")}</span><button onClick={toggleMark} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${marked.includes(q.id) ? "border-amber-400 bg-amber-50 text-amber-700" : "text-muted-foreground"}`}><Flag className="h-3.5 w-3.5"/>{marked.includes(q.id) ? "Marked" : "Mark for review"}</button></div>
            <h2 className="text-lg font-semibold leading-relaxed text-foreground sm:text-xl">{q.question}</h2>
            <div className="mt-7 grid gap-3">
              {q.options.map((option,index) => {
                const selected = answers[q.id] === index;
                const isCorrect = activeFeedback?.correct === index;
                const isWrongPick = !!activeFeedback && selected && !activeFeedback.is_correct;
                return <button key={index} disabled={busy} onClick={() => void choose(index)} className={`group flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${selected ? (!live && activeFeedback ? (activeFeedback.is_correct ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200" : "border-rose-400 bg-rose-50 ring-2 ring-rose-100") : "border-primary bg-primary/5 ring-2 ring-primary/15") : (!live && activeFeedback && isCorrect ? "border-emerald-400 bg-emerald-50" : "hover:border-primary/50 hover:bg-secondary/70")}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-sm font-bold ${selected ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground group-hover:border-primary"}`}>{"ABCD"[index]}</span>
                  <span className="flex-1 text-sm font-medium leading-relaxed">{option}</span>
                  {selected && !live && activeFeedback && (activeFeedback.is_correct ? <CheckCircle2 className="h-5 w-5 text-emerald-600"/> : <Circle className="h-5 w-5 text-rose-500"/>)}
                  {isWrongPick && <span className="sr-only">Incorrect</span>}
                </button>;
              })}
            </div>
            {!live && activeFeedback && <div className={`mt-5 rounded-xl border p-4 text-sm ${activeFeedback.is_correct ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}><div className="font-bold">{activeFeedback.is_correct ? "সঠিক উত্তর! দারুণ!" : `সঠিক উত্তর: ${"ABCD"[activeFeedback.correct]}`}</div>{activeFeedback.explanation && <p className="mt-1 leading-relaxed">{activeFeedback.explanation}</p>}</div>}
          </div>
          <div className="mt-5 flex items-center justify-between gap-3">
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
          <div className={card+" space-y-2"}>
            <div className="text-sm font-bold text-primary">Your progress</div><div className="text-3xl font-display font-extrabold text-primary">{percent}%</div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{width:`${percent}%`}}/></div><p className="text-xs text-muted-foreground">{questions.length-answered} question(s) remaining</p>
            {live && paper.mode==="live" && paper.negative_mark>0 && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Negative marking: {paper.negative_mark} per wrong answer</p>}
          </div>
          <button disabled={busy} onClick={()=>void submit(false)} className={btn+" w-full"}><Send className="h-4 w-4"/>Submit {live ? "Exam" : "Practice"}</button>
          {busy && <p className="text-center text-xs text-muted-foreground">ফলাফল তৈরি হচ্ছে…</p>}
        </aside>
      </div>
    </div>
  );
}
