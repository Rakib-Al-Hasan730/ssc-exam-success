import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { mcqs } from "@/lib/data";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exam/mcq")({
  head: () => meta("MCQ Examination", "Timed multiple choice examination."),
  component: Mcq,
});

function Mcq() {
  const { t } = useLang();
  const nav = useNavigate();
  const [ans, setAns] = useState<Record<number, number>>({});
  const [left, setLeft] = useState(5 * 60);
  useEffect(() => { const i = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000); return () => clearInterval(i); }, []);
  const submit = () => {
    const score = mcqs.filter((q, i) => ans[i] === q.a).length;
    nav({ to: "/result", search: { score, total: mcqs.length } });
  };
  useEffect(() => { if (left === 0) submit(); }, [left]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className={`${card} sticky top-20 z-10 flex items-center justify-between`}>
        <div><div className="font-semibold text-primary">{t("Physics · Chapter 1", "পদার্থবিজ্ঞান · অধ্যায় ১")}</div><div className="text-xs text-muted-foreground">{Object.keys(ans).length}/{mcqs.length} {t("answered", "উত্তর দেওয়া")}</div></div>
        <div className="flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 font-mono font-bold text-primary"><Clock className="h-4 w-4" />{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {mcqs.map((_, i) => (
          <a key={i} href={`#q${i + 1}`} aria-label={`Question ${i + 1}`} className={`grid h-9 w-9 place-items-center rounded-md border text-sm font-semibold ${ans[i] !== undefined ? "border-primary bg-primary text-primary-foreground" : "hover:border-accent"}`}>{i + 1}</a>
        ))}
      </div>
      <div className="mt-6 space-y-4">
        {mcqs.map((q, i) => (
          <div key={i} id={`q${i + 1}`} className={`${card} scroll-mt-44`}>
            <p className="font-medium">{i + 1}. {q.q}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.o.map((o, j) => (
                <button key={j} onClick={() => setAns({ ...ans, [i]: j })} className={`rounded-md border px-3 py-2 text-left text-sm transition ${ans[i] === j ? "border-primary bg-primary text-primary-foreground" : "hover:border-accent hover:bg-secondary"}`}>
                  {"কখগঘ"[j]}. {o}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button onClick={submit} className={`${btn} mt-6 w-full`}>{t("Submit Exam", "পরীক্ষা জমা দাও")}</button>
    </div>
  );
}
