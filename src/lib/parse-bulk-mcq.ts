export type ParsedMcq = {
  number: number;
  question: string;
  options: string[];
  correct: number;
  explanation?: string;
  error?: string;
};

export function parseBulkMcq(source: string): ParsedMcq[] {
  const lines = source.replace(/\\r/g, "").split("\\n");
  const starts: number[] = [];
  lines.forEach((line, index) => {
    if (/^\\s*(?:Q(?:uestion)?\\s*)?\\d+\\s*[.)।:-]\\s*\\S/i.test(line)) starts.push(index);
  });
  if (!starts.length) return [];

  return starts.map((start, index) => {
    const block = lines.slice(start, starts[index + 1] ?? lines.length);
    const firstLine = block[0] ?? "";
    const first = firstLine.match(/^\\s*(?:Q(?:uestion)?\\s*)?(\\d+)\\s*[.)।:-]\\s*(.*)$/i);
    const number = Number(first?.[1] ?? index + 1);
    const questionLines = first?.[2] ? [first[2]] : [];
    const optionMap = new Map<string, string>();
    const explanationLines: string[] = [];
    let answerToken = "";
    let section: "question" | "options" | "explanation" = "question";

    for (const raw of block.slice(1)) {
      const line = raw.trim();
      if (!line) continue;

      const explanation = line.match(/^(?:explanation|ব্যাখ্যা)\\s*[:：-]\\s*(.*)$/i);
      if (explanation) {
        section = "explanation";
        if (explanation[1]) explanationLines.push(explanation[1].trim());
        continue;
      }

      const answer = line.match(/^(?:answer|ans|correct(?:\\s+answer)?|সঠিক\\s*উত্তর|উত্তর)\\s*[:：-]?\\s*([A-Dকখগঘ1-4])\\s*$/i);
      if (answer) {
        answerToken = answer[1]?.toUpperCase() ?? "";
        continue;
      }

      const option = line.match(/^([A-Dকখগঘ])\\s*[).:：-]\\s*(.+)$/i);
      if (option) {
        section = "options";
        optionMap.set(option[1]?.toUpperCase() ?? "", (option[2] ?? "").trim());
        continue;
      }

      if (section === "explanation") {
        explanationLines.push(line);
      } else if (section === "options" && optionMap.size) {
        const last = Array.from(optionMap.keys()).pop();
        if (last) optionMap.set(last, (optionMap.get(last) ?? "") + " " + line);
      } else {
        questionLines.push(line);
      }
    }

    const labels = ["A", "B", "C", "D"];
    const bnLabels = ["ক", "খ", "গ", "ঘ"];
    const keys = labels.every(key => optionMap.has(key)) ? labels : bnLabels;
    const options = keys.map(key => optionMap.get(key) ?? "");
    const answerIndex = [...labels, ...bnLabels, "1", "2", "3", "4"].indexOf(answerToken);
    const correct = answerIndex < 4 ? answerIndex : answerIndex < 8 ? answerIndex - 4 : answerIndex - 8;
    const question = questionLines.join(" ").trim();
    const explanationText = explanationLines.join(" ").trim();
    let error = "";
    if (!question) error = "প্রশ্ন পাওয়া যায়নি";
    else if (optionMap.size !== 4 || options.some(value => !value)) error = "A-D / ক-ঘ চারটি Option পাওয়া যায়নি";
    else if (!answerToken || answerIndex < 0) error = "সঠিক Answer পাওয়া যায়নি";

    return {
      number,
      question,
      options,
      correct,
      ...(explanationText ? { explanation: explanationText } : {}),
      ...(error ? { error } : {}),
    };
  });
}
