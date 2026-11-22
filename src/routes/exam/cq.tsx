import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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
  const { data: cqs, isLoading } = useQuery({
    queryKey: ["cq", s],
    queryFn: async () => {
      const { data, error } = await supabase.from("cq_questions").select("id, stem, parts").eq("subject", s).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  if (isLoading) return <div className="py-20 text-center text-sm text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</div>;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className={card}>
        <div className="font-semibold text-primary">{subjectName(s, lang)} · {t("Creative Questions", "সৃজনশীল প্রশ্ন")}</div>
        <div className="text-xs text-muted-foreground">{cqs?.length ?? 0} {t("questions", "প্রশ্ন")}</div>
      </div>
      {!cqs?.length ? (
        <div className={`${card} mt-6 text-center`}>
          <p className="font-semibold text-primary">{t("No CQ questions for this subject yet.", "এই বিষয়ে এখনো কোনো সিকিউ প্রশ্ন নেই।")}</p>
          <Link to="/subjects" search={{ s }} className={`${btn} mt-4`}>{t("Choose another subject", "অন্য বিষয় বেছে নাও")}</Link>
        </div>
      ) : (
        <>
          <div className="mt-6 space-y-4">
            {cqs.map((c, i) => (
              <div key={c.id} className={card}>
                <p className="font-semibold">{t("Question", "প্রশ্ন")} {i + 1}</p>
                <p className="mt-2 whitespace-pre-line rounded-md bg-muted p-3 text-sm italic">{c.stem}</p>
                <ul className="mt-3 space-y-1.5 text-sm">{c.parts.map((p, j) => <li key={j}>{p}</li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">{t("Write your answers on paper, then upload photos or a PDF of your answer sheets.", "খাতায় উত্তর লিখে উত্তরপত্রের ছবি বা PDF আপলোড করো।")}</p>
          <Link to="/cq-upload" search={{ s }} className={`${btn} mt-4 w-full`}>{t("Upload Answers", "উত্তর আপলোড করো")}</Link>
        </>
      )}
    </div>
  );
}
