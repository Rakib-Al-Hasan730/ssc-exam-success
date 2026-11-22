import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock3, FlaskConical, Radio, ChevronRight, Sparkles } from "lucide-react";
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

function Subjects() {
  const { t, lang } = useLang();
  const [sel, setSel] = useState(Route.useSearch().s ?? "chemistry");
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["chapter-explorer", sel, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [chapters, questions, exams, attempts] = await Promise.all([
        supabase.from("chapters").select("id, subject, chapter_no, title, title_bn").eq("subject", sel).order("chapter_no"),
        supabase.from("mcq_questions").select("id, chapter_id").eq("subject", sel),
        supabase.from("live_exams").select("id, title, subject, duration_minutes, starts_at, ends_at, negative_mark").eq("subject", sel).eq("status", "published").order("starts_at"),
        supabase.from("live_exam_attempts").select("id, exam_id, submitted_at, score").eq("user_id", user!.id),
      ]);
      const failure = chapters.error ?? questions.error ?? exams.error ?? attempts.error;
      if (failure) throw failure;
      return { chapters: chapters.data ?? [], questions: questions.data ?? [], exams: exams.data ?? [], attempts: attempts.data ?? [] };
    },
  });
  const selected = subjects.find(x => x.id === sel);
  const now = Date.now();
  const liveExams = (data?.exams ?? []).filter(ex => new Date(ex.ends_at).getTime() >= now);
  return (
    <>
      <PageTitle title={t("Choose Your Subject", "বিষয় নির্বাচন করো")} sub={t("Learn chapter by chapter. Practice anytime or join a scheduled live exam.", "অধ্যায়ভিত্তিক প্রস্তুতি নাও। নিজের মতো Practice করো অথবা Live Exam-এ অংশ নাও।")} />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <section>
          <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-xl font-bold text-primary">{t("All Subjects", "সকল বিষয়")}</h2><span className="text-xs text-muted-foreground">SSC 2027 · Exam Preparation</span></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {subjects.map((s) => (
              <button key={s.id} onClick={() => setSel(s.id)} className={`rounded-2xl border p-4 text-left transition-all ${sel === s.id ? "border-primary bg-primary text-primary-foreground shadow-lg shadow-primary/15" : "bg-card hover:-translate-y-0.5 hover:border-primary/40"}`}>
                <div className="text-3xl">{s.icon}</div><div className="mt-3 text-sm font-bold">{lang === "bn" ? s.bn : s.en}</div>
                <div className={`mt-1 text-[11px] ${sel===s.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{sel===s.id ? "Selected" : "Explore"}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl bg-hero p-6 text-primary-foreground shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><Sparkles className="h-3.5 w-3.5"/>Smart Learning Space</div><h2 className="font-display text-2xl font-extrabold">{selected?.icon} {lang==="bn" ? selected?.bn : selected?.en}</h2><p className="mt-1 text-sm text-primary-foreground/75">Choose a chapter and start your preparation journey.</p></div>
            <Link to="/exam/mcq" search={{s:sel,chapter:undefined,exam:undefined}} className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-primary transition hover:bg-white/90"><BookOpen className="mr-2 inline h-4 w-4"/>Practice All Questions</Link>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-white/10 p-3"><div className="text-2xl font-extrabold">{data?.chapters.length ?? "—"}</div><div className="text-xs text-primary-foreground/70">Chapters</div></div>
            <div className="rounded-xl bg-white/10 p-3"><div className="text-2xl font-extrabold">{data?.questions.length ?? "—"}</div><div className="text-xs text-primary-foreground/70">MCQ Bank</div></div>
            <div className="rounded-xl bg-white/10 p-3"><div className="text-2xl font-extrabold">{liveExams.length}</div><div className="text-xs text-primary-foreground/70">Live Exams</div></div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-xl font-bold text-primary">Chapter-wise Practice</h2><p className="mt-1 text-sm text-muted-foreground">প্রতিটি অধ্যায়ের MCQ আলাদাভাবে অনুশীলন করো।</p></div><span className="text-xs text-muted-foreground">{data?.chapters.length ?? 0} chapters</span></div>
          {isLoading ? <div className="py-12 text-center text-sm text-muted-foreground">অধ্যায় লোড হচ্ছে…</div> : error ? <div className={card+" text-sm text-destructive"}>{error.message}</div> : !data?.chapters.length ? <div className={card+" text-center"}><FlaskConical className="mx-auto h-9 w-9 text-muted-foreground"/><p className="mt-3 font-semibold text-primary">এখনো কোনো Chapter যোগ করা হয়নি।</p><p className="mt-1 text-sm text-muted-foreground">Admin Panel → Chapters থেকে প্রথমে অধ্যায়গুলো তৈরি করতে হবে।</p></div> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.chapters.map(ch => {
              const count = data.questions.filter(q=>q.chapter_id===ch.id).length;
              return <div key={ch.id} className={card+" group transition-all hover:-translate-y-1 hover:border-primary/30"}>
                <div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-primary"><BookOpen className="h-5 w-5"/></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Chapter {ch.chapter_no}</span></div>
                <h3 className="mt-4 font-bold text-primary">{lang==="bn" ? (ch.title_bn || ch.title) : ch.title}</h3>
                {lang==="bn" && ch.title_bn && <p className="mt-1 text-xs text-muted-foreground">{ch.title}</p>}
                <div className="mt-3 text-xs text-muted-foreground">{count} MCQ questions</div>
                <Link to="/exam/mcq" search={{s:sel,chapter:ch.id,exam:undefined}} className={btn+" mt-5 w-full"}>Start Practice <ChevronRight className="h-4 w-4"/></Link>
              </div>;
            })}
          </div>}
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-xl font-bold text-primary">Scheduled Live Exams</h2><p className="mt-1 text-sm text-muted-foreground">নির্ধারিত সময়ে সবার সঙ্গে পরীক্ষা দাও।</p></div><span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600"><Radio className="h-3 w-3"/> LIVE ARENA</span></div>
          {liveExams.length ? <div className="grid gap-3 md:grid-cols-2">{liveExams.map(ex=>{
            const start=new Date(ex.starts_at).getTime(), end=new Date(ex.ends_at).getTime();
            const active=now>=start && now<=end;
            const attempt=data?.attempts.find(a=>a.exam_id===ex.id);
            return <div key={ex.id} className={card+" flex flex-col justify-between gap-4"}>
              <div><div className="flex items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-xs font-bold ${active?"bg-rose-100 text-rose-700":"bg-blue-50 text-blue-700"}`}>{attempt?.submitted_at ? "COMPLETED" : active ? "LIVE NOW" : "UPCOMING"}</span><span className="text-xs text-muted-foreground">{ex.duration_minutes} min</span></div><h3 className="mt-3 font-bold text-primary">{ex.title}</h3><p className="mt-1 text-xs text-muted-foreground"><Clock3 className="mr-1 inline h-3.5 w-3.5"/>{new Date(ex.starts_at).toLocaleString(lang==="bn"?"bn-BD":"en-US")}</p><p className="mt-1 text-xs text-muted-foreground">Negative marking: {ex.negative_mark}</p></div>
              {attempt?.submitted_at ? <Link to="/result" search={{id:attempt.id,live:true}} className={btnLight+" w-full"}>View Result · {Number(attempt.score)} marks</Link> : active ? <Link to="/exam/mcq" search={{s:sel,chapter:undefined,exam:ex.id}} className={btn+" w-full"}><Radio className="h-4 w-4"/>{attempt ? "Resume Exam" : "Join Live Exam"}</Link> : <div className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">{attempt ? "তোমার পরীক্ষা শুরু হয়েছে; Resume করে চালিয়ে যাও" : "পরীক্ষা শুরু হলে Join করতে পারবে"}</div>}
            </div>;
          })}</div> : <div className={card+" text-center text-sm text-muted-foreground"}>এই Subject-এর জন্য বর্তমানে কোনো Scheduled Live Exam নেই।</div>}
        </section>
      </div>
    </>
  );
}
