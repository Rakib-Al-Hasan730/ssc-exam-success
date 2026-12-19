import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, ArrowUpRight, Atom, Banknote, BarChart3, BookOpen, BookText, Briefcase, Calculator, Clock3, Dna, FileText, FlaskConical,
  GraduationCap, Globe, Landmark, Languages, Map as MapIcon, Monitor, PenLine, Receipt, Ruler, Scale, Sprout, Target, TrendingUp, ChefHat,
} from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { meta } from "@/components/site-shell";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Smart chapter-wise MCQ practice and creative question exams for SSC students in Bangladesh."),
  component: Home,
});

const subjectIcons: Record<string, typeof BookOpen> = {
  bangla: BookText, "bangla-grammar": PenLine, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical,
  biology: Dna, ict: Monitor, hmath: Ruler, bgs: Globe, history: Landmark, geography: MapIcon, civics: Scale,
  economics: TrendingUp, accounting: Receipt, business: Briefcase, finance: Banknote, agriculture: Sprout, "home-science": ChefHat,
};

// Original homepage photo (hotlinked in earlier commits, credit: Moktader Billah on Pexels).
const HERO_PHOTO = "https://images.pexels.com/photos/10109027/pexels-photo-10109027.jpeg?auto=compress&cs=tinysrgb&w=1200";

