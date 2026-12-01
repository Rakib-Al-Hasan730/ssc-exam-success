export function removeUploadedFiles<T>(pendingFiles: readonly T[], uploadedFiles: readonly T[]): T[] {
  if (!uploadedFiles.length) return [...pendingFiles];
  const uploaded = new Set(uploadedFiles);
  return pendingFiles.filter(file => !uploaded.has(file));
}

export async function rollbackRoutineExamUpload(
  removeObject: () => Promise<{ error: Error | null }>,
  metadataError: Error,
): Promise<never> {
  const { error: cleanupError } = await removeObject();
  if (cleanupError) {
    throw new Error(
      "ফাইলের তথ্য সংরক্ষণ হয়নি এবং অস্থায়ী উত্তরপত্র Storage থেকে পরিষ্কার করা যায়নি। " +
      "মূল সমস্যা: " + metadataError.message + "। Cleanup সমস্যা: " + cleanupError.message,
    );
  }
  throw metadataError;
}

export function getRoutineExamFileLabel(
  section: "cq" | "short",
  questionIndex: number,
  questionId: string | null,
): string {
  if (section === "cq") return questionIndex >= 0 ? "CQ " + (questionIndex + 1) : "CQ · not selected";
  if (questionIndex >= 0) return "SQ " + (questionIndex + 1);
  return questionId ? "SQ · not selected" : "Short answer sheet (legacy)";
}
