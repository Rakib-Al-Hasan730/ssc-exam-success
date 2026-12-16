// Short Question (SQ) bulk-import parser and part-wise answer helpers.
// Storage stays one question string + one answer string per SQ; part labels
// (ক) খ) … / a) b) …) inside those strings let views pair answers with parts.

export type ShortPart = { label: string; text: string };
export type ParsedShort = {
  /** Text saved to short_questions.question (topic label line + parts, line breaks kept). */
  question: string;
  /** Text saved to short_question_answers.answer (part-labelled paragraphs kept). */
  answer: string;
  topic: string;
  number: string;
  parts: ShortPart[];
  answerParts: ShortPart[];
  error?: string;
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const PART_RE = /^\s*([কখগঘঙচ]|[a-fA-F])\s*[).:：।-]\s*(.*)$/;
const SQ_HEAD_RE = /^SQ\s*[-–]?\s*([0-9০-৯]+)\s*(?:\[([^\]\n]*)\])?\s*[.)।:：-]?\s*(.*)$/i;
const NUMBERED_RE = /^\s*\d+\s*[.)।:-]\s*(\S.*)$/;
const ANSWER_HEAD_RE = /^(?:answer|ans|উত্তর|আদর্শ\s*উত্তর|আদর্শ\s*সমাধান|নমুনা\s*উত্তর|নমুনা\s*সমাধান|সমাধান|solution|model\s*answer)\s*(?:[:：-]\s*(.*))?$/i;

const cleanLine = (raw: string) => raw.replace(/^\s*#{1,6}\s*/, "").replace(/^\s*\*\*|\*\*\s*$/g, "").trim();
const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
const normLabel = (l: string) => (/[a-f]/i.test(l) ? l.toUpperCase() : l);

/** Collapse runs of 3+ newlines and trim, keeping paragraph breaks. */
const tidy = (s: string) => s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

/** Split text into an intro (before the first part label) and labelled parts. */
export function splitShortParts(text: string): { intro: string; parts: ShortPart[] } {
  const parts: ShortPart[] = [];
  const intro: string[] = [];
  let current: { label: string; lines: string[] } | null = null;
  const flush = () => { if (current) parts.push({ label: current.label, text: tidy(current.lines.join("\n")) }); };
  for (const raw of (text ?? "").replace(/\r/g, "").split("\n")) {
    const m = raw.match(PART_RE);
    if (m) { flush(); current = { label: normLabel(m[1] ?? ""), lines: [m[2] ?? ""] }; continue; }
    if (current) current.lines.push(raw); else intro.push(raw);
  }
  flush();
  // Only trust labels when they form one consistent alphabet; otherwise treat as plain text.
  const bn = parts.every((p) => /^[কখগঘঙচ]$/.test(p.label));
  const en = parts.every((p) => /^[A-F]$/.test(p.label));
  if (!parts.length || (!bn && !en)) return { intro: tidy(text ?? ""), parts: [] };
  return { intro: tidy(intro.join("\n")), parts };
}

/** Pair each question part with the answer paragraph(s) carrying the same label. */
export function pairShortAnswer(question: string, answer: string) {
  const q = splitShortParts(question);
  const a = splitShortParts(answer);
  const byLabel = new Map(a.parts.map((p) => [p.label, p.text]));
  const paired = q.parts.length > 0 && a.parts.length > 0;
  return {
    intro: q.intro,
    parts: q.parts.map((p) => ({ ...p, answer: paired ? byLabel.get(p.label) ?? "" : "" })),
    /** Answer text that could not be matched to a part (whole answer for legacy SQs). */
    unmatchedAnswer: paired ? tidy([a.intro, ...a.parts.filter((p) => !q.parts.some((x) => x.label === p.label)).map((p) => p.label + ") " + p.text)].filter(Boolean).join("\n\n")) : tidy(answer ?? ""),
  };
}

function validate(row: ParsedShort): string | undefined {
  const label = "SQ " + (row.number || "?");
  if (!row.question.trim()) return label + ": প্রশ্ন নেই";
  if (!row.answer.trim()) return label + ": আদর্শ উত্তর নেই — প্রশ্নের পরে “আদর্শ সমাধান:” বা “Answer:” লিখে উত্তর দাও";
  if (row.parts.length && row.answerParts.length) {
    const missing = row.parts.filter((p) => !row.answerParts.some((a) => a.label === p.label && a.text.trim()));
    if (missing.length) return label + ": " + missing.map((p) => p.label + ")").join(", ") + " অংশের আদর্শ উত্তর নেই";
    const extra = row.answerParts.filter((a) => !row.parts.some((p) => p.label === a.label));
    if (extra.length) return label + ": উত্তরে " + extra.map((p) => p.label + ")").join(", ") + " আছে, কিন্তু প্রশ্নে এই অংশ নেই";
  }
  return undefined;
}

export function parseShortQuestions(source: string): ParsedShort[] {
  type Draft = { number: string; topic: string; q: string[]; a: string[]; inAnswer: boolean };
  const drafts: Draft[] = [];
  let cur: Draft | null = null;
  const start = (number: string, topic: string, first: string) => {
    cur = { number, topic, q: first ? [first] : [], a: [], inAnswer: false };
    drafts.push(cur);
  };
  for (const raw of (source ?? "").replace(/\r/g, "").split("\n")) {
    const line = cleanLine(raw);
    const c = cur as Draft | null;
    if (!line) { if (c) (c.inAnswer ? c.a : c.q).push(""); continue; }
    const head = line.match(SQ_HEAD_RE);
    if (head) { start(toAsciiDigits(head[1] ?? ""), (head[2] ?? "").trim(), (head[3] ?? "").replace(/^প্রশ্ন\s*[:：-]\s*/i, "")); continue; }
    const numbered = line.match(NUMBERED_RE);
    if (!c) { if (numbered) start(String(drafts.length + 1), "", numbered[1] ?? ""); continue; }
    if (!c.inAnswer && numbered) { start(String(drafts.length + 1), "", numbered[1] ?? ""); continue; }
    const ans = !c.inAnswer ? line.match(ANSWER_HEAD_RE) : null;
    if (ans) { c.inAnswer = true; if (ans[1]) c.a.push(ans[1]); continue; }
    (c.inAnswer ? c.a : c.q).push(line);
  }
  return drafts.map((d) => {
    const body = tidy(d.q.join("\n"));
    const answer = tidy(d.a.join("\n"));
    const question = d.topic ? tidy("[" + d.topic + "]\n" + body) : body;
    const parts = splitShortParts(body).parts;
    const answerParts = splitShortParts(answer).parts;
    const row: ParsedShort = { question: d.topic && !body ? "" : question, answer, topic: d.topic, number: d.number, parts, answerParts };
    const error = validate(row);
    return error ? { ...row, error } : row;
  });
}
