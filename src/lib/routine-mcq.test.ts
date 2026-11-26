import { describe, expect, it } from "vitest";
import { buildRoutineMcqPaper } from "./routine-mcq";

const event = { stage: 2, duration_minutes: 45, subject_bn: "পদার্থবিজ্ঞান", total_marks: 2 };
const links = [
  { question_id: "q-2", position: 0 },
  { question_id: "q-1", position: 1 },
];
const rows = [
  { id: "q-1", question: "দ্বিতীয় প্রশ্ন", options: ["ক", "খ"] },
  { id: "q-2", question: "প্রথম প্রশ্ন", options: ["ক", "খ"] },
];

describe("routine-linked MCQ paper", () => {
  it("preserves admin question order and the 45-minute Booster duration", () => {
    const paper = buildRoutineMcqPaper(event, links, rows);
    expect(paper.questions.map((question) => question.id)).toEqual(["q-2", "q-1"]);
    expect(paper.durationSeconds).toBe(45 * 60);
    expect(paper.chapterTitle).toBe("পদার্থবিজ্ঞান");
  });

  it("does not silently submit an incomplete linked question set", () => {
    expect(() => buildRoutineMcqPaper(event, links, [rows[0]!])).toThrow("এক বা একাধিক MCQ পাওয়া যায়নি");
  });

  it("rejects an empty Booster paper", () => {
    expect(() => buildRoutineMcqPaper(event, [], rows)).toThrow("প্রশ্ন যুক্ত করেনি");
  });

  it("requires the Booster question count to match its configured total marks", () => {
    expect(() => buildRoutineMcqPaper({ ...event, total_marks: 50 }, links, rows)).toThrow("ঠিক 50টি MCQ যুক্ত করতে হবে");
  });

  it("does not assign the Booster timer to non-Booster routine stages", () => {
    const paper = buildRoutineMcqPaper({ ...event, stage: 1 }, links, rows);
    expect(paper.durationSeconds).toBeUndefined();
  });
});
