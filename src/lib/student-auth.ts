export function normalizeBangladeshPhone(value: string): string {
  const digits = value.replace(/[\s()-]/g, "");
  if (/^01[3-9]\d{8}$/.test(digits)) return `+88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return `+${digits}`;
  if (/^\+8801[3-9]\d{8}$/.test(digits)) return digits;
  throw new Error("Invalid Bangladesh mobile number");
}
