import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, BookOpen, BookText, Languages, Calculator, Atom, FlaskConical, Dna, Monitor, Ruler, ShieldCheck, Target, Zap, Clock3, BarChart3, FileText } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { meta } from "@/components/site-shell";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Smart chapter-wise MCQ practice and creative question exams for SSC students in Bangladesh."),
  component: Home,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };

const learningPaths = [
  { icon: BookOpen, number: "01", title: ["Subject-wise Practice", "বিষয়ভিত্তিক অনুশীলন"], description: ["Explore your SSC subjects and build a strong foundation.", "এসএসসির বিষয়গুলো বেছে নিয়ে প্রস্তুতির ভিত্তি মজবুত করো।"], action: ["Explore all subjects", "সব বিষয় দেখো"], to: "/subjects" as const, search: { s: undefined } },
  { icon: Target, number: "02", title: ["Chapter-wise MCQ", "অধ্যায়ভিত্তিক MCQ"], description: ["Focus on one chapter, practice questions and improve step by step.", "একটি অধ্যায় ধরে MCQ অনুশীলন করো, ধাপে ধাপে উন্নতি করো।"], action: ["Start practicing", "অনুশীলন শুরু করো"], to: "/subjects" as const, search: { s: undefined } },
  { icon: Clock3, number: "03", title: ["Live Examination", "লাইভ পরীক্ষা"], description: ["Challenge yourself with timed exams and a real exam environment.", "সময় ধরে পরীক্ষা দিয়ে বাস্তব পরীক্ষার অভিজ্ঞতা নাও।"], action: ["Find an exam", "পরীক্ষা খুঁজে নাও"], to: "/live-exams" as const, search: {} },
  { icon: FileText, number: "04", title: ["Creative Questions", "সৃজনশীল প্রশ্ন"], description: ["Practice CQ questions and prepare structured written answers.", "সৃজনশীল প্রশ্ন অনুশীলন করে লিখিত উত্তরের প্রস্তুতি নাও।"], action: ["Explore CQ practice", "CQ অনুশীলন করো"], to: "/exam/cq" as const, search: { s: "physics" } },
];

