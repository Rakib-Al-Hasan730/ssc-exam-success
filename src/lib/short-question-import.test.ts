import { describe, expect, it } from "vitest";
import { pairShortAnswer, parseShortQuestions } from "./short-question-import";

const SAMPLE = `SQ 1 [নাটক: বহিপীর]

ক) বহিপীরকে 'বহিপীর' বলা হয় কেন? [৩]

খ) 'বহিপীর' নাটকে পীরপ্রথা ও সামাজিক কুসংস্কারের অপব্যবহার কীভাবে প্রকাশিত হয়েছে? বিশ্লেষণ কর। [৭]

আদর্শ সমাধান:

ক) বহিপীর সাধারণ কথ্য ভাষার পরিবর্তে বইয়ের ভাষায় কথা বলেন। তাঁর এই স্বতন্ত্র কথনরীতির কারণেই তাঁকে 'বহিপীর' বলা হয়। নাটকে তাঁর কথাবার্তার মাধ্যমে এই বৈশিষ্ট্য প্রকাশিত হয়েছে।

খ) সৈয়দ ওয়ালীউল্লাহর 'বহিপীর' নাটকে গ্রামীণ সমাজে প্রচলিত পীরপ্রথা, অন্ধবিশ্বাস ও সামাজিক কুসংস্কারের চিত্র তুলে ধরা হয়েছে।

নাটকে দেখা যায়, বহিপীরের প্রতি মানুষের অন্ধ আনুগত্য রয়েছে। তাঁর অনুসারীরা তাঁকে অতিরিক্ত শ্রদ্ধা ও ভয় করে। এই বিশ্বাসকে কেন্দ্র করে মানুষের ব্যক্তিগত জীবন ও সিদ্ধান্ত প্রভাবিত হয়।

তাহেরাকে তার ইচ্ছার বিরুদ্ধে বৃদ্ধ বহিপীরের সঙ্গে বিয়ে দেওয়া হয়। এর ফলে তাহেরা নিজের জীবন নিয়ে সংকটে পড়ে এবং বাড়ি ছেড়ে পালিয়ে যায়। ঘটনাটি দেখায়, অন্ধবিশ্বাস ও সামাজিক কুসংস্কার কীভাবে একজন মানুষের স্বাধীনতা ও মর্যাদাকে ক্ষতিগ্রস্ত করতে পারে।

অন্যদিকে, বহিপীরের প্রভাব ও সামাজিক অবস্থানকে কেন্দ্র করে অন্যান্য চরিত্রের মধ্যেও দ্বন্দ্ব তৈরি হয়। হাশেমের প্রতিবাদ এবং তাহেরার নিজের অবস্থান ধরে রাখার চেষ্টা নাটকের সামাজিক বক্তব্যকে স্পষ্ট করে।

অতএব, নাটকটিতে পীরপ্রথার অপব্যবহার, অন্ধবিশ্বাস এবং সামাজিক কুসংস্কারের কারণে মানুষের জীবনে সৃষ্ট সংকট বাস্তবভাবে তুলে ধরা হয়েছে।

SQ 2 [নাটক: বহিপীর]

ক) তাহেরা কেন বাড়ি থেকে পালিয়ে যায়? [৩]

খ) 'বহিপীর' নাটকে তাহেরা ও হাশেমের অবস্থানের মাধ্যমে সামাজিক অবিচারের বিরুদ্ধে প্রতিবাদের দিকটি বিশ্লেষণ কর। [৭]

আদর্শ সমাধান:

ক) তাহেরার ইচ্ছার বিরুদ্ধে তার বাবা ও সৎমা তাকে বৃদ্ধ বহিপীরের সঙ্গে বিয়ে দেন। সে এই বিয়ে মেনে নিতে পারেনি। নিজের ইচ্ছা ও স্বাধীনতা রক্ষার জন্য সে বাড়ি থেকে পালিয়ে যায় এবং একপর্যায়ে হাতেম আলীর বজরায় আশ্রয় নেয়।

খ) 'বহিপীর' নাটকে তাহেরা ও হাশেমের অবস্থানের মাধ্যমে সামাজিক অবিচার ও কুসংস্কারের বিরুদ্ধে প্রতিবাদের চিত্র প্রকাশিত হয়েছে।

তাহেরাকে তার ইচ্ছার বিরুদ্ধে বৃদ্ধ বহিপীরের সঙ্গে বিয়ে দেওয়া হয়। সে এই অন্যায় সিদ্ধান্ত মেনে নেয়নি।

সুতরাং তাহেরা ও হাশেমের অবস্থান নাটকে ব্যক্তিস্বাধীনতা, মানবিকতা ও সামাজিক ন্যায়বোধের গুরুত্ব প্রকাশ করেছে।
`;

