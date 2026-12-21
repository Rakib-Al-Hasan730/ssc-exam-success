import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth } from "@/hooks/use-auth";
import { meta } from "@/components/site-shell";
import { AdminLiveExams } from "./admin-live-exams";

export const Route = createFileRoute("/admin-khata-mulayon")({
  head: () => meta("খাতা মূল্যায়ন কেন্দ্র", "Review student answer sheets and publish verified results."),
  component: () => <RequireAuth admin><AdminLiveExams mode="grading" /></RequireAuth>,
});
