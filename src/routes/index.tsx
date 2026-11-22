import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { btn, btnLight, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Online MCQ and CQ examinations for SSC students in Bangladesh."),
  component: Home,
});

function Home() {
  const { t, lang } = useLang();
  return (
    <>
      <section className="bg-hero">
        <div className="mx-auto max-w-6xl px-4 py-16 text-primary-foreground sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-widest opacity-80">{t("Welcome, SSC Candidates", "স্বাগতম, এসএসসি পরীক্ষার্থী")}</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">{t("Practice. Assess. Succeed in SSC.", "অনুশীলন করো, যাচাই করো, এসএসসিতে সফল হও।")}</h1>
          <p className="mt-4 max-w-xl opacity-90">{t("Chapter-wise MCQ and creative question exams with instant results.", "অধ্যায়ভিত্তিক এমসিকিউ ও সৃজনশীল পরীক্ষা, সাথে সাথে ফলাফল।")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/subjects" search={{ s: undefined }} className={btnLight}><PlayCircle className="h-4 w-4" />{t("Start Exam", "পরীক্ষা শুরু করো")}</Link>
            <Link to="/register" className="inline-flex items-center rounded-md border border-primary-foreground/40 px-5 py-2.5 text-sm font-semibold hover:bg-primary-foreground/10">{t("Register Free", "ফ্রি রেজিস্ট্রেশন")}</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="font-display text-2xl font-bold text-primary">{t("Available Subjects", "বিষয়সমূহ")}</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.map((s) => (
            <Link key={s.id} to="/subjects" search={{ s: s.id }} className={`${card} transition hover:-translate-y-0.5 hover:border-accent`}>
              <div className="text-3xl">{s.icon}</div>
              <div className="mt-3 font-semibold">{lang === "bn" ? s.bn : s.en}</div>
            </Link>
          ))}
        </div>
      </section>

    </>
  );
}
