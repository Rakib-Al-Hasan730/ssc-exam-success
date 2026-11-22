import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { subjectName } from "@/lib/data";
import { RequireAuth, useAuth } from "@/hooks/use-auth";
import { btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/result")({
  validateSearch: (s: Record<string, unknown>) => ({ id: typeof s["id"] === "string" ? s["id"] : "" }),
  head: () => meta("Exam Result", "Your examination score and answer review."),
  component: () => <RequireAuth><Result /></RequireAuth>,
});

type Detail = { question: string; options: string[]; correct: number; picked: number | null };

function Result() {
  const { t, lang } = useLang();
  const { id } = Route.useSearch();
  const { user } = useAuth();
  const { data: a, isLoading } = useQuery({
    queryKey: ["attempt", id],
    enabled: !!id && !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("exam_attempts").select("*").eq("id", id).eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  if (isLoading) return <div className="py-20 text-center text-sm text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</div>;
  if (!a) return <div className="mx-auto max-w-md px-4 py-16"><div className={`${card} text-center`}><p className="font-semibold text-primary">{t("Result not found", "ফলাফল পাওয়া যায়নি")}</p><Link to="/dashboard" className={`${btn} mt-4`}>{t("Go to Dashboard", "ড্যাশবোর্ডে যাও")}</Link></div></div>;
  const pct = a.total ? Math.round((a.correct / a.total) * 100) : 0;
  const details = a.details as unknown as Detail[];
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className={`${card} text-center`}>
        <p className="text-sm text-muted-foreground">{subjectName(a.subject, lang)} · MCQ — {t("Result", "ফলাফল")}</p>
        <div className="mx-auto mt-4 grid h-32 w-32 place-items-center rounded-full border-8 border-accent">
          <span className="font-display text-3xl font-bold text-primary">{a.correct}/{a.total}</span>
        </div>
        <p className="mt-4 font-display text-xl font-bold text-primary">{pct}% · {pct >= 80 ? "A+" : pct >= 60 ? "A" : pct >= 40 ? "B" : "F"}</p>
        <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-success">{a.correct}</div>{t("Correct", "সঠিক")}</div>
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-destructive">{a.incorrect}</div>{t("Incorrect", "ভুল")}</div>
          <div className="rounded-md bg-secondary p-3"><div className="font-bold text-primary">{a.unanswered}</div>{t("Skipped", "বাদ")}</div>
        </div>
        <p className="mt-4 text-sm font-semibold">{t("Total marks", "মোট নম্বর")}: {a.correct} / {a.total}</p>
      </div>
      <h2 className="mt-8 font-semibold text-primary">{t("Answer Review", "উত্তর পর্যালোচনা")}</h2>
      <ul className="mt-3 space-y-2">
        {details.map((d, i) => (
          <li key={i} className="rounded-md border p-3 text-sm">
            {i + 1}. {d.question} — <span className="font-semibold text-success">{d.options[d.correct]}</span>
            {d.picked !== null && d.picked !== d.correct && <span className="ml-2 text-destructive">({t("your answer", "তোমার উত্তর")}: {d.options[d.picked]})</span>}
            {d.picked === null && <span className="ml-2 text-muted-foreground">({t("not answered", "উত্তর দাওনি")})</span>}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/dashboard" className={btn}>{t("Go to Dashboard", "ড্যাশবোর্ডে যাও")}</Link>
        <Link to="/subjects" search={{ s: undefined }} className={btnLight}>{t("Take Another Exam", "আরেকটি পরীক্ষা দাও")}</Link>
      </div>
    </div>
  );
}
