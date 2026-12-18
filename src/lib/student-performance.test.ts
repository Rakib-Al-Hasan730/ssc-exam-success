import { describe, expect, it } from "vitest";
import {
  buildScoreBreakdown,
  dedupePerformanceAttempts,
  filterAttemptsByRange,
  summarizePerformance,
  type PerformanceAttempt,
} from "./student-performance";

function attempt(overrides: Partial<PerformanceAttempt> = {}): PerformanceAttempt {
  return {
    id: "practice-1",
    category: "practice",
    title: "Practice MCQ",
    subject: "physics",
    chapterId: "chapter-1",
    chapterTitle: "Chapter One",
    date: "2026-12-10T10:00:00.000Z",
    score: 8,
    fullMarks: 10,
    grading: "graded",
    isPublished: false,
    report: { kind: "practice", attemptId: "practice-1", timed: false },
    ...overrides,
  };
}

describe("summarizePerformance", () => {
  it("uses weighted marks rather than an average of exam percentages", () => {
    const summary = summarizePerformance([
      attempt({ id: "small", score: 8, fullMarks: 10 }),
      attempt({ id: "large", score: 2, fullMarks: 30 }),
    ]);

    expect(summary.obtainedMarks).toBe(10);
    expect(summary.fullMarks).toBe(40);
    expect(summary.weightedPercentage).toBe(25);
    expect(summary.bestPercentage).toBe(80);
  });

  it("counts submitted pending model tests as completed but excludes their marks", () => {
    const summary = summarizePerformance([
      attempt({ id: "graded", score: 18, fullMarks: 20 }),
      attempt({
        id: "pending",
        category: "model",
        score: null,
        fullMarks: 50,
        grading: "pending",
        report: { kind: "model", eventId: "event-pending", batch: "girls" },
      }),
    ]);

    expect(summary.completedCount).toBe(2);
    expect(summary.gradedCount).toBe(1);
    expect(summary.pendingCount).toBe(1);
    expect(summary.obtainedMarks).toBe(18);
    expect(summary.fullMarks).toBe(20);
    expect(summary.weightedPercentage).toBe(90);
  });

  it("does not invent a percentage when no result has stored full marks", () => {
    const summary = summarizePerformance([attempt({ score: 4, fullMarks: null })]);
    expect(summary.obtainedMarks).toBe(0);
    expect(summary.fullMarks).toBe(0);
    expect(summary.weightedPercentage).toBeNull();
    expect(summary.bestPercentage).toBeNull();
  });
});

describe("dedupePerformanceAttempts", () => {
  it("keeps only the latest submitted attempt for each live exam", () => {
    const older = attempt({
      id: "live-old",
      category: "live",
      title: "Physics Live",
      date: "2026-12-01T10:00:00.000Z",
      report: { kind: "live", attemptId: "live-old", examId: "exam-1" },
    });
    const newer = attempt({
      id: "live-new",
      category: "live",
      title: "Physics Live",
      date: "2026-12-02T10:00:00.000Z",
      report: { kind: "live", attemptId: "live-new", examId: "exam-1" },
    });
    const otherExam = attempt({
      id: "live-other",
      category: "live",
      title: "Physics Live",
      date: "2026-12-03T10:00:00.000Z",
      report: { kind: "live", attemptId: "live-other", examId: "exam-2" },
    });

    const result = dedupePerformanceAttempts([older, newer, otherExam]);
    expect(result.map(item => item.id)).toEqual(["live-other", "live-new"]);
  });

  it("uses the latest graded model result and suppresses a newer pending duplicate", () => {
    const graded = attempt({
      id: "model-graded",
      category: "model",
      grading: "graded",
      date: "2026-12-01T10:00:00.000Z",
      report: { kind: "model", eventId: "event-1", batch: "girls" },
    });
    const pending = attempt({
      id: "model-pending",
      category: "model",
      grading: "pending",
      score: null,
      date: "2026-12-03T10:00:00.000Z",
      report: { kind: "model", eventId: "event-1", batch: "girls" },
    });
    const otherEvent = attempt({
      id: "model-other",
      category: "model",
      grading: "pending",
      score: null,
      date: "2026-12-02T10:00:00.000Z",
      report: { kind: "model", eventId: "event-2", batch: "boys" },
    });

    const result = dedupePerformanceAttempts([pending, otherEvent, graded]);
    expect(result.map(item => item.id)).toEqual(["model-other", "model-graded"]);
  });

  it("never merges separate practice attempts", () => {
    const result = dedupePerformanceAttempts([
      attempt({ id: "practice-1" }),
      attempt({ id: "practice-2", date: "2026-12-11T10:00:00.000Z" }),
    ]);
    expect(result).toHaveLength(2);
  });
});

describe("report filters and analysis", () => {
  it("filters attempts by the selected day range", () => {
    const now = new Date("2026-12-31T00:00:00.000Z");
    const attempts = [
      attempt({ id: "recent", date: "2026-12-02T00:00:00.000Z" }),
      attempt({ id: "old", date: "2026-11-01T00:00:00.000Z" }),
    ];
    expect(filterAttemptsByRange(attempts, "30", now).map(item => item.id)).toEqual(["recent"]);
    expect(filterAttemptsByRange(attempts, "all", now)).toHaveLength(2);
  });

  it("weights each subject by its stored marks", () => {
    const result = buildScoreBreakdown([
      attempt({ subject: "physics", score: 8, fullMarks: 10 }),
      attempt({ subject: "physics", score: 2, fullMarks: 30 }),
      attempt({ subject: "math", score: 10, fullMarks: 10 }),
    ], item => item.subject);

    expect(result.find(item => item.key === "physics")).toMatchObject({
      count: 2,
      obtainedMarks: 10,
      fullMarks: 40,
      percentage: 25,
    });
    expect(result[0]?.key).toBe("math");
  });

  it("ignores chapter analysis when no reliable chapter ID exists", () => {
    const result = buildScoreBreakdown([
      attempt({ chapterId: null }),
      attempt({ id: "known", chapterId: "chapter-real" }),
    ], item => item.chapterId);
    expect(result).toHaveLength(1);
    expect(result[0]?.key).toBe("chapter-real");
  });
});
