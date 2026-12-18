import { createFileRoute } from "@tanstack/react-router";
import { OverallPerformancePage } from "@/components/student-performance";
import { RequireAuth } from "@/hooks/use-auth";
import { meta } from "@/components/site-shell";
import type { PerformanceRange } from "@/lib/student-performance";

function parseRange(value: unknown): PerformanceRange {
  return value === "30" || value === "90" || value === "365" ? value : "all";
}

export const Route = createFileRoute("/results/overall")({
  validateSearch: (search: Record<string, unknown>): { range: PerformanceRange } => ({ range: parseRange(search["range"]) }),
  head: () => meta("Overall Performance & Analysis", "Weighted totals, subject analysis, chapter insights and chronological progress from your own results."),
  component: () => <RequireAuth><OverallPerformanceRoute /></RequireAuth>,
});

function OverallPerformanceRoute() {
  const { range } = Route.useSearch();
  return <OverallPerformancePage range={range} />;
}
