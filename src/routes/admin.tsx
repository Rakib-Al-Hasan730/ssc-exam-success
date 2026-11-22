import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";
import { exams } from "@/lib/data";
import { PageTitle, btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin Dashboard", "Manage students, exams and CQ evaluations."),
  component: () => <RequireAuth admin><Admin /></RequireAuth>,
});

function Admin() {
  const { t, lang } = useLang();
  const stats = [[t("Students", "শিক্ষার্থী"), "2,431"], [t("Active Exams", "চলমান পরীক্ষা"), "14"], [t("Submissions Today", "আজকের জমা"), "386"], [t("CQ to Check", "মূল্যায়ন বাকি"), "47"]];
  const subs = [["Rahim Uddin", "Chemistry CQ"], ["Nusrat Jahan", "Bangla CQ"], ["Tanvir Ahmed", "Chemistry CQ"]];
  return (
    <>
      <PageTitle title={t("Admin Dashboard", "অ্যাডমিন ড্যাশবোর্ড")} sub={t("Overview of the portal", "পোর্টালের সারসংক্ষেপ")} />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(([l, v]) => <div key={l} className={card}><div className="text-xs text-muted-foreground">{l}</div><div className="mt-1 font-display text-3xl font-bold text-primary">{v}</div></div>)}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className={`${card} overflow-x-auto lg:col-span-2`}>
            <div className="flex items-center justify-between"><h2 className="font-semibold text-primary">{t("Exams", "পরীক্ষাসমূহ")}</h2><button disabled title="Available after backend setup" className={`${btn} cursor-not-allowed opacity-60`}>+ {t("New Exam", "নতুন পরীক্ষা")}</button></div>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">{t("Title", "শিরোনাম")}</th><th>{t("Type", "ধরন")}</th><th>{t("Date", "তারিখ")}</th><th>{t("Status", "অবস্থা")}</th></tr></thead>
              <tbody className="divide-y">
                {exams.map((e) => <tr key={e.id}><td className="py-3 pr-2">{lang === "bn" ? e.bn : e.en}</td><td>{e.type}</td><td className="whitespace-nowrap">{e.date}</td><td><span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-primary">{t("Scheduled", "নির্ধারিত")}</span></td></tr>)}
              </tbody>
            </table>
          </div>
          <div className={card}>
            <h2 className="font-semibold text-primary">{t("CQ Submissions", "সিকিউ জমা")}</h2>
            <ul className="mt-3 divide-y text-sm">
              {subs.map(([n, e]) => <li key={n} className="flex items-center justify-between py-3"><div><div className="font-medium">{n}</div><div className="text-xs text-muted-foreground">{e}</div></div><button disabled title="Available after backend setup" className="cursor-not-allowed text-xs font-semibold text-accent opacity-60">{t("Evaluate", "মূল্যায়ন")}</button></li>)}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
