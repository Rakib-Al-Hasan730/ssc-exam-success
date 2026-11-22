export const subjects = [
  { id: "bangla", en: "Bangla", bn: "বাংলা", icon: "📖" },
  { id: "english", en: "English", bn: "ইংরেজি", icon: "🔤" },
  { id: "math", en: "Mathematics", bn: "গণিত", icon: "➗" },
  { id: "physics", en: "Physics", bn: "পদার্থবিজ্ঞান", icon: "⚛️" },
  { id: "chemistry", en: "Chemistry", bn: "রসায়ন", icon: "🧪" },
  { id: "biology", en: "Biology", bn: "জীববিজ্ঞান", icon: "🧬" },
  { id: "ict", en: "ICT", bn: "তথ্য ও যোগাযোগ প্রযুক্তি", icon: "💻" },
  { id: "hmath", en: "Higher Math", bn: "উচ্চতর গণিত", icon: "📐" },
];
export const subjectName = (id: string, lang: string) => {
  const s = subjects.find((x) => x.id === id);
  return s ? (lang === "bn" ? s.bn : s.en) : id;
};
