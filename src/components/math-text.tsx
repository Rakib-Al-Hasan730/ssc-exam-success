import { useEffect, useMemo, useState } from "react";

type KatexApi = { renderToString: (source: string, options?: Record<string, unknown>) => string };
declare global { interface Window { katex?: KatexApi; __sscKatexPromise?: Promise<KatexApi>; } }

const KATEX_VERSION = "0.16.22";
function loadKatex(): Promise<KatexApi> {
  if (typeof window === "undefined") return Promise.reject(new Error("Math rendering is client-side"));
  if (window.katex) return Promise.resolve(window.katex);
  if (!window.__sscKatexPromise) {
    window.__sscKatexPromise = new Promise((resolve, reject) => {
      const cssId = "ssc-katex-css";
      if (!document.getElementById(cssId)) {
        const link = document.createElement("link");
        link.id = cssId; link.rel = "stylesheet";
        link.href = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css`;
        document.head.appendChild(link);
      }
      const existing = document.querySelector<HTMLScriptElement>('script[data-ssc-katex="true"]');
      if (existing) {
        existing.addEventListener("load", () => window.katex && resolve(window.katex), { once: true });
        existing.addEventListener("error", () => reject(new Error("KaTeX failed to load")), { once: true });
        if (window.katex) resolve(window.katex);
        return;
      }
      const script = document.createElement("script");
      script.src = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.js`;
      script.async = true; script.dataset.sscKatex = "true";
      script.onload = () => window.katex ? resolve(window.katex) : reject(new Error("KaTeX unavailable"));
      script.onerror = () => reject(new Error("KaTeX failed to load"));
      document.head.appendChild(script);
    });
  }
  return window.__sscKatexPromise;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function normalizePlainMath(value: string) {
  // Preserve ordinary prose, but typeset unambiguous school-level math tokens found in legacy text.
  return value.replace(/(?:\\([^)]*\\)|\\[[^\\]]*\\]|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)|(?:\b(?:\d+|[a-zA-Z])\s*\/\s*(?:[a-zA-Z][\w]*|\([^()]+\))|\b[a-zA-Z]\w*\s*\^\s*(?:\{[^}]+\}|[\w]+)|\b[A-Za-z]\s*(?:∩|∪|⊂|⊆|∈|×)\s*[A-Za-z])/g, (token) => {
    if (token.startsWith("\\(") || token.startsWith("\\[") || token.startsWith("$")) return token;
    if (token.includes("/")) {
      const match = token.match(/^\s*(.+?)\s*\/\s*(.+?)\s*$/);
      return match ? `\\(\\frac{${match[1].trim()}}{${match[2].trim()}}\\)` : token;
    }
    if (token.includes("^")) {
      const match = token.match(/^\s*([a-zA-Z]\w*)\s*\^\s*(?:\{([^}]+)\}|([\w]+))\s*$/);
      return match ? `\\(${match[1]}^{${match[2] ?? match[3]}}\\)` : token;
    }
    return `\\(${token.replace(/∩/g, "\\cap ").replace(/∪/g, "\\cup ").replace(/⊂/g, "\\subset ").replace(/⊆/g, "\\subseteq ").replace(/∈/g, "\\in ").replace(/×/g, "\\times ")}\\)`;
  });
}
function renderMathHtml(source: string, katex: KatexApi) {
  const normalized = normalizePlainMath(source);
  const delimiter = /(\\\\\[[\s\S]*?\\\\\]|\\\\\([\s\S]*?\\\\\)|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
  let output = ""; let last = 0; let match: RegExpExecArray | null;
  while ((match = delimiter.exec(normalized))) {
    output += escapeHtml(normalized.slice(last, match.index)).replace(/\n/g, "<br/>");
    const raw = match[0]; const display = raw.startsWith("\\[") || raw.startsWith("$$");
    const expression = raw.startsWith("\\[") ? raw.slice(2, -2) : raw.startsWith("\\(") ? raw.slice(2, -2) : raw.startsWith("$$") ? raw.slice(2, -2) : raw.slice(1, -1);
    try { output += katex.renderToString(expression, { displayMode: display, throwOnError: false, strict: "ignore", trust: false, output: "htmlAndMathml" }); }
    catch { output += escapeHtml(raw); }
    last = match.index + raw.length;
  }
  output += escapeHtml(normalized.slice(last)).replace(/\n/g, "<br/>");
  return output;
}

export function MathText({ children, className = "", as = "span" }: { children: string | number | null | undefined; className?: string; as?: "span" | "div" | "p" }) {
  const value = String(children ?? "");
  const [html, setHtml] = useState<string | null>(null);
  const hasMath = useMemo(() => /\\\(|\\\[|\$|(?:\b(?:\d+|[a-zA-Z])\s*\/\s*[a-zA-Z]|\b[a-zA-Z]\w*\s*\^|[∩∪⊂⊆∈×])/.test(value), [value]);
  useEffect(() => {
    let active = true;
    if (!hasMath) { setHtml(null); return; }
    loadKatex().then(katex => { if (active) setHtml(renderMathHtml(value, katex)); }).catch(() => { if (active) setHtml(null); });
    return () => { active = false; };
  }, [value, hasMath]);
  const Tag = as;
  if (html !== null) return <Tag className={`math-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
  return <Tag className={`math-text ${className}`}>{value}</Tag>;
}
