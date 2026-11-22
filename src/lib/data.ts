export const subjects = [
  { id: "bangla", en: "Bangla", bn: "বাংলা", icon: "📖", exams: 12 },
  { id: "english", en: "English", bn: "ইংরেজি", icon: "🔤", exams: 10 },
  { id: "math", en: "Mathematics", bn: "গণিত", icon: "➗", exams: 15 },
  { id: "physics", en: "Physics", bn: "পদার্থবিজ্ঞান", icon: "⚛️", exams: 9 },
  { id: "chemistry", en: "Chemistry", bn: "রসায়ন", icon: "🧪", exams: 8 },
  { id: "biology", en: "Biology", bn: "জীববিজ্ঞান", icon: "🧬", exams: 8 },
  { id: "ict", en: "ICT", bn: "তথ্য ও যোগাযোগ প্রযুক্তি", icon: "💻", exams: 6 },
  { id: "hmath", en: "Higher Math", bn: "উচ্চতর গণিত", icon: "📐", exams: 7 },
];
export const exams = [
  { id: 1, subject: "physics", en: "Physics Chapter 1 – Physical Quantities", bn: "পদার্থবিজ্ঞান অধ্যায় ১ – ভৌত রাশি", type: "MCQ", q: 25, min: 25, date: "25 Nov 2026" },
  { id: 2, subject: "math", en: "Mathematics Weekly Test", bn: "গণিত সাপ্তাহিক পরীক্ষা", type: "MCQ", q: 30, min: 30, date: "26 Nov 2026" },
  { id: 3, subject: "chemistry", en: "Chemistry Creative Questions", bn: "রসায়ন সৃজনশীল প্রশ্ন", type: "CQ", q: 4, min: 90, date: "27 Nov 2026" },
  { id: 4, subject: "bangla", en: "Bangla 1st Paper Model Test", bn: "বাংলা ১ম পত্র মডেল টেস্ট", type: "CQ", q: 5, min: 120, date: "29 Nov 2026" },
];
export const subjectName = (id: string, lang: string) => {
  const s = subjects.find((x) => x.id === id);
  return s ? (lang === "bn" ? s.bn : s.en) : id;
};
