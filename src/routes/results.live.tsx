import { createFileRoute } from "@tanstack/react-router";
import { CategoryReportPage } from "@/components/student-performance";
import { RequireAuth } from "@/hooks/use-auth";
import { meta } from "@/components/site-shell";

export const Route = createFileRoute("/results/live")({
  head: () => meta("Live Exam Reports", "Your submitted live-exam scores, publication status and answer reviews."),
  component: () => <RequireAuth><CategoryReportPage category="live" /></RequireAuth>,
});
