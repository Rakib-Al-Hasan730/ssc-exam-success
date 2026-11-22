import { createFileRoute, Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { exams } from "@/lib/data";
import { PageTitle, btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Student Dashboard", "Your exams, scores and progress at a glance."),
  component: Dashboard,
});

function Dashboard() {
  const { t, lang } = useLang();
  const stats = [
    [t("Exams Taken", "সম্পন্ন পরীক্ষা"), "18"], [t("Average Score", "গড় নম্বর"), "82%"],
    [t("Merit Position", "মেধাক্রম"), "#124"], [t("Pending CQ", "বাকি সিকিউ"), "2"],
  ];
  const recent = [["Physics Ch-1", "21/25"], ["Math Weekly", "26/30"], ["ICT Ch-2", "18/20"]];
  return (
    <>
      <PageTitle title={t("Welcome back, Rahim", "স্বাগতম, রহিম")} sub={t("Science Group · Dhaka Residential Model College", "বিজ্ঞান বিভাগ · ঢাকা রেসিডেনসিয়াল মডেল কলেজ")} />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(([l, v]) => (
            <div key={l} className={card}><div className="text-xs text-muted-foreground">{l}</div><div className="mt-1 font-display text-3xl font-bold text-primary">{v}</div></div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className={`${card} lg:col-span-2`}>
            <h2 className="font-semibold text-primary">{t("Upcoming Exams", "আসন্ন পরীক্ষা")}</h2>
            <ul className="mt-3 divide-y">
              {exams.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div><div className="font-medium">{lang === "bn" ? e.bn : e.en}</div><div className="text-xs text-muted-foreground">{e.type} · {e.date}</div></div>
                  <Link to={e.type === "MCQ" ? "/exam/mcq" : "/exam/cq"} search={{ s: e.subject }} className="font-semibold text-accent">{t("Start", "শুরু")} →</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className={card}>
            <h2 className="font-semibold text-primary">{t("Recent Results", "সাম্প্রতিক ফলাফল")}</h2>
            <ul className="mt-3 divide-y text-sm">
              {recent.map(([n, s]) => <li key={n} className="flex justify-between py-3"><span>{n}</span><span className="font-bold text-success">{s}</span></li>)}
            </ul>
            <Link to="/subjects" search={{ s: undefined }} className={`${btn} mt-4 w-full`}>{t("Take a New Exam", "নতুন পরীক্ষা দাও")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