function Home() {
  const { t, lang } = useLang();
  const { user } = useAuth();

  return (
    <div className="home-page">
      <section className="home-hero-section" lang={lang} aria-labelledby="home-hero-title">
        <div className="page-container home-hero-inner">
          <p className="home-hero-kicker">{t("RAKIB’S EDUCATION  ·  SSC PREPARATION", "RAKIB’S EDUCATION  ·  এসএসসি প্রস্তুতি")}</p>
          <h1 id="home-hero-title" className="home-hero-heading">
            {t("A better way to prepare for SSC.", "এসএসসি প্রস্তুতি হোক আরও গোছানো।")}
          </h1>
          <p className="home-hero-description">
            {t("Practice chapter by chapter, take timed exams and understand your progress — all in one place.", "অধ্যায়ভিত্তিক অনুশীলন করো, সময় ধরে পরীক্ষা দাও এবং নিজের অগ্রগতি বুঝে নাও—সব এক জায়গায়।")}
          </p>
          <div className="home-hero-actions">
            <Link to="/subjects" search={{ s: undefined }} className="home-button home-button-primary">
              {t(user ? "Continue practicing" : "Start practicing", user ? "অনুশীলন চালিয়ে যাও" : "অনুশীলন শুরু করো")}
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link to={user ? "/dashboard" : "/register"} className="home-button home-button-secondary">
              {user ? t("Go to dashboard", "ড্যাশবোর্ডে যাও") : t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
          <div className="home-hero-proof" aria-label={t("Learning benefits", "শেখার সুবিধা")}>
            <span><BookOpen aria-hidden="true" />{t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন")}</span>
            <span><Clock3 aria-hidden="true" />{t("Timed exams", "সময়-নিয়ন্ত্রিত পরীক্ষা")}</span>
            <span><BarChart3 aria-hidden="true" />{t("Progress reports", "অগ্রগতির রিপোর্ট")}</span>
          </div>
        </div>
      </section>

      <section className="home-benefits page-container" aria-label={t("Learning benefits", "শেখার সুবিধা")}>
        <div className="home-benefit"><ShieldCheck aria-hidden="true" /><span>{t("Student-focused learning", "শিক্ষার্থীদের জন্য তৈরি")}</span></div>
        <div className="home-benefit"><Zap aria-hidden="true" /><span>{t("Instant exam feedback", "সাথে সাথে ফলাফল")}</span></div>
        <div className="home-benefit"><BookOpen aria-hidden="true" /><span><strong>{subjects.length}</strong> {t("subjects to explore", "টি বিষয় অনুশীলনের জন্য")}</span></div>
      </section>

      <section className="home-section page-container" aria-labelledby="learning-path-title">
        <div className="home-section-header">
          <p className="home-section-kicker">{t("FIND YOUR BEST WAY TO LEARN", "তোমার শেখার পথ বেছে নাও")}</p>
          <h2 id="learning-path-title" className="home-section-title">{t("Choose Your Learning Path", "তোমার পছন্দের শেখার পথ বেছে নাও")}</h2>
          <p className="home-section-description">{t("Whether you want to practice, take an exam or track your progress — start your journey here.", "অনুশীলন, পরীক্ষা কিংবা নিজের অগ্রগতি দেখা—তোমার প্রস্তুতি শুরু হোক এখান থেকে।")}</p>
        </div>
        <div className="home-path-grid">
          {learningPaths.map(({ icon: Icon, number, title, description, action, to, search }) => (
            <Link key={number} to={to} search={search} className="home-path-card">
              <span className="home-path-top">
                <span className="home-icon"><Icon aria-hidden="true" /></span>
                <span className="home-card-number">{number}</span>
              </span>
              <span className="home-path-title">{t(title[0] ?? "", title[1] ?? "")}</span>
              <span className="home-path-description">{t(description[0] ?? "", description[1] ?? "")}</span>
              <span className="home-card-link">
                <span>{t(action[0] ?? "", action[1] ?? "")}</span>
                <ArrowUpRight aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-subjects-section" aria-labelledby="home-subjects-title">
        <div className="page-container home-section">
          <div className="home-subjects-header">
            <div className="home-section-header">
              <p className="home-section-kicker">{t("EXPLORE YOUR SUBJECTS", "বিষয় বেছে নাও")}</p>
              <h2 id="home-subjects-title" className="home-section-title">{t("Choose where to begin", "শুরু করো তোমার পছন্দের বিষয় দিয়ে")}</h2>
              <p className="home-section-description">{t("Your next study session is just one click away.", "তোমার পরবর্তী পড়া শুরু করতে আর মাত্র এক ক্লিক।")}</p>
            </div>
            <Link to="/subjects" search={{ s: undefined }} className="home-button home-button-secondary home-view-all">
              {t("View all subjects", "সব বিষয় দেখো")}<ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <div className="home-subject-grid">
            {subjects.map((subject, index) => {
              const SubjectIcon = subjectIcons[subject.id] ?? BookOpen;
              return (
                <Link key={subject.id} to="/subjects" search={{ s: subject.id }} className="home-subject-card">
                  <span className="home-path-top">
                    <span className="home-icon"><SubjectIcon aria-hidden="true" /></span>
                    <span className="home-card-number">{String(index + 1).padStart(2, "0")}</span>
                  </span>
                  <span className="home-subject-title">{lang === "bn" ? subject.bn : subject.en}</span>
                  <span className="home-subject-description">{t("Chapters and MCQ practice", "অধ্যায় ও MCQ অনুশীলন")}</span>
                  <span className="home-card-link"><span>{t("Explore", "দেখো")}</span><ArrowRight aria-hidden="true" /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="home-founder-section page-container" aria-labelledby="founder-title">
        <div className="home-founder-card">
          <div className="home-founder-photo">
            <img src="/rakib-portrait.webp" alt="Rakib Al Hasan, founder of RAKIB’S EDUCATION" loading="lazy" decoding="async" />
          </div>
          <div className="home-founder-content">
            <p className="home-section-kicker">{t("A NOTE FROM THE FOUNDER", "প্রতিষ্ঠাতার পক্ষ থেকে")}</p>
            <h2 id="founder-title" className="home-section-title">{t("Built with students in mind.", "শিক্ষার্থীদের কথা ভেবেই তৈরি।")}</h2>
            <p className="home-founder-description">{t("RAKIB’S EDUCATION is created to make SSC preparation more organized, accessible and focused. The goal is simple: help students practice consistently, understand their progress and prepare with confidence.", "RAKIB’S EDUCATION তৈরি করা হয়েছে এসএসসি প্রস্তুতিকে আরও গোছানো, সহজলভ্য ও মনোযোগী করার জন্য। লক্ষ্য একটাই—নিয়মিত অনুশীলন, নিজের অগ্রগতি বোঝা এবং আত্মবিশ্বাসের সঙ্গে পরীক্ষার প্রস্তুতি নেওয়া।")}</p>
            <div className="home-founder-signoff">
              <p className="home-founder-name">RAKIB AL HASAN</p>
              <p className="home-founder-role">{t("Founder · RAKIB’S EDUCATION", "প্রতিষ্ঠাতা · RAKIB’S EDUCATION")}</p>
              <p className="home-founder-education">Department of Information and Communication Engineering<br />পাবনা বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়</p>
              <div className="home-founder-contact">
                <a href="tel:+8801836351996">01836351996</a>
                <a href="mailto:srakibulislam730@gmail.com">srakibulislam730@gmail.com</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-cta-section page-container" aria-labelledby="home-cta-title">
        <div className="home-cta-card">
          <div className="home-cta-copy">
            <p className="home-cta-kicker"><BarChart3 aria-hidden="true" />{t("YOUR JOURNEY STARTS HERE", "তোমার যাত্রা শুরু এখানেই")}</p>
            <h2 id="home-cta-title">{t("Your SSC success story starts today.", "তোমার এসএসসি সাফল্যের যাত্রা শুরু হোক আজই।")}</h2>
            <p>{t("Create your free account and make every practice count.", "ফ্রি অ্যাকাউন্ট খুলে প্রতিটি অনুশীলনকে কাজে লাগাও।")}</p>
          </div>
          <Link to={user ? "/dashboard" : "/register"} className="home-cta-button">
            {user ? t("Go to dashboard", "ড্যাশবোর্ডে যাও") : t("Get started free", "ফ্রি শুরু করো")}<ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
