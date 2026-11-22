import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth } from "@/hooks/use-auth";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exam/mcq")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : "physics" }),
  head: () => meta("MCQ Examination", "Timed multiple choice examination."),
  component: () => <RequireAuth><Mcq /></RequireAuth>,
});

const SECONDS_PER_QUESTION = 60;

function Mcq() {
  const { t, lang } = useLang();
  const { s } = Route.useSearch();
  const nav = useNavigate();
  const { data: qs, isLoading } = useQuery({
    queryKey: ["mcq", s],
    queryFn: async () => {
      const { data, error } = await supabase.from("mcq_questions").select("id, question, options").eq("subject", s).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  if (isLoading) return <div className="py-20 text-center text-sm text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</div>;
  if (!qs?.length) return (
    <div className="mx-auto max-w-md px-4 py-16"><div className={`${card} text-center`}>
      <p className="font-semibold text-primary">{t("No MCQ questions for this subject yet.", "এই বিষয়ে এখনো কোনো এমসিকিউ প্রশ্ন নেই।")}</p>
      <Link to="/subjects" search={{ s }} className={`${btn} mt-4`}>{t("Choose another subject", "অন্য বিষয় বেছে নাও")}</Link>
    </div></div>
  );
  return <McqPaper subject={s} title={subjectName(s, lang)} qs={qs} onDone={(id) => nav({ to: "/result", search: { id } })} />;
}

function McqPaper({ subject, title, qs, onDone }: { subject: string; title: string; qs: { id: string; question: string; options: string[] }[]; onDone: (id: string) => void }) {
  const { t } = useLang();
  const [ans, setAns] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(qs.length * SECONDS_PER_QUESTION);
  const [busy, setBusy] = useState(false);
  const sent = useRef(false);
  const ansRef = useRef(ans);
  ansRef.current = ans;
  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    const { data, error } = await supabase.rpc("submit_mcq", { _subject: subject, _answers: ansRef.current });
    if (error || !data) { sent.current = false; setBusy(false); return void toast.error(error?.message ?? "Submit failed"); }
    onDone(data);
  }, [subject, onDone]);
  useEffect(() => { const i = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(i); }, []);
  useEffect(() => { if (left === 0) void submit(); }, [left, submit]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className={`${card} sticky top-20 z-10 flex items-center justify-between`}>
        <div><div className="font-semibold text-primary">{title} · MCQ</div><div className="text-xs text-muted-foreground">{Object.keys(ans).length}/{qs.length} {t("answered", "উত্তর দেওয়া")}</div></div>
        <div className="flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 font-mono font-bold text-primary"><Clock className="h-4 w-4" />{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {qs.map((q, i) => (
          <a key={q.id} href={`#q${i + 1}`} aria-label={`Question ${i + 1}`} className={`grid h-9 w-9 place-items-center rounded-md border text-sm font-semibold ${ans[q.id] !== undefined ? "border-primary bg-primary text-primary-foreground" : "hover:border-accent"}`}>{i + 1}</a>
        ))}
      </div>
      <div className="mt-6 space-y-4">
        {qs.map((q, i) => (
          <div key={q.id} id={`q${i + 1}`} className={`${card} scroll-mt-44`}>
            <p className="font-medium">{i + 1}. {q.question}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.options.map((o, j) => (
                <button key={j} disabled={busy} onClick={() => setAns({ ...ans, [q.id]: j })} className={`rounded-md border px-3 py-2 text-left text-sm transition ${ans[q.id] === j ? "border-primary bg-primary text-primary-foreground" : "hover:border-accent hover:bg-secondary"}`}>
                  {"কখগঘ"[j]}. {o}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button disabled={busy} onClick={() => void submit()} className={`${btn} mt-6 w-full disabled:opacity-60`}>{busy ? t("Submitting…", "জমা হচ্ছে…") : t("Submit Exam", "পরীক্ষা জমা দাও")}</button>
    </div>
  );
}
