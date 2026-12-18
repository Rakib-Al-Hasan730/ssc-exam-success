import { useQuery } from "@tanstack/react-query";
import { loadCentralMerit, loadStudentPerformance } from "@/lib/student-performance";

export function useStudentPerformance(userId: string | undefined) {
  return useQuery({
    queryKey: ["student-performance", userId],
    enabled: !!userId,
    queryFn: () => loadStudentPerformance(userId!),
    staleTime: 30_000,
  });
}

export function useCentralMerit(userId: string | undefined) {
  return useQuery({
    queryKey: ["central-merit-leaderboard"],
    enabled: !!userId,
    queryFn: loadCentralMerit,
    staleTime: 30_000,
  });
}
