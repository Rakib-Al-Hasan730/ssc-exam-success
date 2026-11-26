export type RoutineMcqQuestion = {
  id: string;
  question: string;
  options: string[];
  position?: number;
  points?: number;
};

export type RoutineMcqEvent = {
  stage: number;
  duration_minutes: number;
  subject_bn: string;
  total_marks: number | null;
};

export type RoutineMcqLink = { question_id: string; position: number };

export function buildRoutineMcqPaper(
  event: RoutineMcqEvent,
  links: RoutineMcqLink[],
  rows: RoutineMcqQuestion[],
) {
  const ids = links.map((link) => link.question_id);
  if (event.stage === 2 && event.total_marks !== null && ids.length !== event.total_marks) {
    throw new Error(`এই Booster-এর পূর্ণ নম্বর ${event.total_marks}; ঠিক ${event.total_marks}টি MCQ যুক্ত করতে হবে।`);
  }
  if (ids.length === 0) {
    throw new Error("এই MCQ Booster Test-এর সঙ্গে Admin এখনো প্রশ্ন যুক্ত করেনি।");
  }

  const rowById = new Map(rows.map((row) => [row.id, row]));
  const questions = ids.map((id) => rowById.get(id));
  if (questions.some((question) => !question)) {
    throw new Error("Routine Test-এর এক বা একাধিক MCQ পাওয়া যায়নি। Admin-কে প্রশ্নগুলো পরীক্ষা করতে বলো।");
  }

  return {
    questions: questions as RoutineMcqQuestion[],
    chapterTitle: event.subject_bn,
    durationSeconds: event.stage === 2 ? event.duration_minutes * 60 : undefined,
  };
}
