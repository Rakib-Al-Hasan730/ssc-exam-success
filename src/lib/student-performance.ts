import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const db = supabase as unknown as SupabaseClient;
const PAGE_SIZE = 500;
const ID_CHUNK_SIZE = 100;

export type PerformanceCategory = "practice" | "live" | "model";
export type PerformanceRange = "all" | "30" | "90" | "365";
export type ReportTarget =
  | { kind: "practice"; attemptId: string; timed: boolean }
  | { kind: "live"; attemptId: string; examId: string }
  | { kind: "model"; eventId: string; batch: "girls" | "boys" };

export type PerformanceAttempt = {
  id: string;
  category: PerformanceCategory;
  title: string;
  subject: string;
  chapterId: string | null;
  chapterTitle: string | null;
  date: string;
  score: number | null;
  fullMarks: number | null;
  grading: "graded" | "pending";
  isPublished: boolean;
  report: ReportTarget;
};

export type PerformanceSummary = {
  completedCount: number;
  gradedCount: number;
  pendingCount: number;
  obtainedMarks: number;
  fullMarks: number;
  weightedPercentage: number | null;
  bestPercentage: number | null;
};

export type ScoreBreakdown = {
  key: string;
  count: number;
  obtainedMarks: number;
  fullMarks: number;
  percentage: number;
};

export type CentralMeritEntry = {
  rank: number;
  student_name: string;
  obtained_marks: number;
  full_marks: number;
  exam_count: number;
  percentage: number;
  is_me: boolean;
};

type PracticeRow = {
  id: string;
  subject: string;
  chapter_id: string | null;
  correct: number;
  total: number;
  created_at: string;
  attempt_type: string;
};

type LiveAttemptRow = {
  id: string;
  exam_id: string;
  score: number;
  total: number;
  started_at: string;
  submitted_at: string | null;
};

type LiveExamRow = {
  id: string;
  title: string;
  subject: string;
  routine_event_id: string | null;
  show_result: boolean;
  ends_at: string;
};

type RoutineAttemptRow = {
  id: string;
  routine_event_id: string;
  batch: string | null;
  total_score: number | null;
  status: string;
  started_at: string;
  submitted_at: string | null;
  created_at: string;
};

type RoutineEventRow = {
  id: string;
  subject: string;
  subject_bn: string;
  stage: number;
  sequence_no: number;
  total_marks: number | null;
  status: string;
  set_label?: string | null;
  set_no?: number | null;
};

async function collectPages<T>(readPage: (from: number, to: number) => Promise<T[]>): Promise<T[]> {
  const rows: T[] = [];
  let from = 0;
  while (true) {
    const page = await readPage(from, from + PAGE_SIZE - 1);
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
    from += page.length;
  }
}

function chunks(values: string[]): string[][] {
  const output: string[][] = [];
  for (let index = 0; index < values.length; index += ID_CHUNK_SIZE) {
    output.push(values.slice(index, index + ID_CHUNK_SIZE));
  }
  return output;
}

async function loadPractice(userId: string): Promise<PracticeRow[]> {
  return collectPages(async (from, to) => {
    const { data, error } = await supabase.from("exam_attempts")
      .select("id,subject,chapter_id,correct,total,created_at,attempt_type")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (error) throw error;
    return (data ?? []) as PracticeRow[];
  });
}

async function loadLiveAttempts(userId: string): Promise<LiveAttemptRow[]> {
  return collectPages(async (from, to) => {
    const { data, error } = await supabase.from("live_exam_attempts")
      .select("id,exam_id,score,total,started_at,submitted_at")
      .eq("user_id", userId)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (error) throw error;
    return (data ?? []) as LiveAttemptRow[];
  });
}

async function loadRoutineAttempts(userId: string): Promise<RoutineAttemptRow[]> {
  return collectPages(async (from, to) => {
    const { data, error } = await db.from("routine_exam_attempts")
      .select("id,routine_event_id,batch,total_score,status,started_at,submitted_at,created_at")
      .eq("user_id", userId)
      .in("status", ["submitted", "graded"])
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);
    if (error) throw error;
    return (data ?? []) as RoutineAttemptRow[];
  });
}

