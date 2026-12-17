import { useEffect, useMemo, useState } from "react";

type KatexApi = { renderToString: (source: string, options?: Record<string, unknown>) => string };
declare global {
  interface Window { katex?: KatexApi; __sscKatexPromise?: Promise<KatexApi>; }
}

const KATEX_VERSION = "0.16.22";
function loadKatex(): Promise<KatexApi> {
  if (typeof window === "undefined") return Promise.reject(new Error("Math rendering is client-side"));
  if (window.katex) return Promise.resolve(window.katex);
  if (!window.__sscKatexPromise) {
    window.__sscKatexPromise = new Promise((resolve, reject) => {
      if (!document.getElementById("ssc-katex-css")) {
        const link = document.createElement("link");
        link.id = "ssc-katex-css";
        link.rel = "stylesheet";
        link.href = "https://cdn.jsdelivr.net/npm/katex@" + KATEX_VERSION + "/dist/katex.min.css";
        document.head.appendChild(link);
      }
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/katex@" + KATEX_VERSION + "/dist/katex.min.js";
      script.async = true;
      script.onload = () => window.katex ? resolve(window.katex) : reject(new Error("KaTeX unavailable"));
      script.onerror = () => {
        delete window.__sscKatexPromise;
        reject(new Error("KaTeX failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return window.__sscKatexPromise;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function normalizePlainMath(value: string) {
  // Imported question banks can contain 2+ backslashes before LaTeX commands.
  // Protect matrix row separators, then collapse every other repeated escape.
  value = value.replace(/\\{2,}(?=(?:begin|end)\{)/g, "\\");
  const matrixBlocks: string[] = [];
  value = value.replace(/\\begin\{(matrix|pmatrix|bmatrix|vmatrix|cases|aligned|array)\}[\s\S]*?\\end\{\1\}/g, block => {
    const index = matrixBlocks.push(block.replace(/\\{2,}(?=[A-Za-z])/g, "__SSC_MATRIX_ROW_BREAK__")) - 1;
    return "__SSC_MATRIX_BLOCK_" + index + "__";
  });
  value = value.replace(/\\{2,}(?=[A-Za-z()[\]{}])/g, "\\");
  value = value.replace(/__SSC_MATRIX_BLOCK_(\d+)__/g, (_match, index: string) =>
    (matrixBlocks[Number(index)] ?? "").replace(/__SSC_MATRIX_ROW_BREAK__/g, "\\\\")
  );
  // Gemini sometimes wraps mathematical fragments in Markdown code ticks.
  value = value.replace(/`([^`\n]+)`/g, (_match, expression: string, offset: number) => {
    const before = value.slice(0, offset);
    const insideMath = before.lastIndexOf("\\(") > before.lastIndexOf("\\)");
    const formatted = expression.replace(/([A-Za-z])([0-9]+)/g, "$1^{$2}");
    return insideMath ? formatted : "\\(" + formatted + "\\)";
  });
  const superscriptMap: Record<string, string> = { "⁰":"0", "¹":"1", "²":"2", "³":"3", "⁴":"4", "⁵":"5", "⁶":"6", "⁷":"7", "⁸":"8", "⁹":"9", "ⁿ":"n" };
  const withSuperscripts = value.replace(/([A-Za-z0-9])([⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+)/g, (_match, base: string, power: string) =>
    "\\(" + base + "^{" + Array.from(power).map(char => superscriptMap[char] ?? char).join("") + "}\\)"
  );

  // Preserve explicit LaTeX and only auto-format unambiguous textbook-style tokens.
  const mathToken = /\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|\\(?:d?frac|tfrac)\{(?:[^{}]|\{[^{}]*\})+\}\{(?:[^{}]|\{[^{}]*\})+\}|\\sqrt(?:\[[^\]]+\])?\{(?:[^{}]|\{[^{}]*\})+\}|(?:\([^()\n]+\)|[A-Za-z0-9]+)\s*\/\s*(?:\([^()\n]+\)|[A-Za-z0-9]+)|\b[A-Za-z][A-Za-z0-9]*\s*\^\s*(?:\{[^}\n]+\}|[A-Za-z0-9]+)|\b[A-Za-z]\s*(?:∩|∪|⊂|⊆|∈|×|÷|≤|≥|≠|≈|±|∓)\s*[A-Za-z0-9]|\\begin\{(?:matrix|pmatrix|bmatrix|vmatrix|cases|aligned|array)\}[\s\S]*?\\end\{(?:matrix|pmatrix|bmatrix|vmatrix|cases|aligned|array)\}|\\(?:sum|prod|int)(?:_\{[^}]*\})?(?:\^\{[^}]*\})?|\\(?:cap|cup|times|div|cdot|subseteq|subset|in|leq|geq|neq|approx|pm|mp|pi|theta|alpha|beta|gamma|Delta|infty|therefore|because|forall|exists|angle|perp|parallel|rightarrow|Rightarrow|Leftrightarrow)\b/g;

  return withSuperscripts.replace(mathToken, token => {
    if (token.startsWith("\\(") || token.startsWith("\\[") || token.startsWith("$")) return token;
    if (token.startsWith("\\begin{")) return "\\[" + token + "\\]";
    if (token.startsWith("\\")) return "\\(" + token + "\\)";
    if (token.includes("/")) {
      const match = token.match(/^\s*(.+?)\s*\/\s*(.+?)\s*$/);
      return match ? "\\(\\frac{" + (match[1] ?? "").trim() + "}{" + (match[2] ?? "").trim() + "}\\)" : token;
    }
    if (token.includes("^")) {
      const match = token.match(/^\s*([A-Za-z][A-Za-z0-9]*)\s*\^\s*(?:\{([^}]+)\}|([A-Za-z0-9]+))\s*$/);
      return match ? "\\(" + (match[1] ?? "") + "^{" + (match[2] ?? match[3] ?? "") + "}\\)" : token;
    }
    return "\\(" + token
      .replace(/∩/g, "\\cap ").replace(/∪/g, "\\cup ")
      .replace(/⊂/g, "\\subset ").replace(/⊆/g, "\\subseteq ")
      .replace(/∈/g, "\\in ").replace(/×/g, "\\times ")
      .replace(/÷/g, "\\div ").replace(/≤/g, "\\leq ")
      .replace(/≥/g, "\\geq ").replace(/≠/g, "\\neq ")
      .replace(/≈/g, "\\approx ").replace(/±/g, "\\pm ")
      .replace(/∓/g, "\\mp ") + "\\)";
  });
}

function renderMathHtml(source: string, katex: KatexApi) {
  const normalized = normalizePlainMath(source);
  const delimiter = /(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
  let output = "";
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = delimiter.exec(normalized))) {
    output += escapeHtml(normalized.slice(last, match.index)).replace(/\n/g, "<br/>");
    const raw = match[0];
    const display = raw.startsWith("\\[") || raw.startsWith("$$");
    const rawExpression = raw.startsWith("\\[") ? raw.slice(2, -2) : raw.startsWith("\\(") ? raw.slice(2, -2) : raw.startsWith("$$") ? raw.slice(2, -2) : raw.slice(1, -1);
    const expression = rawExpression
      .replace(/∩/g, "\\cap ").replace(/∪/g, "\\cup ")
      .replace(/∈/g, "\\in ").replace(/×/g, "\\times ")
      .replace(/÷/g, "\\div ").replace(/≤/g, "\\leq ")
      .replace(/≥/g, "\\geq ").replace(/≠/g, "\\neq ")
      .replace(/⊂/g, "\\subset ").replace(/⊆/g, "\\subseteq ");
    try {
      output += katex.renderToString(expression, { displayMode: display, throwOnError: false, strict: "ignore", trust: false, output: "htmlAndMathml" });
    } catch {
      output += escapeHtml(raw);
    }
    last = match.index + raw.length;
  }
  output += escapeHtml(normalized.slice(last)).replace(/\n/g, "<br/>");
  return output;
}

export function MathText({ children, className = "", as = "span" }: { children: string | number | null | undefined; className?: string; as?: "span" | "div" | "p" }) {
  const value = String(children ?? "");
  const [html, setHtml] = useState<string | null>(null);
  const hasMath = useMemo(() => /\\\(|\\\[|\$|\\(?:d?frac|tfrac|sqrt|cap|cup|times|div|cdot|subseteq|subset|in|leq|geq|neq|approx|pm|mp|pi|theta|alpha|beta|gamma|Delta|sum|prod|int|infty|therefore|because|forall|exists|angle|perp|parallel|rightarrow|Rightarrow|Leftrightarrow|begin)(?![A-Za-z])|(?:(?:\([^()\n]+\)|\b(?:\d+|[A-Za-z][A-Za-z0-9]*))\s*\/\s*(?:[A-Za-z0-9]+|\([^()\n]+\))|\b[A-Za-z][A-Za-z0-9]*\s*\^|[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]|[∩∪⊂⊆∈×÷≤≥≠≈±∓])/.test(normalizePlainMath(value)), [value]);
  useEffect(() => {
    let active = true;
    if (!hasMath) { setHtml(null); return; }
    loadKatex().then(katex => { if (active) setHtml(renderMathHtml(value, katex)); }).catch(() => { if (active) setHtml(null); });
    return () => { active = false; };
  }, [value, hasMath]);
  const Tag = as;
  if (html !== null) return <Tag className={"math-text " + className} dangerouslySetInnerHTML={{ __html: html }} />;
  return <Tag className={"math-text " + className}>{value}</Tag>;
}

/** Render the cloned print surface, without changing exam content or visibility. */
export async function preparePrintMath(content: HTMLElement): Promise<void> {
  const nodes = Array.from(content.querySelectorAll<HTMLElement>(".math-text"));
  if (!nodes.some(node => !node.querySelector(".katex") && /[\\$^²³]|\d+\/\d+/.test(node.textContent ?? ""))) return;
  const katex = await loadKatex();
  for (const node of nodes) {
    if (!node.querySelector(".katex")) node.innerHTML = renderMathHtml(node.textContent ?? "", katex);
  }
}
