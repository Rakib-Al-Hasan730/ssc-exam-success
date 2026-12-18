import { createFileRoute } from "@tanstack/react-router";
import { CategoryReportPage } from "@/components/student-performance";
import { RequireAuth } from "@/hooks/use-auth";
import { meta } from "@/components/site-shell";

export const Route = createFileRoute("/results/model-test")({
  head: () => meta("Model Test Reports", "Your graded model tests, pending evaluations and detailed answer reviews."),
  component: () => <RequireAuth><CategoryReportPage category="model" /></RequireAuth>,
});
