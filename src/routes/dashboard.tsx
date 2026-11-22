import { createFileRoute, Link } from "@tanstack/react-router";
import { useLang } from "@/lib/i18n";
import { exams } from "@/lib/data";
import { useAuth } from "@/hooks/use-auth";
import { PageTitle, btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Student Dashboard", "Your exams, scores and progress at a glance."),
  component: Dashboard,
});

function Dashboard() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const profile = user?.user_metadata ?? {};
  const studentName = String(profile.full_name ?? profile.name ?? "").trim();
  const group = String(profile.group ?? "").trim();
  const college = String(profile.college ?? profile.institution ?? "").trim();
  const profileDetails = [group, college].filter(Boolean).join(" · ");

  return (
    <>
      <PageTitle
        title={studentName ? t(`Welcome back, ${studentName}`, `স্বাগতম, ${studentName}`) : t("Welcome to your Dashboard", "তোমার ড্যাশবোর্ডে স্বাগতম")}
        sub={profileDetails || t("Your exam progress will appear here.", "তোমার পরীক্ষার অগ্রগতি এখানে দেখা যাবে।")}
      />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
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
            <p className="mt-3 text-sm text-muted-foreground">{t("No exam results yet. Complete an exam to see your results here.", "এখনো কোনো পরীক্ষার ফলাফল নেই। পরীক্ষা সম্পন্ন করলে এখানে দেখা যাবে।")}</p>
            <Link to="/subjects" search={{ s: undefined }} className={`${btn} mt-4 w-full`}>{t("Take a New Exam", "নতুন পরীক্ষা দাও")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
