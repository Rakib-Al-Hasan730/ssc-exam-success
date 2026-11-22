import { createFileRoute, Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { mcqs } from "@/lib/data";
import { btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/result")({
  validateSearch: (s: Record<string, unknown>) => ({ score: Number(s["score"] ?? 4), total: Number(s["total"] ?? mcqs.length) }),
  head: () => meta("Exam Result", "Your examination score and answer review."),
  component: Result,
});

function Result() {
  const { t } = useLang();
  const { score, total } = Route.useSearch();
  const pct = total ? Math.round((score / total) * 100) : 0;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className={`${card} text-center`}>
        <p className="text-sm text-muted-foreground">{t("Physics · Chapter 1 — Result", "পদার্থবিজ্ঞান · অধ্যায় ১ — ফলাফল")}</p>
        <div className="mx-auto mt-4 grid h-32 w-32 place-items-center rounded-full border-8 border-accent">
          <span className="font-display text-3xl font-bold text-primary">{score}/{total}</span>
        </div>
        <p className="mt-4 font-display text-xl font-bold text-primary">{pct}% · {pct >= 80 ? "A+" : pct >= 60 ? "A" : pct >= 40 ? "B" : "F"}</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-success">{score}</div>{t("Correct", "সঠিক")}</div>
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-destructive">{total - score}</div>{t("Wrong/Skipped", "ভুল/বাদ")}</div>
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-primary">#57</div>{t("Position", "অবস্থান")}</div>
        </div>
      </div>
      <h2 className="mt-8 font-semibold text-primary">{t("Correct Answers", "সঠিক উত্তর")}</h2>
      <ul className="mt-3 space-y-2">
        {mcqs.map((q, i) => <li key={i} className="rounded-md border p-3 text-sm">{i + 1}. {q.q} — <span className="font-semibold text-success">{q.o[q.a]}</span></li>)}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/dashboard" className={btn}>{t("Go to Dashboard", "ড্যাশবোর্ডে যাও")}</Link>
        <Link to="/subjects" search={{ s: undefined }} className={btnLight}>{t("Take Another Exam", "আরেকটি পরীক্ষা দাও")}</Link>
      </div>
    </div>
  );
}
