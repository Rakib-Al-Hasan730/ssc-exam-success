export type RoutineStage = 1 | 2 | 3;
export type RoutineEventSeed = {
  stage: RoutineStage;
  sequence: number;
  girlsDate: string;
  boysDate: string;
  subject: string;
  subjectBn: string;
  syllabus: string;
  format: string;
  durationMinutes: number;
  marks: number | null;
};

export const UDVASH_PROGRAM = {
  slug: "ssc-model-test-2027-science",
  title: "SSC / Dakhil Model Test 2027",
  titleBn: "এসএসসি / দাখিল মডেল টেস্ট ২০২৭",
  source: "BVSSCMT27RoutineScience.pdf",
};

export const UDVASH_ROUTINE: RoutineEventSeed[] = [
  {stage:1,sequence:1,girlsDate:"2026-11-20",boysDate:"2026-11-21",subject:"bangla",subjectBn:"বাংলা ১ম পত্র–১",syllabus:"গদ্য: প্রত্যুপকার, ফুলের বিবাহ, সুভা, বই পড়া, অভাগীর স্বর্গ, নিরীহ বাঙালি, পল্লিসাহিত্য, আম-আঁটির ভেঁপু, মানুষ মুহম্মদ (স.), নিমগাছ, উপেক্ষিত শক্তির উদ্বোধন, প্রবাস বন্ধু, মমতাদি, একুশের গল্প, আমাদের নতুন গৌরবগাথা। উপন্যাস: ১৯৭১",format:"বহুনির্বাচনি ১ সেট + সৃজনশীল ও বর্ণনামূলক ১ সেট",durationMinutes:90,marks:60},
  {stage:1,sequence:2,girlsDate:"2026-11-22",boysDate:"2026-11-23",subject:"bangla-grammar",subjectBn:"বাংলা ২য় পত্র–১",syllabus:"ব্যাকরণ: পরিচ্ছেদ ১–২২। রচনামূলক অংশ: অনুচ্ছেদ রচনা, চিঠিপত্র, ভাব-সম্প্রসারণ",format:"বহুনির্বাচনি ১ সেট + রচনামূলক ১ সেট",durationMinutes:90,marks:60},
  {stage:1,sequence:3,girlsDate:"2026-11-24",boysDate:"2026-11-25",subject:"english",subjectBn:"ইংরেজি ১ম পত্র–১",syllabus:"Reading: Seen Passage (Multiple Choice Question, Answering Question, Gap Filling); Unseen Passage (Information Transfer, Writing Summary). Writing: Completing Story",format:"রচনামূলক ১ সেট",durationMinutes:90,marks:52},
  {stage:1,sequence:4,girlsDate:"2026-11-26",boysDate:"2026-11-27",subject:"english",subjectBn:"ইংরেজি ২য় পত্র–১",syllabus:"Grammar: Gap Filling with Clues, Substitution Table, Right Form of Verbs, Connectors/Linking Words. Writing: Short Composition",format:"রচনামূলক ১ সেট",durationMinutes:90,marks:50},
  {stage:1,sequence:5,girlsDate:"2026-11-28",boysDate:"2026-11-29",subject:"math",subjectBn:"গণিত–১",syllabus:"অধ্যায়: ১–৫, ১১–১৩",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:6,girlsDate:"2026-11-30",boysDate:"2026-12-01",subject:"physics",subjectBn:"পদার্থবিজ্ঞান–১",syllabus:"অধ্যায়: ১–৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:7,girlsDate:"2026-12-02",boysDate:"2026-12-03",subject:"chemistry",subjectBn:"রসায়ন–১",syllabus:"অধ্যায়: ১–৪",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:8,girlsDate:"2026-12-04",boysDate:"2026-12-05",subject:"biology",subjectBn:"জীববিজ্ঞান–১",syllabus:"অধ্যায়: ১–৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:9,girlsDate:"2026-12-06",boysDate:"2026-12-07",subject:"bgs",subjectBn:"বাংলাদেশ ও বিশ্বপরিচয়–১",syllabus:"অধ্যায়: ১–৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:10,girlsDate:"2026-12-08",boysDate:"2026-12-09",subject:"religion",subjectBn:"ধর্ম ও নৈতিক শিক্ষা–১",syllabus:"ইসলাম: অধ্যায় ১–৩ / হিন্দুধর্ম: অধ্যায় ১–৫ / বৌদ্ধধর্ম: অধ্যায় ১–৬ / খ্রিষ্টধর্ম: অধ্যায় ১–৮",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:11,girlsDate:"2026-12-10",boysDate:"2026-12-11",subject:"hmath",subjectBn:"উচ্চতর গণিত–১",syllabus:"অধ্যায়: ১, ২, ৫, ৬, ৭, ৯, ১০",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:12,girlsDate:"2026-12-12",boysDate:"2026-12-13",subject:"ict",subjectBn:"তথ্য ও যোগাযোগ প্রযুক্তি–১",syllabus:"অধ্যায়: ১–৩",format:"বহুনির্বাচনি ১ সেট",durationMinutes:45,marks:50},
  {stage:1,sequence:13,girlsDate:"2026-12-14",boysDate:"2026-12-15",subject:"bangla",subjectBn:"বাংলা ১ম পত্র–২",syllabus:"পদ্য: বন্দনা, কপোতাক্ষ নদ, প্রাণ, অন্ধবধূ, ঝর্ণার গান, জীবন বিনিময়, উমর ফারুক, সেইদিন এই মাঠ, যাব আমি তোমার দেশে, আমার দেশ, বৃষ্টি, আমি কোনো আগন্তুক নই, রানার, তোমাকে পাওয়ার জন্যে, হে স্বাধীনতা, বৈশাখ। নাটক: বহিপীর",format:"বহুনির্বাচনি ১ সেট + সৃজনশীল ও বর্ণনামূলক ১ সেট",durationMinutes:90,marks:60},
  {stage:1,sequence:14,girlsDate:"2026-12-17",boysDate:"2026-12-19",subject:"bangla-grammar",subjectBn:"বাংলা ২য় পত্র–২",syllabus:"ব্যাকরণ: পরিচ্ছেদ ২৩–৪৩। রচনামূলক অংশ: সারাংশ/সারমর্ম, সংবাদ প্রতিবেদন, প্রবন্ধ/রচনা",format:"বহুনির্বাচনি ১ সেট + রচনামূলক ১ সেট",durationMinutes:110,marks:70},
  {stage:1,sequence:15,girlsDate:"2026-12-20",boysDate:"2026-12-21",subject:"english",subjectBn:"ইংরেজি ১ম পত্র–২",syllabus:"Reading: Matching, Re-arranging Sentence, Answering Questions from Poems and Stories. Writing: Dialogue",format:"রচনামূলক ১ সেট",durationMinutes:90,marks:48},
  {stage:1,sequence:16,girlsDate:"2026-12-22",boysDate:"2026-12-23",subject:"english",subjectBn:"ইংরেজি ২য় পত্র–২",syllabus:"Grammar: Suffixes and Prefixes, Tag Questions, Preposition, Changing Sentence, Punctuation and Capitalization. Writing: Paragraph, E-mail/Letter/Application",format:"রচনামূলক ১ সেট",durationMinutes:90,marks:50},
  {stage:1,sequence:17,girlsDate:"2026-12-24",boysDate:"2026-12-25",subject:"math",subjectBn:"গণিত–২",syllabus:"অধ্যায়: ৬–৮, ১৪–১৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:18,girlsDate:"2026-12-26",boysDate:"2026-12-27",subject:"physics",subjectBn:"পদার্থবিজ্ঞান–২",syllabus:"অধ্যায়: ৬–৯",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:19,girlsDate:"2026-12-28",boysDate:"2026-12-29",subject:"chemistry",subjectBn:"রসায়ন–২",syllabus:"অধ্যায়: ৫–৮",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:20,girlsDate:"2026-12-30",boysDate:"2026-12-31",subject:"biology",subjectBn:"জীববিজ্ঞান–২",syllabus:"অধ্যায়: ৬–১০",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:21,girlsDate:"2027-01-01",boysDate:"2027-01-02",subject:"bgs",subjectBn:"বাংলাদেশ ও বিশ্বপরিচয়–২",syllabus:"অধ্যায়: ৬–১০",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:22,girlsDate:"2027-01-03",boysDate:"2027-01-04",subject:"religion",subjectBn:"ধর্ম ও নৈতিক শিক্ষা–২",syllabus:"ইসলাম: অধ্যায় ৪–৫ / হিন্দুধর্ম: অধ্যায় ৬–১০ / বৌদ্ধধর্ম: অধ্যায় ৭–১১ / খ্রিষ্টধর্ম: অধ্যায় ৯–১৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:23,girlsDate:"2027-01-05",boysDate:"2027-01-06",subject:"hmath",subjectBn:"উচ্চতর গণিত–২",syllabus:"অধ্যায়: ৩, ৪, ১১, ১৩",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:24,girlsDate:"2027-01-07",boysDate:"2027-01-08",subject:"ict",subjectBn:"তথ্য ও যোগাযোগ প্রযুক্তি–২",syllabus:"অধ্যায়: ৪–৬",format:"বহুনির্বাচনি ১ সেট",durationMinutes:45,marks:50},
  {stage:1,sequence:25,girlsDate:"2027-01-09",boysDate:"2027-01-10",subject:"math",subjectBn:"গণিত–৩",syllabus:"অধ্যায়: ৯, ১০, ১৬, ১৭",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:26,girlsDate:"2027-01-11",boysDate:"2027-01-12",subject:"physics",subjectBn:"পদার্থবিজ্ঞান–৩",syllabus:"অধ্যায়: ১০–১৩",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:27,girlsDate:"2027-01-13",boysDate:"2027-01-14",subject:"chemistry",subjectBn:"রসায়ন–৩",syllabus:"অধ্যায়: ৯–১২",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:28,girlsDate:"2027-01-15",boysDate:"2027-01-16",subject:"biology",subjectBn:"জীববিজ্ঞান–৩",syllabus:"অধ্যায়: ১১–১৪",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  {stage:1,sequence:29,girlsDate:"2027-01-17",boysDate:"2027-01-18",subject:"bgs",subjectBn:"বাংলাদেশ ও বিশ্বপরিচয়–৩",syllabus:"অধ্যায়: ১১–১৫",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:90,marks:60},
  {stage:1,sequence:30,girlsDate:"2027-01-19",boysDate:"2027-01-20",subject:"hmath",subjectBn:"উচ্চতর গণিত–৩",syllabus:"অধ্যায়: ৮, ১২, ১৪",format:"বহুনির্বাচনি + সৃজনশীল ও সংক্ষিপ্ত প্রশ্ন",durationMinutes:110,marks:55},
  ...[
    ["2027-01-22","বাংলা ১ম পত্র","bangla"],["2027-01-23","বাংলা ২য় পত্র","bangla-grammar"],["2027-01-24","তথ্য ও যোগাযোগ প্রযুক্তি","ict"],["2027-01-25","জীববিজ্ঞান","biology"],["2027-01-27","গণিত","math"],["2027-01-28","বাংলাদেশ ও বিশ্বপরিচয়","bgs"],["2027-01-29","ধর্ম ও নৈতিক শিক্ষা","religion"],["2027-01-31","উচ্চতর গণিত","hmath"],["2027-02-01","পদার্থবিজ্ঞান","physics"],["2027-02-02","রসায়ন","chemistry"]
  ].map((r,i)=>({stage:2 as const,sequence:i+1,girlsDate:r[0]!,boysDate:r[0]!,subject:r[2]!,subjectBn:r[1]!,syllabus:"পূর্ণ সিলেবাস ২০২৭",format:"বহুনির্বাচনি ১ সেট",durationMinutes:45,marks:50})),
  ...[
    ["2027-02-04","2027-02-05","বাংলা ১ম পত্র","bangla"],["2027-02-06","2027-02-07","ইংরেজি ১ম পত্র","english"],["2027-02-08","2027-02-09","বাংলা ২য় পত্র","bangla-grammar"],["2027-02-10","2027-02-11","ইংরেজি ২য় পত্র","english"],["2027-02-12","2027-02-13","গণিত","math"],["2027-02-14","2027-02-15","বাংলাদেশ ও বিশ্বপরিচয়","bgs"],["2027-02-16","2027-02-17","জীববিজ্ঞান","biology"],["2027-02-18","2027-02-19","ধর্ম ও নৈতিক শিক্ষা","religion"],["2027-02-20","2027-02-22","রসায়ন","chemistry"],["2027-02-23","2027-02-24","পদার্থবিজ্ঞান","physics"],["2027-02-25","2027-02-26","উচ্চতর গণিত","hmath"],["2027-02-27","2027-02-28","তথ্য ও যোগাযোগ প্রযুক্তি","ict"]
  ].map((r,i)=>({stage:3 as const,sequence:i+1,girlsDate:r[0]!,boysDate:r[1]!,subject:r[3]!,subjectBn:r[2]!,syllabus:"পূর্ণ সিলেবাস ২০২৭",format:"বোর্ড পরীক্ষার অনুরূপ; প্রিন্টেড সলভ শীট",durationMinutes:0,marks:null})),
];

export const STAGE_META = [
  {stage:1 as const,title:"Chapter-wise Tests",titleBn:"অধ্যায়ভিত্তিক পরীক্ষা",count:30,description:"CQ + MCQ practice with printed solve sheets",descriptionBn:"CQ ও MCQ অনুশীলন এবং প্রিন্টেড সলভ শীট"},
  {stage:2 as const,title:"MCQ Booster Tests",titleBn:"MCQ বুস্টার টেস্ট",count:10,description:"Full syllabus · 50 marks · 45 minutes",descriptionBn:"পূর্ণ সিলেবাস · ৫০ নম্বর · ৪৫ মিনিট"},
  {stage:3 as const,title:"Final Model Tests",titleBn:"ফাইনাল মডেল টেস্ট",count:12,description:"Full syllabus · Board-pattern model tests",descriptionBn:"পূর্ণ সিলেবাস · বোর্ড পরীক্ষার অনুরূপ"},
] as const;

export function formatRoutineDate(value:string, lang:"bn"|"en"="bn") {
  const date = new Date(value + "T00:00:00");
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {day:"numeric",month:"short",year:"numeric"}).format(date);
}
