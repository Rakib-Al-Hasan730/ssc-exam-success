import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useLang } from "@/lib/i18n";
import { RequireAuth } from "@/hooks/use-auth";
import { PageTitle, card, meta } from "@/components/site-shell";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin Dashboard", "Live overview of students, questions, attempts and CQ submissions."),
  component: () => <RequireAuth admin><Admin /></RequireAuth>,
});

function Admin() {
  const { t } = useLang();
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [students, mcq, cq, attempts, submissions] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "student"),
        supabase.from("mcq_questions").select("id", { count: "exact", head: true }),
        supabase.from("cq_questions").select("id", { count: "exact", head: true }),
        supabase.from("exam_attempts").select("id", { count: "exact", head: true }),
        supabase.from("cq_submissions").select("id, subject, user_id, file_paths, created_at").order("created_at", { ascending: false }).limit(30),
      ]);
      const failure = students.error ?? mcq.error ?? cq.error ?? attempts.error ?? submissions.error;
      if (failure) throw failure;
      return {
        students: students.count ?? 0,
        mcq: mcq.count ?? 0,
        cq: cq.count ?? 0,
        attempts: attempts.count ?? 0,
        submissions: submissions.data ?? [],
      };
    },
  });

  const stats = [
    [t("Students", "শিক্ষার্থী"), data?.students],
    [t("MCQ Questions", "MCQ প্রশ্ন"), data?.mcq],
    [t("CQ Questions", "CQ প্রশ্ন"), data?.cq],
    [t("Exam Attempts", "পরীক্ষার সংখ্যা"), data?.attempts],
  ] as const;

  return (
    <>
      <PageTitle title={t("Admin Dashboard", "অ্যাডমিন ড্যাশবোর্ড")} sub={t("Live information from the portal database", "পোর্টালের ডেটাবেজ থেকে সরাসরি তথ্য")} />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        {error && <p className="rounded-md border border-destructive p-3 text-sm text-destructive">{t("Could not load admin data. Check database permissions and try again.", "অ্যাডমিন তথ্য আনা যায়নি। Database permission পরীক্ষা করে আবার চেষ্টা করো।")}</p>}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className={card}>
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="mt-1 font-display text-3xl font-bold text-primary">{isLoading ? "…" : value ?? "—"}</div>
            </div>
          ))}
        </div>
        <div className={card}>
          <h2 className="font-semibold text-primary">{t("Recent CQ Submissions", "সাম্প্রতিক CQ জমা")}</h2>
          {isLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">{t("Loading submissions…", "জমা করা উত্তর লোড হচ্ছে…")}</p>
          ) : !data?.submissions.length ? (
            <p className="mt-3 text-sm text-muted-foreground">{t("No CQ submissions have been received.", "এখনো কোনো CQ উত্তর জমা পড়েনি।")}</p>
          ) : (
            <div className="mt-3 divide-y">
              {data.submissions.map((submission) => (
                <div key={submission.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="font-medium">{submission.subject.toUpperCase()} · {t("Student", "শিক্ষার্থী")}</div>
                    <div className="break-all text-xs text-muted-foreground">{submission.user_id}</div>
                    <div className="text-xs text-muted-foreground">{new Date(submission.created_at).toLocaleString()}</div>
                  </div>
                  <span className="text-xs text-muted-foreground">{submission.file_paths.length} {t("file(s)", "টি ফাইল")}</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">{t("CQ marking is not enabled yet because the current database does not store evaluation marks or status.", "বর্তমান ডেটাবেজে মূল্যায়নের নম্বর ও status রাখার ব্যবস্থা নেই, তাই CQ মূল্যায়ন এখনো চালু নয়।")}</p>
        </div>
      </div>
    </>
  );
}