function Home() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [photoOk, setPhotoOk] = useState(true);
  const photoRef = useRef<HTMLImageElement>(null);
  // The photo can fail before React hydrates, so onError alone may never fire: re-check after mount.
  useEffect(() => {
    const img = photoRef.current;
    if (img && img.complete && img.naturalWidth === 0) setPhotoOk(false);
  }, []);

  const paths = [
    { icon: BookOpen, title: t("Subject-wise Practice", "বিষয়ভিত্তিক অনুশীলন"), desc: t("Explore your SSC subjects and build a strong foundation.", "এসএসসির বিষয়গুলো বেছে নিয়ে প্রস্তুতির ভিত্তি মজবুত করো।"), note: t("Explore all subjects", "সব বিষয় দেখো"), href: "subjects" },
    { icon: Target, title: t("Chapter-wise MCQ", "অধ্যায়ভিত্তিক MCQ"), desc: t("Focus on one chapter, practice questions and improve step by step.", "একটি অধ্যায় ধরে MCQ অনুশীলন করো, ধাপে ধাপে উন্নতি করো।"), note: t("Start practicing", "অনুশীলন শুরু করো"), href: "subjects" },
    { icon: Clock3, title: t("Live Examination", "লাইভ পরীক্ষা"), desc: t("Challenge yourself with timed exams and a real exam environment.", "সময় ধরে পরীক্ষা দিয়ে বাস্তব পরীক্ষার অভিজ্ঞতা নাও।"), note: t("Find an exam", "পরীক্ষা খুঁজে নাও"), href: "live" },
    { icon: FileText, title: t("Creative Questions", "সৃজনশীল প্রশ্ন"), desc: t("Practice CQ questions and prepare structured written answers.", "সৃজনশীল প্রশ্ন অনুশীলন করে লিখিত উত্তরের প্রস্তুতি নাও।"), note: t("Explore CQ practice", "CQ অনুশীলন করো"), href: "cq" },
  ] as const;

  const pathLink = (href: (typeof paths)[number]["href"], className: string, children: React.ReactNode, key: string) => {
    if (href === "live") return <Link key={key} to="/live-exams" className={className}>{children}</Link>;
    if (href === "cq") return <Link key={key} to="/exam/cq" search={{ s: "physics" }} className={className}>{children}</Link>;
    return <Link key={key} to="/subjects" search={{ s: undefined }} className={className}>{children}</Link>;
  };

  return (
    <div className="rk-home" lang={lang}>
      {/* Hero */}
      <section className="rk-hero">
        <div className="rk-wrap rk-hero-grid">
          <div>
            <span className="rk-kicker">{t("SSC PREPARATION", "এসএসসি প্রস্তুতি")}</span>
            <h1>{lang === "bn" ? <>এসএসসি প্রস্তুতি হোক <em>আরও গোছানো।</em></> : <>A better way to <em>prepare for SSC.</em></>}</h1>
            <p className="rk-lead">{t("Practice chapter by chapter, take timed exams and understand your progress — all in one place.", "অধ্যায়ভিত্তিক অনুশীলন করো, সময় ধরে পরীক্ষা দাও এবং নিজের অগ্রগতি বুঝে নাও—সব এক জায়গায়।")}</p>
            <div className="rk-hero-cta">
              <Link to="/subjects" search={{ s: undefined }} className="rk-btn rk-btn-primary">{t(user ? "Continue practicing" : "Start practicing", user ? "অনুশীলন চালিয়ে যাও" : "অনুশীলন শুরু করো")}<ArrowRight /></Link>
              {user
                ? <Link to="/dashboard" className="rk-btn rk-btn-outline">{t("Go to dashboard", "ড্যাশবোর্ডে যাও")}<ArrowUpRight /></Link>
                : <Link to="/register" className="rk-btn rk-btn-outline">{t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}<ArrowUpRight /></Link>}
            </div>
            <ul className="rk-proof">
              <li><BookOpen />{t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন")}</li>
              <li><Clock3 />{t("Timed exams", "সময়-নিয়ন্ত্রিত পরীক্ষা")}</li>
              <li><BarChart3 />{t("Progress reports", "অগ্রগতির রিপোর্ট")}</li>
            </ul>
          </div>
          <div>
            <div className="rk-hero-visual">
              <GraduationCap className="rk-hero-icon" aria-hidden="true" />
              {photoOk && <img ref={photoRef} src={HERO_PHOTO} alt={t("A smiling student in school uniform", "স্কুল ইউনিফর্ম পরা হাসিমুখ শিক্ষার্থী")} loading="eager" fetchPriority="high" onError={() => setPhotoOk(false)} />}
              <span className="rk-chip is-b"><Clock3 />{t("Timed exams", "সময়-নিয়ন্ত্রিত পরীক্ষা")}</span>
              <span className="rk-chip is-a"><BookOpen />{subjects.length} {t("subjects", "টি বিষয়")}</span>
            </div>
            {photoOk && <p className="rk-credit">{t("Photo: ", "ছবি: ")}<a href="https://www.pexels.com/@moktader-billah-3562307/" target="_blank" rel="noreferrer">Moktader Billah</a> / Pexels</p>}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="rk-wrap">
        <div className="rk-stats" role="list" aria-label={t("Learning benefits", "শেখার সুবিধা")}>
          <div className="rk-stat" role="listitem"><strong>{subjects.length}</strong><span>{t("Subjects", "বিষয়")}</span></div>
          <div className="rk-stat" role="listitem"><strong>MCQ + CQ</strong><span>{t("Practice types", "অনুশীলনের ধরন")}</span></div>
          <div className="rk-stat" role="listitem"><strong>{t("Instant", "তাৎক্ষণিক")}</strong><span>{t("Exam feedback", "পরীক্ষার ফলাফল")}</span></div>
        </div>
      </div>

      {/* Learning paths */}
      <section className="rk-section">
        <div className="rk-wrap">
          <div className="rk-section-head is-center">
            <span className="rk-eyebrow">{t("Find your best way to learn", "তোমার শেখার পথ বেছে নাও")}</span>
            <h2 className="rk-h2">{t("Choose Your Learning Path", "তোমার পছন্দের শেখার পথ বেছে নাও")}</h2>
            <p className="rk-lead">{t("Whether you want to practice, take an exam or track your progress — start your journey here.", "অনুশীলন, পরীক্ষা কিংবা নিজের অগ্রগতি দেখা—তোমার প্রস্তুতি শুরু হোক এখান থেকে।")}</p>
          </div>
          <div className="rk-paths">
            {paths.map(({ icon: Icon, title, desc, note, href }, i) => pathLink(href, "rk-path", <>
              <span className="rk-path-top"><span className="rk-path-icon"><Icon /></span><span className="rk-path-num">{String(i + 1).padStart(2, "0")}</span></span>
              <h3>{title}</h3>
              <p>{desc}</p>
              <span className="rk-path-link">{note}<ArrowRight /></span>
            </>, title))}
          </div>
        </div>
      </section>

      {/* Subjects */}
      <section className="rk-section rk-subjects-band">
        <div className="rk-wrap">
          <div className="rk-section-head">
            <div>
              <span className="rk-eyebrow">{t("Explore your subjects", "বিষয় বেছে নাও")}</span>
              <h2 className="rk-h2">{t("Choose where to begin", "শুরু করো তোমার পছন্দের বিষয় দিয়ে")}</h2>
              <p className="rk-lead">{t("Your next study session is just one click away.", "তোমার পরবর্তী পড়া শুরু করতে আর মাত্র এক ক্লিক।")}</p>
            </div>
            <Link to="/subjects" search={{ s: undefined }} className="rk-btn rk-btn-outline rk-btn-sm">{t("View all subjects", "সব বিষয় দেখো")}<ArrowRight /></Link>
          </div>
          <div className="rk-subjects">
            {subjects.map((s, index) => {
              const Icon = subjectIcons[s.id] ?? BookOpen;
              return (
                <Link key={s.id} to="/subjects" search={{ s: s.id }} className="rk-subject">
                  <span className="rk-subject-top"><span className="rk-subject-icon"><Icon strokeWidth={1.9} /></span><span className="rk-subject-num">{String(index + 1).padStart(2, "0")}</span></span>
                  <h3>{lang === "bn" ? s.bn : s.en}</h3>
                  <span className="rk-subject-meta"><span>{t("Chapters · MCQ", "অধ্যায় · MCQ")}</span><ArrowRight /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Founder */}
      <section className="rk-section">
        <div className="rk-wrap">
          <div className="rk-founder">
            <div className="rk-founder-photo"><img src="/rakib-portrait.webp" alt={t("Founder of RAKIB’S EDUCATION", "RAKIB’S EDUCATION-এর প্রতিষ্ঠাতা")} loading="lazy" /></div>
            <div className="rk-founder-body">
              <span className="rk-eyebrow">{t("A note from the founder", "প্রতিষ্ঠাতার পক্ষ থেকে")}</span>
              <h2 className="rk-h2">{t("Built with students in mind.", "শিক্ষার্থীদের কথা ভেবেই তৈরি।")}</h2>
              <p className="rk-lead">{t("RAKIB’S EDUCATION is created to make SSC preparation more organized, accessible and focused. The goal is simple: help students practice consistently, understand their progress and prepare with confidence.", "RAKIB’S EDUCATION তৈরি করা হয়েছে এসএসসি প্রস্তুতিকে আরও গোছানো, সহজলভ্য ও মনোযোগী করার জন্য। লক্ষ্য একটাই—নিয়মিত অনুশীলন, নিজের অগ্রগতি বোঝা এবং আত্মবিশ্বাসের সঙ্গে পরীক্ষার প্রস্তুতি নেওয়া।")}</p>
              <div className="rk-sign">
                <strong>RAKIB AL HASAN</strong>
                <span>{t("Founder · RAKIB’S EDUCATION", "প্রতিষ্ঠাতা · RAKIB’S EDUCATION")}</span>
                <p>Department of Information and Communication Engineering<br />পাবনা বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়</p>
                <div className="rk-contact"><a href="tel:+8801836351996">01836351996</a><a href="mailto:srakibulislam730@gmail.com">srakibulislam730@gmail.com</a></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="rk-wrap" style={{ paddingBottom: 64 }}>
        <div className="rk-cta">
          <div>
            <span className="rk-eyebrow">{t("Your journey starts here", "তোমার যাত্রা শুরু এখানেই")}</span>
            <h2>{t("Your SSC success story starts today.", "তোমার এসএসসি সাফল্যের যাত্রা শুরু হোক আজই।")}</h2>
            <p>{t("Create your free account and make every practice count.", "ফ্রি অ্যাকাউন্ট খুলে প্রতিটি অনুশীলনকে কাজে লাগাও।")}</p>
          </div>
          <Link to={user ? "/dashboard" : "/register"} className="rk-btn rk-btn-light">{user ? t("Go to dashboard", "ড্যাশবোর্ডে যাও") : t("Get started free", "ফ্রি শুরু করো")}<ArrowRight /></Link>
        </div>
      </section>
    </div>
  );
}