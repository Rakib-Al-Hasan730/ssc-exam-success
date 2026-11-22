import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { PageTitle, btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/subjects")({
  validateSearch: (q: Record<string, unknown>) => ({ s: typeof q["s"] === "string" ? q["s"] : undefined }),
  head: () => meta("Select Subject", "Choose a subject and exam type to begin."),
  component: Subjects,
});

function Subjects() {
  const { t, lang } = useLang();
  const [sel, setSel] = useState(Route.useSearch().s ?? "physics");
  return (
    <>
      <PageTitle title={t("Select a Subject", "বিষয় নির্বাচন করো")} sub={t("Pick a subject, then choose MCQ or CQ", "বিষয় বেছে নিয়ে এমসিকিউ বা সিকিউ নির্বাচন করো")} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.map((s) => (
            <button key={s.id} onClick={() => setSel(s.id)} className={`${card} text-left transition ${sel === s.id ? "border-accent ring-2 ring-ring/40" : "hover:border-accent"}`}>
              <div className="text-3xl">{s.icon}</div>
              <div className="mt-3 font-semibold">{lang === "bn" ? s.bn : s.en}</div>
              <div className="text-xs text-muted-foreground">{s.exams} {t("exams", "টি পরীক্ষা")}</div>
            </button>
          ))}
        </div>
        <div className={`${card} mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center`}>
          <div>
            <div className="text-xs text-muted-foreground">{t("Selected", "নির্বাচিত")}</div>
            <div className="font-display text-xl font-bold text-primary">{(() => { const s = subjects.find((x) => x.id === sel); return s ? (lang === "bn" ? s.bn : s.en) : ""; })()}</div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/exam/mcq" search={{ s: sel }} className={btn}>{t("Start MCQ Exam", "এমসিকিউ পরীক্ষা শুরু")}</Link>
            <Link to="/exam/cq" search={{ s: sel }} className={btn}>{t("Start CQ Exam", "সিকিউ পরীক্ষা শুরু")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
