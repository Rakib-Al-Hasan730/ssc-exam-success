import { describe, expect, it, vi } from "vitest";
import { removeRoutineCqAttachment, rollbackRoutineCqUpload } from "./routine-cq-files";

describe("routine CQ attachment deletion", () => {
  it("removes the private Storage object before its metadata row", async () => {
    const order: string[] = [];
    await removeRoutineCqAttachment(
      async () => { order.push("storage"); return { error: null }; },
      async () => { order.push("metadata"); return { data: [{ id: "file-1" }], error: null }; },
    );
    expect(order).toEqual(["storage", "metadata"]);
  });

  it("keeps metadata when Storage removal is denied or fails", async () => {
    const removeMetadata = vi.fn(async () => ({ error: null }));
    await expect(removeRoutineCqAttachment(
      async () => ({ error: new Error("Storage delete denied") }),
      removeMetadata,
    )).rejects.toThrow("Storage delete denied");
    expect(removeMetadata).not.toHaveBeenCalled();
  });

  it("reports partial cleanup when Storage succeeds but metadata deletion fails", async () => {
    await expect(removeRoutineCqAttachment(
      async () => ({ error: null }),
      async () => ({ error: new Error("RLS denied metadata delete") }),
    )).rejects.toThrow("ফাইলটি Storage থেকে মুছে গেছে, কিন্তু metadata পরিষ্কার হয়নি");
  });

  it("reports partial cleanup when RLS silently affects zero metadata rows", async () => {
    await expect(removeRoutineCqAttachment(
      async () => ({ error: null }),
      async () => ({ data: [], error: null }),
    )).rejects.toThrow("metadata row delete নিশ্চিত করা যায়নি");
  });
});

describe("routine CQ failed-upload cleanup", () => {
  it("removes an uploaded object when metadata insertion fails", async () => {
    const removeObject = vi.fn(async () => ({ error: null }));
    await expect(rollbackRoutineCqUpload(removeObject, new Error("Metadata insert failed"))).rejects.toThrow("Metadata insert failed");
    expect(removeObject).toHaveBeenCalledOnce();
  });

  it("reports an orphan-cleanup failure instead of hiding it", async () => {
    await expect(rollbackRoutineCqUpload(
      async () => ({ error: new Error("Storage DELETE denied") }),
      new Error("Metadata insert failed"),
    )).rejects.toThrow("ফাইলের তথ্য সংরক্ষণ হয়নি এবং অস্থায়ী ফাইল পরিষ্কার করা যায়নি");
  });
});
