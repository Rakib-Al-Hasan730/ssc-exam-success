export function studentLoginEmail(studentId: string): string {
  const normalized = studentId.trim().toLowerCase();
  return `student-${normalized}@login.ssc-exam-portal.invalid`;
}
