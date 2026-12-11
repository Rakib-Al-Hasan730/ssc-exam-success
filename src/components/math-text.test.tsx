import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MathText } from "./math-text";

describe("MathText textbook notation", () => {
  const renderToString = vi.fn((_source: string, _options?: Record<string, unknown>) => "<span>rendered math</span>");
  beforeEach(() => { renderToString.mockClear(); window.katex = { renderToString }; });
  afterEach(() => { cleanup(); delete window.katex; delete window.__sscKatexPromise; });

  it.each([
    ["1/a", "\\frac{1}{a}"],
    ["(a+b)/(c+d)", "\\frac{(a+b)}{(c+d)}"],
    ["x^2", "x^{2}"],
    ["A ∩ B", "A \\cap  B"],
    ["A ∪ B", "A \\cup  B"],
    ["a × b", "a \\times  b"],
    ["\\sum_{i=1}^{n}", "\\sum_{i=1}^{n}"],
  ])("formats %s as textbook math", async (source, expected) => {
    render(<MathText>{source}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe(expected);
  });

  it("normalizes doubled LaTeX command and delimiter escapes", async () => {
    render(<MathText>{String.raw`f(x)=\\(\sqrt{9-x^2}\\)`}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls.some(([source]) => source === "\\sqrt{9-x^2}")).toBe(true);
  });
  it("renders doubled imported LaTeX commands and fractions", async () => {
    render(<MathText>{String.raw`\\(f:\\mathbb{R}\\setminus\\{2}\\to\\mathbb{R}, \\frac{3x-1}{x-2}\\equiv 0\\)`}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe("f:\\mathbb{R}\\setminus\\{2}\\to\\mathbb{R}, \\frac{3x-1}{x-2}\\equiv 0");
  });
  it("renders mixed escaped delimiters with single-backslash commands", async () => {
    render(<MathText>{String.raw`f(x)=\\(\\sqrt{9-x^2}\\)`}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe("\\sqrt{9-x^2}");
  });

  it("converts Gemini backtick-wrapped powers into textbook notation", async () => {
    render(<MathText>{"`P(x)=4x5−7x3+2x2−9`"}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe("P(x)=4x^{5}−7x^{3}+2x^{2}−9");
  });
  it("converts set symbols inside explicit formulas to LaTeX commands", async () => {
    render(<MathText>{String.raw`A\\(\\times(B`∩` C)\\)`}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe("\\times(B\\cap  C)");
  });
  it("renders matrix environments in display mode", async () => {
    const matrix = "\\begin{matrix}a&b\\\\c&d\\end{matrix}";
    render(<MathText>{matrix}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe(matrix);
    expect(renderToString.mock.calls[0]?.[1]).toMatchObject({ displayMode: true });
  });

  it("keeps explicit display LaTeX as a display equation", async () => {
    render(<MathText>{"\\[\\frac{a+b}{c+d}\\]"}</MathText>);
    await waitFor(() => expect(renderToString).toHaveBeenCalled());
    expect(renderToString.mock.calls[0]?.[0]).toBe("\\frac{a+b}{c+d}");
    expect(renderToString.mock.calls[0]?.[1]).toMatchObject({ displayMode: true });
  });
});