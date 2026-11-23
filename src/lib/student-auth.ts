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

// Shows only the last 3 digits, e.g. "01*******678", so full numbers are never displayed.
export function maskPhone(value: string): string {
  const d = value.replace(/[^0-9]/g, "");
  const local = d.startsWith("880") ? "0" + d.slice(3) : d;
  if (local.length < 6) return local ? "***" : "";
  return local.slice(0, 2) + "*".repeat(local.length - 5) + local.slice(-3);
}

// Display label for the signed-in account without leaking the phone or internal login id.
export function accountLabel(email: string | undefined): string {
  if (!email) return "";
  if (email.endsWith("@phone.ssc-exam-success.com")) return maskPhone(email.split("@")[0] ?? "");
  return email;
}
