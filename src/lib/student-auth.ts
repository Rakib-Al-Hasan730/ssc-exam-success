export function studentLoginEmail(studentId: string): string {
  const normalized = studentId.trim().toLowerCase();
  return `student-${normalized}@login.ssc-exam-portal.invalid`;
}

// Supabase requires passwords to be at least 6 characters and may reject common PINs.
// Keep the student-facing PIN numeric (5–10 digits) and derive a compliant internal password.
export function studentAuthPassword(pin: string): string {
  return `SSC-Portal!Student-${pin}-Access#2026`;
}
