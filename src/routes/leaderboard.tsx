import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Trophy } from "lucide-react";
import { useState } from "react";
import { RequireAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { PageTitle, meta } from "@/components/site-shell";
import { Leaderboard } from "./live-exams";

export const Route = createFileRoute("/leaderboard")({
  head: () => meta("Leaderboard", "Published live exam rankings and student scores."),
  component: () => <RequireAuth><LeaderboardPage /></RequireAuth>,
});

function LeaderboardPage() {
  const { t, lang } = useLang();
  const [selectedExamId, setSelectedExamId] = useState("");
  const { data: exams = [], isLoading, error } = useQuery({
    queryKey: ["published-leaderboard-exams"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("live_exams")
        .select("id,title,subject,ends_at,show_result")
        .eq("status", "published")
        .eq("show_result", true)
        .lte("ends_at", now)
        .order("ends_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const activeExamId = selectedExamId && exams.some(exam => exam.id === selectedExamId)
    ? selectedExamId
    : "";

  const number = (value: number) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US").format(value);

  return <>
    <PageTitle
      title={t("Student Leaderboard", "শিক্ষার্থী লিডারবোর্ড")}
      sub={t("See published rankings and scores from completed live exams.", "সম্পন্ন Live Exam-এর প্রকাশিত র‍্যাঙ্কিং ও নম্বর এখানে দেখো।")}
    />
    <main className="leaderboard-page mx-auto space-y-6 px-4 py-7 sm:px-6 lg:px-8">
      <section className="leaderboard-page-intro flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-white to-sky-50 p-4 sm:p-5 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><Trophy className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{t("Published exam results", "প্রকাশিত পরীক্ষার ফলাফল")}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t("Choose an exam to view its leaderboard.", "লিডারবোর্ড দেখতে একটি পরীক্ষা নির্বাচন করো।")}</p>
        </div>
        <span className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-indigo-200">{number(exams.length)} {t("published", "প্রকাশিত")}</span>
      </section>

      {isLoading ? <div role="status" aria-live="polite" aria-label={t("Loading leaderboard", "লিডারবোর্ড লোড হচ্ছে")} className="skeleton h-48 rounded-2xl" />
      : error ? <div className="error-state" role="alert">{error.message}</div>
      : exams.length ? <>
        <section className="leaderboard-exam-picker rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-700 dark:bg-slate-900">
          <label htmlFor="leaderboard-exam-select" className="mb-2 block text-sm font-extrabold text-slate-800 dark:text-slate-100">{t("Select examination", "পরীক্ষা নির্বাচন করো")}</label>
          <select
            id="leaderboard-exam-select"
            value={activeExamId}
            onChange={event => setSelectedExamId(event.target.value)}
            className="form-control-premium w-full max-w-full border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="">{t("Choose an exam", "একটি পরীক্ষা নির্বাচন করো")}</option>
            {exams.map(exam => <option key={exam.id} value={exam.id}>{exam.title} · {new Date(exam.ends_at).toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US")}</option>)}
          </select>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CalendarCheck className="h-4 w-4" />
            <span>{t("Exam completed", "পরীক্ষা সম্পন্ন হয়েছে")}</span>
          </div>
        </section>
        {activeExamId && <section className="leaderboard-results-panel min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
          <Leaderboard examId={activeExamId} />
        </section>}
      </> : <section role="status" className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
        <Trophy className="mx-auto h-10 w-10 text-slate-300" />
        <h2 className="mt-3 text-lg font-extrabold text-slate-800 dark:text-slate-100">{t("No published leaderboard yet", "এখনো কোনো লিডারবোর্ড প্রকাশিত হয়নি")}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("Published results will appear here after a live exam ends.", "Live Exam শেষ হওয়ার পর Admin ফলাফল প্রকাশ করলে এখানে দেখা যাবে।")}</p>
      </section>}
    </main>
  </>;
}
