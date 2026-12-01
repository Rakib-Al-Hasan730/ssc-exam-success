import { describe, expect, it, vi } from "vitest";
import { getRoutineExamFileLabel, removeUploadedFiles, rollbackRoutineExamUpload } from "./routine-exam-files";

describe("routine exam upload queue integrity", () => {
  it("removes the exact uploaded File references and preserves older pending files", () => {
    const olderPending = { name: "older-pending.jpg" };
    const uploadedNow = { name: "uploaded-now.jpg" };
    const stillPending = { name: "still-pending.jpg" };

    expect(removeUploadedFiles(
      [olderPending, uploadedNow, stillPending],
      [uploadedNow],
    )).toEqual([olderPending, stillPending]);
  });

  it("does not remove any pending file when no metadata-backed upload completed", () => {
    const first = { name: "first.jpg" };
    const second = { name: "second.jpg" };

    expect(removeUploadedFiles([first, second], [])).toEqual([first, second]);
  });

  it("keeps the original metadata error when temporary Storage cleanup succeeds", async () => {
    const metadataError = new Error("Metadata insert failed");
    const removeObject = vi.fn(async () => ({ error: null }));

    await expect(rollbackRoutineExamUpload(removeObject, metadataError)).rejects.toBe(metadataError);
    expect(removeObject).toHaveBeenCalledOnce();
  });

  it("surfaces an orphaned Storage object when cleanup fails", async () => {
    await expect(rollbackRoutineExamUpload(
      async () => ({ error: new Error("Storage DELETE denied") }),
      new Error("Metadata insert failed"),
    )).rejects.toThrow(/Storage থেকে পরিষ্কার করা যায়নি.*Storage DELETE denied/);
  });
});

describe("routine exam answer-file labels", () => {
  it("labels selected questions with their displayed index", () => {
    expect(getRoutineExamFileLabel("cq", 1, "cq-2")).toBe("CQ 2");
    expect(getRoutineExamFileLabel("short", 0, "short-1")).toBe("SQ 1");
  });

  it("clearly labels preserved uploads for questions no longer selected", () => {
    expect(getRoutineExamFileLabel("cq", -1, "cq-old")).toBe("CQ · not selected");
    expect(getRoutineExamFileLabel("short", -1, "short-old")).toBe("SQ · not selected");
    expect(getRoutineExamFileLabel("short", -1, null)).toBe("Short answer sheet (legacy)");
  });
});