describe("SQ bulk import — Bengali আদর্শ সমাধান format", () => {
  const rows = parseShortQuestions(SAMPLE);

  it("splits the two records without errors", () => {
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.error)).toEqual([undefined, undefined]);
    expect(rows.map((r) => r.number)).toEqual(["1", "2"]);
    expect(rows.map((r) => r.topic)).toEqual(["নাটক: বহিপীর", "নাটক: বহিপীর"]);
  });

  it("keeps the chapter label and part marks in the saved question", () => {
    expect(rows[0]!.question.startsWith("[নাটক: বহিপীর]")).toBe(true);
    expect(rows[0]!.parts.map((p) => p.label)).toEqual(["ক", "খ"]);
    expect(rows[0]!.parts[0]!.text).toBe("বহিপীরকে 'বহিপীর' বলা হয় কেন? [৩]");
    expect(rows[0]!.parts[1]!.text.endsWith("বিশ্লেষণ কর। [৭]")).toBe(true);
    expect(rows[0]!.question).not.toContain("আদর্শ সমাধান");
  });

  it("attaches SQ1 ক/খ answers to SQ1, with every paragraph of খ", () => {
    const [ka, kha] = rows[0]!.answerParts;
    expect(ka!.label).toBe("ক");
    expect(ka!.text.startsWith("বহিপীর সাধারণ কথ্য ভাষার")).toBe(true);
    expect(kha!.label).toBe("খ");
    expect(kha!.text.startsWith("সৈয়দ ওয়ালীউল্লাহর")).toBe(true);
    expect(kha!.text.endsWith("বাস্তবভাবে তুলে ধরা হয়েছে।")).toBe(true);
    expect(kha!.text.split("\n\n")).toHaveLength(5);
  });

  it("attaches SQ2 ক/খ answers to SQ2 with no leakage between records", () => {
    const [ka, kha] = rows[1]!.answerParts;
    expect(ka!.text.startsWith("তাহেরার ইচ্ছার বিরুদ্ধে")).toBe(true);
    expect(kha!.text.endsWith("ন্যায়বোধের গুরুত্ব প্রকাশ করেছে।")).toBe(true);
    expect(rows[0]!.answer).not.toContain("হাতেম আলীর বজরায়");
    expect(rows[0]!.answer).not.toContain("SQ 2");
    expect(rows[1]!.answer).not.toContain("সৈয়দ ওয়ালীউল্লাহর");
    expect(rows[1]!.question).not.toContain("বহিপীরকে 'বহিপীর' বলা হয় কেন");
  });

  it("pairs the saved strings back part by part for display", () => {
    const view = pairShortAnswer(rows[1]!.question, rows[1]!.answer);
    expect(view.intro).toBe("[নাটক: বহিপীর]");
    expect(view.parts.map((p) => [p.label, p.answer.slice(0, 12)])).toEqual([["ক", "তাহেরার ইচ্ছ"], ["খ", "'বহিপীর' নাট"]]);
    expect(view.unmatchedAnswer).toBe("");
  });
});

describe("SQ bulk import — headings and validation", () => {
  it.each(["আদর্শ উত্তর:", "নমুনা উত্তর:", "ANSWER:", "উত্তর:", "Answer:"])("accepts the %s heading", (heading) => {
    const [row] = parseShortQuestions(`SQ 1\nক) প্রশ্ন এক? [৩]\n${heading}\nক) উত্তর এক।`);
    expect(row!.error).toBeUndefined();
    expect(row!.answerParts[0]!.text).toBe("উত্তর এক।");
  });

  it("reports which part is missing its model answer", () => {
    const [row] = parseShortQuestions("SQ 3\nক) প্রশ্ন? [৩]\nখ) আরেকটি? [৭]\nআদর্শ সমাধান:\nক) শুধু প্রথম অংশ।");
    expect(row!.error).toBe("SQ 3: খ) অংশের আদর্শ উত্তর নেই");
  });

  it("reports a genuinely missing answer per question", () => {
    const rows = parseShortQuestions("SQ 1\nক) প্রশ্ন?\nআদর্শ সমাধান:\nক) উত্তর।\n\nSQ 2\nক) প্রশ্ন দুই?");
    expect(rows[0]!.error).toBeUndefined();
    expect(rows[1]!.error).toContain("SQ 2: আদর্শ উত্তর নেই");
  });
});

describe("SQ bulk import — legacy formats", () => {
  it("still reads SQ 1. … / Answer: … with multi-line answers", () => {
    const rows = parseShortQuestions("SQ 1. সংক্ষিপ্ত প্রশ্ন\nAnswer: প্রথম লাইন\nপরের লাইন\nSQ 2. পরের প্রশ্ন\nAnswer: পূর্ণাঙ্গ উত্তর");
    expect(rows.map((r) => [r.question, r.answer, r.error])).toEqual([
      ["সংক্ষিপ্ত প্রশ্ন", "প্রথম লাইন\nপরের লাইন", undefined],
      ["পরের প্রশ্ন", "পূর্ণাঙ্গ উত্তর", undefined],
    ]);
  });

  it("still reads plain numbered questions", () => {
    const rows = parseShortQuestions("1. প্রশ্ন এক\nউত্তর: উত্তর এক\n\nSQ 2: প্রশ্ন দুই\nআদর্শ উত্তর: উত্তর দুই");
    expect(rows.map((r) => [r.question, r.answer])).toEqual([["প্রশ্ন এক", "উত্তর এক"], ["প্রশ্ন দুই", "উত্তর দুই"]]);
  });

  it("shows an unlabelled legacy answer as a whole", () => {
    const view = pairShortAnswer("ক) প্রশ্ন? খ) নয়", "পুরো উত্তর এক অনুচ্ছেদে।");
    expect(view.parts.every((p) => p.answer === "")).toBe(true);
    expect(view.unmatchedAnswer).toBe("পুরো উত্তর এক অনুচ্ছেদে।");
  });
});
