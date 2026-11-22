export function normalizeBangladeshPhone(value: string): string {
  // Accept 018..., 88018..., or +88018... and normalize to +88018...
  const digits = value.replace(/[^0-9+]/g, "");
  if (/^01[3-9][0-9]{8}$/.test(digits)) return "+88" + digits;
  if (/^8801[3-9][0-9]{8}$/.test(digits)) return "+" + digits;
  if (/^\+8801[3-9][0-9]{8}$/.test(digits)) return digits;
  throw new Error("Invalid Bangladesh mobile number");
}

// Internal Auth identifier; students only use their phone number in the UI.
export function phoneToAuthEmail(phone: string): string {
  return phone.replace(/[^0-9]/g, "") + "@phone.ssc-exam-success.com";
}
