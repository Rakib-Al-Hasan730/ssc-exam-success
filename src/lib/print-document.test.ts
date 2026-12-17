import { describe, expect, it } from "vitest";
import { buildPrintDocument, PRINT_CSS } from "./print-document";

describe("A4 print documents", () => {
  it("keeps Bengali, English, full paragraphs and rendered math", () => {
    const source = document.createElement("section");
    source.innerHTML = '<article><h2>ক) বহিপীর [৩]</h2><p>বাংলা উত্তর।</p><p>Second paragraph</p><span class="katex"><span style="top:-2em">½ x² ± π</span></span></article>';
    const html = buildPrintDocument(source, "SQ & CQ", "bn", "");
    expect(html).toContain('lang="bn"');
    expect(html).toContain("ক) বহিপীর [৩]");
    expect(html).toContain("Second paragraph");
    expect(html).toContain('class="katex"');
    expect(html).toContain('style="top:-2em"');
  });
  it("excludes actions, hidden answers, forms, embeds and debug JSON without mutating source", () => {
    const source = document.createElement("div");
    source.innerHTML = '<p>Visible result</p><button>Submit</button><form><input value="secret"></form><pre>{"debug":1}</pre><div hidden>Hidden key</div><div data-no-print>Navigation</div><iframe src="private"></iframe>';
    const html = buildPrintDocument(source, "Report", "en", "");
    expect(html).toContain("Visible result");
    for (const value of ["Submit", "secret", "debug", "Hidden key", "Navigation", '<iframe']) expect(html).not.toContain(value);
    expect(source.querySelector("button")).not.toBeNull();
  });
  it("escapes titles and selects real A4 pagination with repeatable table headings", () => {
    const html = buildPrintDocument(document.createElement("div"), '<script>alert("x")</script>', "en", "");
    expect(html).not.toContain("<script>");
    expect(PRINT_CSS).toContain("size: A4");
    expect(PRINT_CSS).toContain("counter(page)");
    expect(PRINT_CSS).toContain("table-header-group");
    expect(PRINT_CSS).toContain('"Hind Siliguri"');
  });
});