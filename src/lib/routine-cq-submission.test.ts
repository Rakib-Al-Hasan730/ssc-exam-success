import { describe, expect, it } from "vitest";
import { hasRoutineCqContent } from "./routine-cq-submission";

const base = {
  questionIds: ["cq-1"],
  savedAnswers: {},
  currentAnswers: {},
  persistedFileSubmissionIds: new Set<string>(),
  pendingFiles: {},
  submissionIdsByQuestion: {},
};

describe("routine CQ final-submit content validation", () => {
  it("accepts an already-saved typed answer", () => {
    expect(hasRoutineCqContent({ ...base, savedAnswers: { "cq-1": { ক: "উত্তর" } } })).toBe(true);
  });
  it("accepts a newly typed answer", () => {
    expect(hasRoutineCqContent({ ...base, currentAnswers: { "cq-1": { খ: "উত্তর" } } })).toBe(true);
  });
  it("accepts an attachment saved in an earlier Draft session", () => {
    expect(hasRoutineCqContent({ ...base, persistedFileSubmissionIds: new Set(["submission-1"]), submissionIdsByQuestion: { "cq-1": "submission-1" } })).toBe(true);
  });
  it("accepts a newly selected attachment", () => {
    const pending = { name: "answer.png" } as unknown as File;
    expect(hasRoutineCqContent({ ...base, pendingFiles: { "cq-1": [pending] } })).toBe(true);
  });
  it("rejects a truly empty submission", () => {
    expect(hasRoutineCqContent(base)).toBe(false);
  });
  it("does not count an attachment belonging to another submission", () => {
    expect(hasRoutineCqContent({ ...base, persistedFileSubmissionIds: new Set(["other-submission"]), submissionIdsByQuestion: { "cq-1": "submission-1" } })).toBe(false);
  });
});