export function percentageFor(attempt: Pick<PerformanceAttempt, "score" | "fullMarks">): number | null {
  if (attempt.score === null || attempt.fullMarks === null || attempt.fullMarks <= 0) return null;
  return (attempt.score / attempt.fullMarks) * 100;
}

export function dedupePerformanceAttempts(attempts: PerformanceAttempt[]): PerformanceAttempt[] {
  const sorted = [...attempts].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const modelKeysWithGrades = new Set(
    sorted.filter(attempt => attempt.category === "model" && attempt.grading === "graded")
      .map(attempt => attempt.report.kind === "model" ? attempt.report.eventId : attempt.id),
  );
  const seenLiveExams = new Set<string>();
  const seenModelEvents = new Set<string>();
  const output: PerformanceAttempt[] = [];

  for (const attempt of sorted) {
    if (attempt.category === "practice") {
      output.push(attempt);
      continue;
    }
    if (attempt.report.kind === "live") {
      const examId = attempt.report.examId;
      if (seenLiveExams.has(examId)) continue;
      seenLiveExams.add(examId);
      output.push(attempt);
      continue;
    }
    if (attempt.report.kind === "model") {
      const eventId = attempt.report.eventId;
      if (seenModelEvents.has(eventId)) continue;
      if (attempt.grading === "pending" && modelKeysWithGrades.has(eventId)) continue;
      seenModelEvents.add(eventId);
      output.push(attempt);
    }
  }
  return output.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function summarizePerformance(attempts: PerformanceAttempt[]): PerformanceSummary {
  const scored = attempts.filter(attempt => percentageFor(attempt) !== null);
  const obtainedMarks = scored.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0);
  const fullMarks = scored.reduce((sum, attempt) => sum + (attempt.fullMarks ?? 0), 0);
  const percentages = scored.map(attempt => percentageFor(attempt)).filter((value): value is number => value !== null);
  return {
    completedCount: attempts.length,
    gradedCount: attempts.filter(attempt => attempt.grading === "graded").length,
    pendingCount: attempts.filter(attempt => attempt.grading === "pending").length,
    obtainedMarks,
    fullMarks,
    weightedPercentage: fullMarks > 0 ? (obtainedMarks / fullMarks) * 100 : null,
    bestPercentage: percentages.length ? Math.max(...percentages) : null,
  };
}

export function filterAttemptsByRange(attempts: PerformanceAttempt[], range: PerformanceRange, now = new Date()): PerformanceAttempt[] {
  if (range === "all") return attempts;
  const days = Number(range);
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  return attempts.filter(attempt => new Date(attempt.date).getTime() >= cutoff);
}

export function buildScoreBreakdown(
  attempts: PerformanceAttempt[],
  keyFor: (attempt: PerformanceAttempt) => string | null,
): ScoreBreakdown[] {
  const groups = new Map<string, { count: number; obtainedMarks: number; fullMarks: number }>();
  for (const attempt of attempts) {
    if (percentageFor(attempt) === null) continue;
    const key = keyFor(attempt);
    if (!key) continue;
    const group = groups.get(key) ?? { count: 0, obtainedMarks: 0, fullMarks: 0 };
    group.count += 1;
    group.obtainedMarks += attempt.score ?? 0;
    group.fullMarks += attempt.fullMarks ?? 0;
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, group]) => ({
    key,
    ...group,
    percentage: group.fullMarks > 0 ? (group.obtainedMarks / group.fullMarks) * 100 : 0,
  })).sort((a, b) => b.percentage - a.percentage || a.key.localeCompare(b.key));
}

