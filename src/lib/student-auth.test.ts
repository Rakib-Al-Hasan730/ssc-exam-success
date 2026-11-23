import { describe, expect, it } from "vitest";
import { normalizeBangladeshPhone, phoneToAuthEmail } from "./student-auth";

describe("normalizeBangladeshPhone", () => {
  it.each([
    ["01712345678", "+8801712345678"],
    ["8801712345678", "+8801712345678"],
    ["+8801712345678", "+8801712345678"],
    ["01712-345678", "+8801712345678"],
    ["+880 1712 345678", "+8801712345678"],
  ])("normalizes %s to %s", (input, expected) => {
    expect(normalizeBangladeshPhone(input)).toBe(expected);
  });

  it.each([
    "0171234567",
    "01212345678",
    "017123456789",
    "880171234567",
    "+88017123456789",
    "abc",
    "",
  ])("rejects invalid number %s", (input) => {
    expect(() => normalizeBangladeshPhone(input)).toThrow("Invalid Bangladesh mobile number");
  });
});

describe("phoneToAuthEmail", () => {
  it("creates the internal auth identifier without changing the phone UI", () => {
    expect(phoneToAuthEmail("+8801712345678")).toBe("8801712345678@phone.ssc-exam-success.com");
  });
});

import { maskPhone, accountLabel } from "./student-auth";
describe("maskPhone", () => {
  it("hides all but the last 3 digits", () => {
    expect(maskPhone("+8801712345678")).toBe("01******678");
    expect(maskPhone("01712345678")).toBe("01******678");
  });
  it("masks the internal phone login id", () => {
    expect(accountLabel("8801712345678@phone.ssc-exam-success.com")).toBe("01******678");
  });
});
