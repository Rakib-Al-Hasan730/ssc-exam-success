import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useLang } from "@/lib/i18n";
import { useAuth, RequireAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { subjectName } from "@/lib/data";
import { PageTitle, btn, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/dashboard")({
  head: () => meta("Student Dashboard", "Your exams, scores and progress at a glance."),
  component: () => <RequireAuth><Dashboard /></RequireAuth>,
});

function Dashboard() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const profile = user?.user_metadata ?? {};
  const studentName = String(profile.full_name ?? profile.name ?? "").trim();
  const group = String(profile.group ?? "").trim();
  const school = String(profile.school ?? profile.college ?? profile.institution ?? "").trim();
  const profileDetails = [group, school].filter(Boolean).join(" · ");

  const { data: attempts = [], isLoading, error } = useQuery({
    queryKey: ["student-attempts", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const [practice, live] = await Promise.all([
        supabase.from("exam_attempts").select("id, subject, correct, incorrect, unanswered, total, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }),
        supabase.from("live_exam_attempts").select("id, exam_id, correct, incorrect, unanswered, score, total, created_at").eq("user_id", user!.id).not("submitted_at", "is", null).order("created_at", { ascending: false }),
      ]);
      if (practice.error) throw practice.error;
      if (live.error) throw live.error;
      const examIds = (live.data ?? []).map(row => row.exam_id);
      const { data: exams, error: examError } = examIds.length
        ? await supabase.from("live_exams").select("id, title, subject").in("id", examIds)
        : { data: [], error: null };
      if (examError) throw examError;
      const examMap = new Map((exams ?? []).map(ex => [ex.id, ex] as const));
      return [
        ...(practice.data ?? []).map(row => ({ ...row, title: "", live: false, score: row.correct })),
        ...(live.data ?? []).map(row => ({ ...row, subject: examMap.get(row.exam_id)?.subject ?? "", title: examMap.get(row.exam_id)?.title ?? "Live Exam", live: true })),
      ].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const totalExams = attempts.length;
  const average = totalExams
    ? Math.round(attempts.reduce((sum, a) => sum + (a.total ? (Number(a.score) / Number(a.total)) * 100 : 0), 0) / totalExams)
    : 0;

  return (
    <>
      <PageTitle
        title={studentName ? t(`Welcome back, ${studentName}`, `স্বাগতম, ${studentName}`) : t("Welcome to your Dashboard", "তোমার ড্যাশবোর্ডে স্বাগতম")}
        sub={profileDetails || t("Your personal exam progress", "তোমার ব্যক্তিগত পরীক্ষার অগ্রগতি")}
      />
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <div className={card}>
            <div className="text-xs text-muted-foreground">{t("Exams Taken", "সম্পন্ন পরীক্ষা")}</div>
            <div className="mt-1 font-display text-3xl font-bold text-primary">{isLoading ? "…" : totalExams}</div>
          </div>
          <div className={card}>
            <div className="text-xs text-muted-foreground">{t("Average Score", "গড় নম্বর")}</div>
            <div className="mt-1 font-display text-3xl font-bold text-primary">{isLoading ? "…" : `${average}%`}</div>
          </div>
          <div className={card}>
            <div className="text-xs text-muted-foreground">{t("Account", "অ্যাকাউন্ট")}</div>
            <div className="mt-1 truncate text-sm font-semibold text-primary">{user?.phone ?? "—"}</div>
          </div>
        </div>

        <div className={card}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-primary">{t("Your Exam Results", "তোমার পরীক্ষার ফলাফল")}</h2>
            <Link to="/subjects" search={{ s: undefined }} className={btn}>{t("Take an Exam", "পরীক্ষা দাও")}</Link>
          </div>
          {isLoading ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("Loading your results…", "ফলাফল লোড হচ্ছে…")}</p>
          ) : error ? (
            <p className="mt-4 text-sm text-destructive">{t("Could not load results. Please refresh.", "ফলাফল আনা যায়নি। আবার চেষ্টা করো।")}</p>
          ) : attempts.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("You have not completed any MCQ exam yet. Your results will appear here after you submit an exam.", "তুমি এখনো কোনো MCQ পরীক্ষা দাওনি। পরীক্ষা জমা দিলে ফলাফল এখানে দেখা যাবে।")}</p>
          ) : (
            <div className="mt-3 divide-y">
              {attempts.map((a) => {
                const percent = a.total ? Math.round((Number(a.score) / Number(a.total)) * 100) : 0;
                return (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <div className="font-medium">{a.live ? a.title : subjectName(a.subject, lang)+" · Practice MCQ"}</div>
                      <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold text-primary">{a.live ? Number(a.score) : a.correct}/{a.total} ({percent}%)</span>
                      <Link to="/result" search={{ id: a.id, live: a.live }} className="font-semibold text-accent">{t("Details", "বিস্তারিত")} →</Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
