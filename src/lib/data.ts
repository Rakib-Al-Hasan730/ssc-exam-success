export const subjects = [
  { id: "bangla", en: "Bangla", bn: "বাংলা", icon: "📖" },
  { id: "bangla-grammar", en: "Bangla 2nd Paper", bn: "বাংলা ২য় পত্র", icon: "✍️" },
  { id: "english", en: "English", bn: "ইংরেজি", icon: "🔤" },
  { id: "math", en: "General Mathematics", bn: "সাধারণ গণিত", icon: "➗" },
  { id: "physics", en: "Physics", bn: "পদার্থবিজ্ঞান", icon: "⚛️" },
  { id: "chemistry", en: "Chemistry", bn: "রসায়ন", icon: "🧪" },
  { id: "biology", en: "Biology", bn: "জীববিজ্ঞান", icon: "🧬" },
  { id: "ict", en: "ICT", bn: "তথ্য ও যোগাযোগ প্রযুক্তি", icon: "💻" },
  { id: "hmath", en: "Higher Mathematics", bn: "উচ্চতর গণিত", icon: "📐" },
  { id: "bgs", en: "Bangladesh and Global Studies", bn: "বাংলাদেশ ও বিশ্বপরিচয়", icon: "🌏" },
  { id: "history", en: "History of Bangladesh and World Civilization", bn: "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা", icon: "🏛️" },
  { id: "geography", en: "Geography and Environment", bn: "ভূগোল ও পরিবেশ", icon: "🌍" },
  { id: "civics", en: "Civics and Citizenship", bn: "পৌরনীতি ও নাগরিকতা", icon: "⚖️" },
  { id: "economics", en: "Economics", bn: "অর্থনীতি", icon: "📈" },
  { id: "accounting", en: "Accounting", bn: "হিসাববিজ্ঞান", icon: "🧾" },
  { id: "business", en: "Business Entrepreneurship", bn: "ব্যবসায় উদ্যোগ", icon: "💼" },
  { id: "finance", en: "Finance and Banking", bn: "ফিন্যান্স ও ব্যাংকিং", icon: "🏦" },
  { id: "agriculture", en: "Agriculture Studies", bn: "কৃষিশিক্ষা", icon: "🌱" },
  { id: "home-science", en: "Home Science", bn: "গার্হস্থ্য বিজ্ঞান", icon: "🏡" },
];
export const subjectName = (id: string, lang: string) => {
  const s = subjects.find((x) => x.id === id);
  return s ? (lang === "bn" ? s.bn : s.en) : id;
};
