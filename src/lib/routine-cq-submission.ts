export type RoutineCqContentInput = {
  questionIds: string[];
  savedAnswers: Record<string, Record<string, string>>;
  currentAnswers: Record<string, Record<string, string>>;
  persistedFileSubmissionIds: Set<string>;
  pendingFiles: Record<string, File[]>;
  submissionIdsByQuestion: Record<string, string>;
};

export function hasRoutineCqContent(input: RoutineCqContentInput): boolean {
  return input.questionIds.some((questionId) => {
    const answers = {
      ...(input.savedAnswers[questionId] ?? {}),
      ...(input.currentAnswers[questionId] ?? {}),
    };
    const hasTypedAnswer = Object.values(answers).some(
      (value) => String(value).trim().length > 0,
    );
    const submissionId = input.submissionIdsByQuestion[questionId];
    const hasSavedFile = !!submissionId && input.persistedFileSubmissionIds.has(submissionId);
    const hasPendingFile = (input.pendingFiles[questionId]?.length ?? 0) > 0;
    return hasTypedAnswer || hasSavedFile || hasPendingFile;
  });
}
