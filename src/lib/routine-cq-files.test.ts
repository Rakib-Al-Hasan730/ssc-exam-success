import { describe, expect, it, vi } from "vitest";
import { removeRoutineCqAttachment } from "./routine-cq-files";

describe("routine CQ attachment deletion", () => {
  it("removes the private Storage object before its metadata row", async () => {
    const order: string[] = [];
    await removeRoutineCqAttachment(
      async () => { order.push("storage"); return { error: null }; },
      async () => { order.push("metadata"); return { error: null }; },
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
});
