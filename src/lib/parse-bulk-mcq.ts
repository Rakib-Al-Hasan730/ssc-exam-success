export type ParsedMcq = { number: number; question: string; options: string[]; correct: number; error?: string };

export function parseBulkMcq(source: string): ParsedMcq[] {
  const lines = source.replace(/\r/g, "").split("\n");
  const starts: number[] = [];
  lines.forEach((line, index) => {
    if (/^\s*(?:Q(?:uestion)?\s*)?\d+\s*[.)।:-]\s*\S/i.test(line)) starts.push(index);
  });
  if (!starts.length) return [];
  const blocks = starts.map((start, i) => lines.slice(start, starts[i + 1] ?? lines.length));
  return blocks.map((block, index) => {
    const firstLine = block[0] ?? "";
    const first = firstLine.match(/^\s*(?:Q(?:uestion)?\s*)?(\d+)\s*[.)।:-]\s*(.*)$/i);
    const number = Number(first?.[1] ?? index + 1);
    const questionLines = first?.[2] ? [first[2]] : [];
    const optionMap = new Map<string, string>();
    let answerToken = "";
    let readingOptions = false;
    for (const raw of block.slice(1).concat(firstLine.includes("\n") ? [] : [])) {
      const line = raw.trim();
      if (!line) continue;
      const answer = line.match(/^(?:answer|ans|correct(?:\s+answer)?|সঠিক\s*উত্তর|উত্তর)\s*[:：-]?\s*([A-Dকখগঘ1-4])\s*$/i);
      if (answer) { answerToken = answer[1]?.toUpperCase() ?? ""; continue; }
      const option = line.match(/^([A-Dকখগঘ])\s*[).:：-]\s*(.+)$/i);
      if (option) {
        readingOptions = true;
        optionMap.set(option[1]?.toUpperCase() ?? "", (option[2] ?? "").trim());
      } else if (!readingOptions && !/^(?:answer|ans|correct|সঠিক|উত্তর)/i.test(line)) {
        questionLines.push(line);
      } else if (readingOptions && optionMap.size) {
        const last = Array.from(optionMap.keys()).pop();
        if (last) optionMap.set(last, (optionMap.get(last) ?? "") + " " + line);
      }
    }
    const labels = ["A","B","C","D"];
    const bnLabels = ["ক","খ","গ","ঘ"];
    const keys = labels.every(k => optionMap.has(k)) ? labels : bnLabels;
    const options = keys.map(k => optionMap.get(k) ?? "");
    const answerIndex = [...labels, ...bnLabels, "1","2","3","4"].indexOf(answerToken);
    const correct = answerIndex < 4 ? answerIndex : answerIndex < 8 ? answerIndex - 4 : answerIndex - 8;
    const question = questionLines.join(" ").trim();
    let error = "";
    if (!question) error = "প্রশ্ন পাওয়া যায়নি";
    else if (optionMap.size !== 4 || options.some(x => !x)) error = "A-D / ক-ঘ চারটি Option পাওয়া যায়নি";
    else if (!answerToken || answerIndex < 0) error = "সঠিক Answer পাওয়া যায়নি";
    return error ? { number, question, options, correct, error } : { number, question, options, correct };
  });
}
