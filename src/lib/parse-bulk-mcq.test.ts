import { describe, expect, it } from "vitest";
import { parseBulkMcq } from "./parse-bulk-mcq";

describe("parseBulkMcq", () => {
  it("keeps Explanation separate from the final option and preserves multiline text", () => {
    const [question] = parseBulkMcq(`1. Which statement is correct?
A) First option
B) Second option
C) Third option
D) Fourth option
Answer: D
Explanation: The fourth option is correct.
This is the second explanation line.`);

    expect(question).toMatchObject({
      question: "Which statement is correct?",
      options: ["First option", "Second option", "Third option", "Fourth option"],
      correct: 3,
      explanation: "The fourth option is correct. This is the second explanation line.",
    });
    expect(question?.error).toBeUndefined();
  });

  it("supports Bengali option labels and answer tokens", () => {
    const [question] = parseBulkMcq(`1. সঠিক উত্তর কোনটি?
ক) প্রথম
খ) দ্বিতীয়
গ) তৃতীয়
ঘ) চতুর্থ
উত্তর: গ
ব্যাখ্যা: তৃতীয় উত্তরটি সঠিক।`);

    expect(question).toMatchObject({
      options: ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ"],
      correct: 2,
      explanation: "তৃতীয় উত্তরটি সঠিক।",
    });
  });

  it("preserves wrapped option text and supports questions without explanations", () => {
    const [question] = parseBulkMcq(`1. Pick the right answer
A) A long option
continued on another line
B) Option B
C) Option C
D) Option D
Answer: A`);

    expect(question).toMatchObject({
      options: ["A long option continued on another line", "Option B", "Option C", "Option D"],
      correct: 0,
    });
    expect(question?.explanation).toBeUndefined();
  });
});
