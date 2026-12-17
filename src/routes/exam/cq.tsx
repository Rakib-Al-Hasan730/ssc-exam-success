import { PrintButton } from "@/components/print-button";
import { MathText } from "@/components/math-text";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FileText, Upload, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exam/cq")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : "physics" }),
  head: () => meta("CQ Examination", "Creative question examination paper."),
  component: () => <RequireAuth><Cq /></RequireAuth>,
});

function Cq() {
  const { t, lang } = useLang();
  const { s } = Route.useSearch();
  const { data: cqs, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["cq", s],
    queryFn: async () => {
      const { data, error } = await supabase.from("cq_questions").select("id, stem, parts").eq("subject", s).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  if (isLoading) return <div role="status" aria-label={t("Loading creative questions", "সৃজনশীল প্রশ্ন লোড হচ্ছে")} className="mx-auto max-w-5xl px-4 py-20"><div className="mx-auto max-w-3xl animate-pulse space-y-4"><div className="h-28 rounded-3xl bg-muted"/>{[1,2,3].map(i=><div key={i} className="h-48 rounded-2xl bg-muted"/>)}</div></div>;
  if (error) return <div role="alert" className="mx-auto max-w-xl px-4 py-16"><div className={card+" text-center"}><p className="font-semibold text-destructive">{t("Could not load questions.", "প্রশ্ন লোড করা যায়নি।")}</p><p className="mt-2 text-sm text-muted-foreground">{error.message}</p><button type="button" disabled={isFetching} onClick={() => void refetch()} className={btn+" mt-4"}>{t("Try again", "আবার চেষ্টা করো")}</button></div></div>;
  return (
    <div className="min-h-[80vh] bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.08),_transparent_45%)] px-4 py-8 sm:py-12">
    <div className="mx-auto max-w-4xl">
      <div className="relative mb-7 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#081B3F] via-[#12306E] to-[#1D4ED8] p-6 text-white shadow-[0_24px_70px_-28px_rgba(8,27,63,0.65)] sm:p-9">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10"/><div className="absolute -right-2 -top-10 h-44 w-44 rounded-full border border-white/10"/>
        <div className="relative flex flex-wrap items-end justify-between gap-5"><div><div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100"><Sparkles className="h-3.5 w-3.5"/> Creative practice</div><h1 className="break-words [overflow-wrap:anywhere] font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{t("Creative Questions", "সৃজনশীল প্রশ্ন")}</h1><p className="mt-2 text-sm text-blue-100">{subjectName(s, lang)} · {t("Read, understand and write your answers.", "প্রশ্ন বুঝে খাতায় উত্তর লেখো।")}</p></div><div className="rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur"><div className="text-3xl font-extrabold">{cqs?.length ?? 0}</div><div className="text-xs text-blue-100">{t("Available questions", "মোট প্রশ্ন")}</div></div></div>
      </div>
      {!cqs?.length ? (
        <div role="status" className={`${card} mt-6 rounded-3xl border-dashed py-12 text-center`}>
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/8 text-primary"><BookOpen className="h-7 w-7"/></div><p className="font-semibold text-primary">{t("No CQ questions for this subject yet.", "এই বিষয়ে এখনো কোনো সিকিউ প্রশ্ন নেই।")}</p>
          <Link to="/subjects" search={{ s }} className={`${btn} mt-4`}>{t("Choose another subject", "অন্য বিষয় বেছে নাও")}</Link>
        </div>
      ) : (
        <>
          <div className="mb-4 flex justify-end"><PrintButton targetId="cq-print-document" title={"CQ · " + subjectName(s, lang)} /></div>
          <div id="cq-print-document" className="mt-6 space-y-5">
          <div className="mt-6 space-y-5">
            {cqs.map((c, i) => (
              <article key={c.id} className="group overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[0_12px_40px_-28px_rgba(8,27,63,0.35)] transition duration-300 hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-center justify-between border-b border-border/60 px-5 py-4 sm:px-7"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/8 text-primary"><FileText className="h-5 w-5"/></span><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Question paper</p><p className="font-display font-extrabold text-foreground">{t("Question", "প্রশ্ন")} {String(i + 1).padStart(2,"0")}</p></div></div><span className="rounded-full bg-secondary px-3 py-1 text-[10px] font-bold text-muted-foreground">CQ</span></div>
                <div className="p-5 sm:p-7"><div className="whitespace-pre-line break-words [overflow-wrap:anywhere] rounded-2xl border border-primary/10 bg-primary/[0.035] p-4 text-sm leading-7 text-foreground sm:p-5"><MathText as="div">{c.stem}</MathText></div><ul className="mt-5 space-y-3 text-sm leading-relaxed">{c.parts.map((p, j) => <li key={j} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-secondary text-xs font-extrabold text-primary">{["ক","খ","গ","ঘ"][j] ?? j+1}</span><span className="min-w-0 break-words [overflow-wrap:anywhere] pt-1"><MathText>{p}</MathText></span></li>)}</ul></div>
              </article>
            ))}
          </div>
          <div className="mt-7 rounded-3xl border border-dashed border-primary/25 bg-primary/[0.035] p-5 sm:p-7"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Upload className="h-5 w-5"/></span><div><p className="font-bold text-foreground">{t("Ready to submit your answers?", "উত্তর জমা দিতে প্রস্তুত?")}</p><p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{t("Write your answers on paper, then upload photos or a PDF of your answer sheets.", "খাতায় উত্তর লিখে উত্তরপত্রের ছবি বা PDF আপলোড করো।")}</p></div></div><Link to="/cq-upload" search={{ s }} className={`${btn} shrink-0`}>{t("Upload Answers", "উত্তর আপলোড করো")}<Upload className="h-4 w-4"/></Link></div></div>
        </>
      )}
    </div>
    </div>
  );
}
