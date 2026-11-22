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
  { id: 1, en: "Physics Chapter 1 – Physical Quantities", bn: "পদার্থবিজ্ঞান অধ্যায় ১ – ভৌত রাশি", type: "MCQ", q: 25, min: 25, date: "25 Nov 2026" },
  { id: 2, en: "Mathematics Weekly Test", bn: "গণিত সাপ্তাহিক পরীক্ষা", type: "MCQ", q: 30, min: 30, date: "26 Nov 2026" },
  { id: 3, en: "Chemistry Creative Questions", bn: "রসায়ন সৃজনশীল প্রশ্ন", type: "CQ", q: 4, min: 90, date: "27 Nov 2026" },
  { id: 4, en: "Bangla 1st Paper Model Test", bn: "বাংলা ১ম পত্র মডেল টেস্ট", type: "CQ", q: 5, min: 120, date: "29 Nov 2026" },
];
export const mcqs = [
  { q: "What is the SI unit of force?", o: ["Joule", "Newton", "Watt", "Pascal"], a: 1 },
  { q: "Which is a vector quantity?", o: ["Mass", "Speed", "Velocity", "Time"], a: 2 },
  { q: "The value of acceleration due to gravity (g) is approximately:", o: ["8.9 m/s²", "9.8 m/s²", "10.8 m/s²", "6.7 m/s²"], a: 1 },
  { q: "Which instrument measures length precisely?", o: ["Thermometer", "Barometer", "Vernier scale", "Ammeter"], a: 2 },
  { q: "1 kilogram equals how many grams?", o: ["10", "100", "1000", "10000"], a: 2 },
];
export const cqs = [
  { stem: "A car starts from rest and reaches 20 m/s in 5 seconds.", parts: ["(a) What is acceleration? 1", "(b) Why is velocity a vector quantity? 2", "(c) Calculate the acceleration of the car. 3", "(d) Find the distance covered in 5 s and analyze. 4"] },
  { stem: "A 2 kg object is lifted to a height of 10 m.", parts: ["(a) Define work. 1", "(b) Explain potential energy. 2", "(c) Calculate the potential energy gained. 3", "(d) Compare its kinetic energy just before hitting the ground. 4"] },
];
