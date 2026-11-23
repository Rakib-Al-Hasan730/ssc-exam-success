import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Atom, BookOpen, BookText, Calculator, CheckCircle2, ChevronRight, FlaskConical, Languages, Monitor, Search, Target, ShieldCheck, Dna, Ruler } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjectName, subjects } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects/chapters")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : "physics" }),
  head: () => meta("Explore Chapters", "Browse subject chapters and start chapter-wise MCQ practice."),
  component: () => <RequireAuth><ChapterExplorer /></RequireAuth>,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };
const chapterTones = [
  "from-indigo-500/20 via-violet-500/10 to-cyan-400/15",
  "from-cyan-500/20 via-sky-500/10 to-blue-400/15",
  "from-emerald-500/20 via-teal-500/10 to-cyan-400/15",
  "from-fuchsia-500/15 via-purple-500/10 to-indigo-400/15",
];

function ChapterExplorer() {
  const { t, lang } = useLang();
  const { s } = Route.useSearch();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [rulesChapter, setRulesChapter] = useState<{ id: string; chapter_no: number; title: string; title_bn: string | null } | null>(null);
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
      const counts = await Promise.all(rows.map(ch =>
        supabase.from("mcq_questions").select("id", { count: "exact", head: true }).eq("chapter_id", ch.id)
      ));
      const countError = counts.find(result => result.error)?.error;
      if (countError) throw countError;
      return { chapters: rows, counts: Object.fromEntries(rows.map((ch, i) => [ch.id, counts[i]?.count ?? 0])) };
    },
  });
  const filtered = useMemo(() => (data?.chapters ?? []).filter(ch => {
    const title = lang === "bn" ? (ch.title_bn || ch.title) : ch.title;
    return `${title} ${ch.title} ${ch.title_bn || ""} ${ch.chapter_no}`.toLowerCase().includes(search.toLowerCase());
  }), [data?.chapters, lang, search]);
  const displayNumber = (value: number) => lang === "bn" ? value.toLocaleString("bn-BD") : String(value);

  return (
    <>
      <PageTitle title={t("Explore Chapters", "অধ্যায়গুলো দেখো")} sub={t("Choose a chapter and begin focused MCQ practice.", "একটি অধ্যায় বেছে নিয়ে MCQ অনুশীলন শুরু করো।")} />
      <main className="mx-auto w-full max-w-7xl space-y-7 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/subjects" className={btnLight + " gap-2"}><ArrowLeft className="h-4 w-4"/>{t("All subjects", "সব বিষয়")}</Link>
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

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="mb-1 text-[10px] font-extrabold tracking-[.18em] text-indigo-500">{t("YOUR LEARNING PATH", "তোমার পড়াশোনার পথ")}</p><h2 className="font-display text-xl font-extrabold tracking-tight text-primary sm:text-2xl">{t("All Chapters", "সকল অধ্যায়")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Select any chapter to view the exam rules.", "পরীক্ষার নিয়ম দেখতে যেকোনো অধ্যায় নির্বাচন করো।")}</p></div>
            <div className="relative w-full sm:max-w-xs"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t("Search chapter name or number...", "অধ্যায়ের নাম বা নম্বর খুঁজুন...")} aria-label={t("Search chapters", "অধ্যায় খুঁজুন")} className="form-control-premium w-full pl-10"/></div>
          </div>

          {isLoading ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map(n => <div key={n} className="h-40 animate-pulse rounded-2xl border border-white/60 bg-white/50 shadow-sm backdrop-blur-xl"/>)}</div>
          : error ? <div className={card + " border-destructive/30 text-sm text-destructive"}>{error.message}</div>
          : !data?.chapters.length ? <div className={card + " py-14 text-center"}><BookOpen className="mx-auto h-10 w-10 text-indigo-400"/><p className="mt-4 font-bold text-primary">{t("No chapters added yet.", "এখনো কোনো অধ্যায় যোগ করা হয়নি।")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Chapters will appear here once they are added from the Admin Panel.", "Admin Panel থেকে অধ্যায় যোগ করলে এখানে দেখা যাবে।")}</p></div>
          : !filtered.length ? <div className={card + " py-10 text-center text-sm text-muted-foreground"}>{t("No chapters match your search.", "তোমার খোঁজার সঙ্গে মিলে এমন অধ্যায় নেই।")}</div>
          : <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((ch, index) => <button key={ch.id} type="button" onClick={() => setRulesChapter(ch)} className="group relative isolate flex min-h-[164px] w-full flex-col overflow-hidden rounded-[22px] border border-white/70 bg-white/55 p-4 text-left shadow-[0_10px_32px_-20px_rgba(30,41,100,.35)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-indigo-300/80 hover:bg-white/75 hover:shadow-[0_20px_42px_-22px_rgba(79,70,229,.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:min-h-[176px] sm:p-5">
                <span className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br ${chapterTones[index % chapterTones.length]} opacity-80 transition-opacity group-hover:opacity-100`}/>
                <span className="pointer-events-none absolute -right-7 -top-9 -z-10 h-28 w-28 rounded-full border border-white/60 bg-white/15 blur-[1px]"/>
                <span className="flex w-full items-center justify-between gap-2"><span className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white/65 px-2.5 py-1.5 text-[10px] font-extrabold tracking-wide text-indigo-700 shadow-sm backdrop-blur-lg"><BookOpen className="h-3.5 w-3.5"/>{t("CHAPTER", "অধ্যায়")} {displayNumber(ch.chapter_no)}</span><span className="grid h-8 w-8 place-items-center rounded-full border border-white/80 bg-white/60 text-indigo-600 shadow-sm transition group-hover:translate-x-0.5"><ChevronRight className="h-4 w-4"/></span></span>
                <span className="mt-4 block font-display text-base font-extrabold leading-snug text-slate-800 sm:text-[17px]">{lang === "bn" ? (ch.title_bn || ch.title) : ch.title}</span>
                {lang === "bn" && ch.title_bn && <span className="mt-1 block text-xs text-slate-500">{ch.title}</span>}
                <span className="mt-auto flex items-center gap-1.5 pt-4 text-[11px] font-semibold text-slate-500"><Target className="h-3.5 w-3.5 text-indigo-500"/>{displayNumber(data.counts[ch.id] ?? 0)} {t("MCQ questions", "টি MCQ প্রশ্ন")}</span>
              </button>)}
            </div>}
        </section>
      </main>

      {rulesChapter && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/65 px-4 py-6 backdrop-blur-sm" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRulesChapter(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="chapter-exam-rules-title" className="my-auto w-full max-w-md overflow-hidden rounded-3xl border border-white/20 bg-white/95 shadow-2xl backdrop-blur-2xl">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#172554] via-[#4338CA] to-[#0E7490] px-5 py-6 text-white sm:px-6">
            <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border border-white/15"/>
            <div className="relative flex items-start justify-between gap-3"><div><span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/85"><ShieldCheck className="h-3 w-3"/>{t("Before you begin", "শুরু করার আগে")}</span><h2 id="chapter-exam-rules-title" className="mt-3 font-display text-xl font-extrabold">{t("Exam Rules", "পরীক্ষার নিয়মাবলি")}</h2><p className="mt-1 text-sm text-white/75">{lang === "bn" ? (rulesChapter.title_bn || rulesChapter.title) : rulesChapter.title}</p></div><button type="button" onClick={() => setRulesChapter(null)} aria-label={t("Close", "বন্ধ করো")} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20">×</button></div>
          </div>
          <div className="space-y-3 p-5 sm:p-6">
            <p className="text-sm font-semibold text-foreground">{t("Please read these rules before starting.", "শুরু করার আগে নিয়মগুলো পড়ে নাও।")}</p>
            <ul className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("The practice timer starts only after you click Start Exam.", "Start Exam চাপার পরই অনুশীলনের সময় গণনা শুরু হবে।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("Choose one answer for each MCQ question.", "প্রতিটি MCQ প্রশ্নের জন্য একটি উত্তর নির্বাচন করো।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("You can move between questions and review your answers.", "প্রশ্নগুলোর মধ্যে যাওয়া এবং উত্তর পুনরায় দেখা যাবে।")}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"/>{t("Submit when finished to view your result.", "শেষ হলে Submit করে ফলাফল দেখো।")}</li>
            </ul>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row"><button type="button" onClick={() => setRulesChapter(null)} className={btnLight + " flex-1 justify-center"}>{t("Not now", "এখন নয়")}</button><Link to="/exam/mcq" search={{ s, chapter: rulesChapter.id, exam: undefined }} onClick={() => setRulesChapter(null)} className={btn + " flex-1 justify-center"}>{t("Start Exam", "পরীক্ষা শুরু করো")} <ChevronRight className="h-4 w-4"/></Link></div>
          </div>
        </section>
      </div>}
    </>
  );
}
