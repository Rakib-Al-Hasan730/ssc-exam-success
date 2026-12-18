import { createFileRoute } from "@tanstack/react-router";
import { CategoryReportPage } from "@/components/student-performance";
import { RequireAuth } from "@/hooks/use-auth";
import { meta } from "@/components/site-shell";

export const Route = createFileRoute("/results/practice")({
  head: () => meta("Practice Exam Reports", "Your saved practice scores and question-by-question answer reviews."),
  component: () => <RequireAuth><CategoryReportPage category="practice" /></RequireAuth>,
});
