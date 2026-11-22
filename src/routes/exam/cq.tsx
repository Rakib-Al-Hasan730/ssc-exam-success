import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { cqs } from "@/lib/data";
import { btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/exam/cq")({
  head: () => meta("CQ Examination", "Creative question examination paper."),
  component: Cq,
});

function Cq() {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className={`${card} flex items-center justify-between`}>
        <div><div className="font-semibold text-primary">{t("Physics · Creative Questions", "পদার্থবিজ্ঞান · সৃজনশীল প্রশ্ন")}</div><div className="text-xs text-muted-foreground">{t("Answer any 2 · Full marks 20", "যেকোনো ২টি · পূর্ণমান ২০")}</div></div>
        <div className="flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 font-mono font-bold text-primary"><Clock className="h-4 w-4" />90:00</div>
      </div>
      <div className="mt-6 space-y-4">
        {cqs.map((c, i) => (
          <div key={i} className={card}>
            <p className="font-semibold">{t("Question", "প্রশ্ন")} {i + 1}</p>
            <p className="mt-2 rounded-md bg-muted p-3 text-sm italic">{c.stem}</p>
            <ul className="mt-3 space-y-1.5 text-sm">{c.parts.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{t("Write your answers on paper, then upload photos of your answer sheets.", "খাতায় উত্তর লিখে উত্তরপত্রের ছবি আপলোড করো।")}</p>
      <Link to="/cq-upload" className={`${btn} mt-4 w-full`}>{t("Upload Answers", "উত্তর আপলোড করো")}</Link>
    </div>
  );
}