export async function loadStudentPerformance(userId: string): Promise<PerformanceAttempt[]> {
  const [practiceRows, liveRows, routineRows] = await Promise.all([
    loadPractice(userId),
    loadLiveAttempts(userId),
    loadRoutineAttempts(userId),
  ]);

  const liveExamIds = [...new Set(liveRows.map(row => row.exam_id))];
  const liveExams: LiveExamRow[] = [];
  for (const ids of chunks(liveExamIds)) {
    const { data, error } = await db.from("live_exams")
      .select("id,title,subject,routine_event_id,show_result,ends_at").in("id", ids);
    if (error) throw error;
    liveExams.push(...((data ?? []) as LiveExamRow[]));
  }
  const liveExamMap = new Map(liveExams.map(exam => [exam.id, exam] as const));

  const eventIds = [...new Set(routineRows.map(row => row.routine_event_id))];
  const routineEvents: RoutineEventRow[] = [];
  for (const ids of chunks(eventIds)) {
    const { data, error } = await db.from("routine_events")
      .select("id,subject,subject_bn,stage,sequence_no,total_marks,status,set_label,set_no").in("id", ids);
    if (error) throw error;
    routineEvents.push(...((data ?? []) as RoutineEventRow[]));
  }
  const eventMap = new Map(routineEvents.map(event => [event.id, event] as const));

  const chapterIds = [...new Set(practiceRows.map(row => row.chapter_id).filter((id): id is string => !!id))];
  const chapterMap = new Map<string, { title: string; title_bn: string }>();
  for (const ids of chunks(chapterIds)) {
    const { data, error } = await supabase.from("chapters").select("id,title,title_bn").in("id", ids);
    if (error) throw error;
    for (const chapter of data ?? []) chapterMap.set(chapter.id, { title: chapter.title, title_bn: chapter.title_bn });
  }

  const practice: PerformanceAttempt[] = practiceRows.map(row => ({
    id: row.id,
    category: "practice",
    title: row.attempt_type === "timed" ? "Timed Practice MCQ" : "Practice MCQ",
    subject: row.subject,
    chapterId: row.chapter_id,
    chapterTitle: row.chapter_id ? chapterMap.get(row.chapter_id)?.title_bn ?? chapterMap.get(row.chapter_id)?.title ?? null : null,
    date: row.created_at,
    score: Number(row.correct),
    fullMarks: Number(row.total) > 0 ? Number(row.total) : null,
    grading: "graded",
    isPublished: false,
    report: { kind: "practice", attemptId: row.id, timed: row.attempt_type === "timed" },
  }));

  // Routine-linked schedules are represented by routine_exam_attempts below, never twice.
  const live: PerformanceAttempt[] = liveRows.flatMap(row => {
    const exam = liveExamMap.get(row.exam_id);
    if (exam?.routine_event_id) return [];
    return [{
      id: row.id,
      category: "live" as const,
      title: exam?.title ?? "Live Exam",
      subject: exam?.subject ?? "",
      chapterId: null,
      chapterTitle: null,
      date: row.submitted_at ?? row.started_at,
      score: Number(row.score),
      fullMarks: Number(row.total) > 0 ? Number(row.total) : null,
      grading: "graded" as const,
      isPublished: !!exam?.show_result && new Date(exam.ends_at).getTime() <= Date.now(),
      report: { kind: "live" as const, attemptId: row.id, examId: row.exam_id },
    }];
  });

  const model: PerformanceAttempt[] = routineRows.map(row => {
    const event = eventMap.get(row.routine_event_id);
    const graded = row.status === "graded" && row.total_score !== null;
    const setLabel = event?.set_label || (event?.set_no ? `Set ${event.set_no}` : "");
    return {
      id: row.id,
      category: "model",
      title: event ? `${event.subject_bn} · Step ${event.stage} · Test ${event.sequence_no}${setLabel ? ` · ${setLabel}` : ""}` : "Model Test",
      subject: event?.subject ?? event?.subject_bn ?? "",
      chapterId: null,
      chapterTitle: null,
      date: row.submitted_at ?? row.created_at ?? row.started_at,
      score: graded ? Number(row.total_score) : null,
      fullMarks: Number(event?.total_marks) > 0 ? Number(event!.total_marks) : null,
      grading: graded ? "graded" : "pending",
      isPublished: graded && event?.status === "published",
      report: { kind: "model", eventId: row.routine_event_id, batch: row.batch === "boys" ? "boys" : "girls" },
    };
  });

  return dedupePerformanceAttempts([...practice, ...live, ...model]);
}

export async function loadCentralMerit(): Promise<CentralMeritEntry[]> {
  const { data, error } = await db.rpc("get_central_merit_leaderboard");
  if (error) throw error;
  return (data ?? []) as CentralMeritEntry[];
}
