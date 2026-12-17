import { describe, expect, it } from "vitest";
import { readDownload } from "./file-download";

describe("stored file downloads", () => {
  it("keeps a real PDF blob", async () => {
    const blob = await readDownload(new Response("%PDF-1.7 sample", { headers: { "Content-Type": "application/pdf" } }));
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(0);
  });
  it("rejects expired links and error pages instead of saving them as PDFs", async () => {
    await expect(readDownload(new Response("expired", { status: 403 }))).rejects.toThrow();
    await expect(readDownload(new Response("<html>Login</html>", { headers: { "Content-Type": "text/html" } }))).rejects.toThrow();
    await expect(readDownload(new Response(""))).rejects.toThrow();
  });
});