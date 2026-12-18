import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, BookText, Languages, Calculator, Atom, FlaskConical, Dna, Monitor, Ruler, ShieldCheck, Target, Trophy, Zap, Clock3, BarChart3, FileText } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { meta } from "@/components/site-shell";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Smart chapter-wise MCQ practice and creative question exams for SSC students in Bangladesh."),
  component: Home,
});

const subjectIcons: Record<string, typeof BookOpen> = { bangla: BookText, english: Languages, math: Calculator, physics: Atom, chemistry: FlaskConical, biology: Dna, ict: Monitor, hmath: Ruler };


function HomeStatCount({ value }: { value: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCount(value); return; }
    let frame = 0;
    const steps = 24;
    const timer = window.setInterval(() => {
      frame += 1;
      setCount(Math.round(value * Math.min(frame / steps, 1)));
      if (frame >= steps) window.clearInterval(timer);
    }, 28);
    return () => window.clearInterval(timer);
  }, [value]);
  return <span className="tabular-nums">{count.toLocaleString()}</span>;
}

function Home() {
  const { t, lang } = useLang();
  const { user } = useAuth();
  const features = [
    { icon: BookOpen, number: "01", title: t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন"), desc: t("Build confidence one chapter at a time with focused MCQ practice.", "নির্দিষ্ট অধ্যায়ের MCQ অনুশীলনের মাধ্যমে ধাপে ধাপে আত্মবিশ্বাস বাড়াও।"), tone: "blue" },
    { icon: Target, number: "02", title: t("Real exam experience", "বাস্তব পরীক্ষার অভিজ্ঞতা"), desc: t("Timed tests, simple Previous/Next navigation and a focused exam environment.", "সময়-নিয়ন্ত্রিত পরীক্ষা, সহজে আগের ও পরের প্রশ্নে যাওয়ার ব্যবস্থা এবং বাস্তব পরীক্ষার পরিবেশ।"), tone: "cyan" },
    { icon: Trophy, number: "03", title: t("Track your progress", "নিজের অগ্রগতি দেখো"), desc: t("Review your results and discover where to improve next.", "ফলাফল বিশ্লেষণ করে কোথায় উন্নতি করতে হবে তা বুঝে নাও।"), tone: "amber" },
  ];
  return (
    <div className="overflow-hidden">
      <section className="home-hero home-editorial-hero relative isolate overflow-hidden" lang={lang}>
        <div className="page-container home-editorial-grid relative grid items-center gap-8 lg:grid-cols-[.94fr_1.06fr] lg:gap-14">
          <div className="home-hero-copy home-editorial-copy relative z-10">
            <p className="home-editorial-kicker">{t("RAKIB’S EDUCATION  ·  SSC PREPARATION", "RAKIB’S EDUCATION  ·  এসএসসি প্রস্তুতি")}</p>
            <h1 className="home-hero-title mt-5 max-w-xl font-display font-extrabold tracking-[-.045em]">
              {t("A better way to prepare for SSC.", "এসএসসি প্রস্তুতি হোক আরও গোছানো।")}
            </h1>
            <p className="home-editorial-description mt-5 max-w-lg">
              {t("Practice chapter by chapter, take timed exams and understand your progress — all in one place.", "অধ্যায়ভিত্তিক অনুশীলন করো, সময় ধরে পরীক্ষা দাও এবং নিজের অগ্রগতি বুঝে নাও—সব এক জায়গায়।")}
            </p>
            <div className="home-hero-actions home-editorial-actions mt-7 flex flex-wrap items-center gap-3">
              <Link to="/subjects" search={{ s: undefined }} className="home-hero-cta home-editorial-primary group inline-flex min-h-12 items-center gap-2.5 rounded-xl px-5 py-3 text-sm font-extrabold transition">
                {t(user ? "Continue practicing" : "Start practicing", user ? "অনুশীলন চালিয়ে যাও" : "অনুশীলন শুরু করো")}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link to={user ? "/dashboard" : "/register"} className="home-editorial-secondary inline-flex min-h-12 items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition">
                {user ? t("Go to dashboard", "ড্যাশবোর্ডে যাও") : t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="home-editorial-proof mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
              <span><BookOpen className="h-4 w-4" />{t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন")}</span>
              <span><Clock3 className="h-4 w-4" />{t("Timed exams", "সময়-নিয়ন্ত্রিত পরীক্ষা")}</span>
              <span><BarChart3 className="h-4 w-4" />{t("Progress reports", "অগ্রগতির রিপোর্ট")}</span>
            </div>
          </div>

          <div className="home-editorial-visual relative mx-auto w-full max-w-[560px] lg:ml-auto">
            <div className="home-editorial-photo-frame relative overflow-hidden rounded-[1.65rem]">
              <img
                src="https://images.pexels.com/photos/20754865/pexels-photo-20754865/free-photo-of-a-schoolboy-wearing-a-traditional-cap-sitting-at-the-desk-in-a-classroom.jpeg?auto=compress&dpr=1&h=1100&w=900"
                alt={t("A Bangladeshi schoolboy concentrating on his schoolwork at a classroom desk.", "শ্রেণিকক্ষে মনোযোগ দিয়ে পড়াশোনা করছে একজন বাংলাদেশি স্কুলশিক্ষার্থী।")}
                className="home-editorial-photo h-full w-full object-cover"
                width={900}
                height={1100}
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
              <div className="home-editorial-photo-caption">
                <span className="home-editorial-caption-mark"><BookOpen className="h-4 w-4" /></span>
                <span><strong>{t("Every chapter counts.", "প্রতিটি অধ্যায় গুরুত্বপূর্ণ।")}</strong><small>{t("Make your preparation consistent.", "নিয়মিত প্রস্তুতিই এগিয়ে রাখে।")}</small></span>
              </div>
            </div>
            <p className="home-editorial-photo-credit">{t("Photo", "ছবি")}: <a href="https://www.pexels.com/photo/a-schoolboy-wearing-a-traditional-cap-sitting-at-the-desk-in-a-classroom-20754865/" target="_blank" rel="noreferrer">Moktader Billah / Pexels</a></p>
          </div>
        </div>
      </section>

      <section className="home-benefit-strip page-container" aria-label={t("Learning benefits", "শেখার সুবিধা")}>
        <div className="home-benefit-item"><span className="home-benefit-icon home-benefit-icon-green"><ShieldCheck className="h-4 w-4" /></span><span>{t("Student-focused learning", "শিক্ষার্থীদের জন্য তৈরি")}</span></div>
        <div className="home-benefit-item"><span className="home-benefit-icon home-benefit-icon-amber"><Zap className="h-4 w-4" /></span><span>{t("Instant exam feedback", "সাথে সাথে ফলাফল")}</span></div>
        <div className="home-benefit-item home-benefit-count"><span className="home-benefit-icon home-benefit-icon-blue"><BookOpen className="h-4 w-4" /></span><span><strong><HomeStatCount value={subjects.length} /></strong> {t("subjects to explore", "টি বিষয় অনুশীলনের জন্য")}</span></div>
      </section>

      <section className="quick-subjects-section" aria-label={t("Quick subjects", "দ্রুত বিষয় নির্বাচন")}>
        <div className="quick-subjects-row">
          {subjects.map((subject) => <Link key={subject.id} to="/subjects" search={{ s: subject.id }} className={`quick-subject-chip quick-subject-${subject.id}`}>
            <span className="quick-subject-dot" aria-hidden="true" />
            <span>{lang === "bn" ? subject.bn : subject.en}</span>
          </Link>)}
        </div>
      </section>

      <section className="learning-path-stage page-container py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{t("FIND YOUR BEST WAY TO LEARN", "তোমার শেখার পথ বেছে নাও")}</p>
          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.04em] text-foreground sm:text-3xl">{t("Choose Your Learning Path", "তোমার পছন্দের শেখার পথ বেছে নাও")}</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("Whether you want to practice, take an exam or track your progress — start your journey here.", "অনুশীলন, পরীক্ষা কিংবা নিজের অগ্রগতি দেখা—তোমার প্রস্তুতি শুরু হোক এখান থেকে।")}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: BookOpen, number: "01", title: t("Subject-wise Practice", "বিষয়ভিত্তিক অনুশীলন"), desc: t("Explore your SSC subjects and build a strong foundation.", "এসএসসির বিষয়গুলো বেছে নিয়ে প্রস্তুতির ভিত্তি মজবুত করো।"), note: t("Explore all subjects", "সব বিষয় দেখো"), to: "/subjects" as const, search: { s: undefined }, theme: "blue" },
            { icon: Target, number: "02", title: t("Chapter-wise MCQ", "অধ্যায়ভিত্তিক MCQ"), desc: t("Focus on one chapter, practice questions and improve step by step.", "একটি অধ্যায় ধরে MCQ অনুশীলন করো, ধাপে ধাপে উন্নতি করো।"), note: t("Start practicing", "অনুশীলন শুরু করো"), to: "/subjects" as const, search: { s: undefined }, theme: "violet" },
            { icon: Clock3, number: "03", title: t("Live Examination", "লাইভ পরীক্ষা"), desc: t("Challenge yourself with timed exams and a real exam environment.", "সময় ধরে পরীক্ষা দিয়ে বাস্তব পরীক্ষার অভিজ্ঞতা নাও।"), note: t("Find an exam", "পরীক্ষা খুঁজে নাও"), to: "/subjects" as const, search: { s: undefined }, theme: "teal" },
            { icon: FileText, number: "04", title: t("Creative Questions", "সৃজনশীল প্রশ্ন"), desc: t("Practice CQ questions and prepare structured written answers.", "সৃজনশীল প্রশ্ন অনুশীলন করে লিখিত উত্তরের প্রস্তুতি নাও।"), note: t("Explore CQ practice", "CQ অনুশীলন করো"), to: "/exam/cq" as const, search: { s: "physics" }, theme: "amber" },
          ].map(({ icon: Icon, number, title, desc, note, to, search, theme }) => (
            <Link key={number} to={to} search={search} className={`learning-path-card learning-path-${theme} group relative flex min-h-[260px] flex-col overflow-hidden rounded-[1.6rem] border p-6 sm:p-7`}>
              <span className="learning-path-orb pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full" />
              <span className="relative flex items-center justify-between">
                <span className="learning-path-icon grid h-14 w-14 place-items-center rounded-2xl shadow-sm transition duration-500"><Icon className="h-6 w-6" /></span>
                <span className="font-display text-3xl font-extrabold tracking-tight opacity-20">{number}</span>
              </span>
              <span className="relative mt-7 block font-display text-lg font-extrabold tracking-tight">{title}</span>
              <span className="relative mt-2 block text-[13px] leading-6 opacity-70">{desc}</span>
              <span className="relative mt-auto flex items-center justify-between pt-6 text-xs font-extrabold">
                <span>{note}</span>
                <span className="learning-path-arrow grid h-9 w-9 place-items-center rounded-full transition duration-500"><ArrowUpRight className="h-4 w-4" /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="page-container py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{t("A SIMPLE WAY TO GET BETTER", "সহজ তিন ধাপে আরও ভালো প্রস্তুতি")}</p>
          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.04em] text-foreground sm:text-3xl">{t("How your preparation works", "যেভাবে এগোবে তোমার প্রস্তুতি")}</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("A clear routine that turns practice into measurable progress.", "নিয়মিত অনুশীলনকে ধাপে ধাপে উন্নতিতে বদলে দেওয়ার সহজ পদ্ধতি।")}</p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, number, title, desc, tone }) => (
            <article key={number} className="how-step-card group relative overflow-hidden rounded-[22px] border border-border/70 bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className="flex items-center justify-between">
                <span className={`how-step-icon how-step-${tone} grid h-12 w-12 place-items-center rounded-2xl text-white shadow-lg`}><Icon className="h-5 w-5" /></span>
                <span className="font-display text-3xl font-extrabold tracking-tight text-slate-200">{number}</span>
              </div>
              <h3 className="mt-6 font-display text-lg font-extrabold text-foreground">{title}</h3>
              <p className="mt-2 text-[14px] leading-7 text-muted-foreground">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="subject-card-stage section-tint border-y border-border/60">
        <div className="page-container py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div><p className="eyebrow">{t("EXPLORE YOUR SUBJECTS", "বিষয় বেছে নাও")}</p><h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] text-foreground sm:text-3xl">{t("Choose where to begin", "শুরু করো তোমার পছন্দের বিষয় দিয়ে")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Your next study session is just one click away.", "তোমার পরবর্তী পড়া শুরু করতে আর মাত্র এক ক্লিক।")}</p></div>
            <Link to="/subjects" search={{ s: undefined }} className="group inline-flex items-center gap-2 rounded-xl border border-border/70 bg-card px-4 py-2.5 text-xs font-extrabold text-foreground shadow-sm transition hover:border-primary/25 hover:text-primary">{t("View all subjects", "সব বিষয় দেখো")}<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></Link>
          </div>
          <div className="home-subject-grid mt-8 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {subjects.map((s, index) => { const SubjectIcon = subjectIcons[s.id] ?? BookOpen; return <Link key={s.id} to="/subjects" search={{ s: s.id }} className={`subject-mini-card subject-tone-${index % 8} interactive-card group rounded-2xl border p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lg`}>
              <span className="subject-mini-number">{String(index + 1).padStart(2, "0")}</span>
              <div className="subject-mini-icon"><SubjectIcon className="h-[26px] w-[26px]" strokeWidth={1.9} /></div>
              <div className="subject-mini-title mt-4 text-xl font-bold leading-snug">{lang === "bn" ? s.bn : s.en}</div>
              <p className="subject-mini-description mt-2">{t("Explore lessons and build confidence in this subject.", "এই বিষয়ের পাঠ অন্বেষণ করো এবং আত্মবিশ্বাস বাড়াও।")}</p>
              <div className="subject-mini-chips mt-4 flex flex-wrap gap-2"><span>{t("Chapters", "অধ্যায়")}</span><span>{t("MCQ practice", "MCQ অনুশীলন")}</span></div>
              <div className="subject-mini-meta mt-auto inline-flex items-center gap-1 pt-5 text-sm font-bold transition">{t("Explore", "দেখো")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1.5" /></div>
            </Link>; })}
          </div>
        </div>
      </section>


      <section className="home-founder-section page-container py-14 sm:py-18">
        <div className="home-founder-about grid items-center gap-8 overflow-hidden rounded-[1.8rem] border border-slate-200/70 bg-white/85 p-5 shadow-[0_18px_55px_-35px_rgba(20,40,80,.28)] backdrop-blur sm:grid-cols-[minmax(260px,1fr)_1.1fr] sm:gap-10 sm:p-8 lg:p-10">
          <div className="home-founder-about-image overflow-hidden rounded-[1.35rem]">
            <img src="/rakib-portrait.webp" alt="Founder of RAKIB’S EDUCATION" className="aspect-[4/5] w-full object-cover object-[center_35%]" loading="lazy" />
          </div>
          <div className="py-2">
            <p className="eyebrow">{t("A NOTE FROM THE FOUNDER", "প্রতিষ্ঠাতার পক্ষ থেকে")}</p>
            <h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] text-foreground sm:text-3xl">{t("Built with students in mind.", "শিক্ষার্থীদের কথা ভেবেই তৈরি।")}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">{t("RAKIB’S EDUCATION is created to make SSC preparation more organized, accessible and focused. The goal is simple: help students practice consistently, understand their progress and prepare with confidence.", "RAKIB’S EDUCATION তৈরি করা হয়েছে এসএসসি প্রস্তুতিকে আরও গোছানো, সহজলভ্য ও মনোযোগী করার জন্য। লক্ষ্য একটাই—নিয়মিত অনুশীলন, নিজের অগ্রগতি বোঝা এবং আত্মবিশ্বাসের সঙ্গে পরীক্ষার প্রস্তুতি নেওয়া।")}</p>
            <div className="mt-6 border-l-2 border-cyan-500 pl-4">
              <p className="font-display text-lg font-extrabold text-slate-800">RAKIB AL HASAN</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[.13em] text-slate-500">{t("Founder · RAKIB’S EDUCATION", "প্রতিষ্ঠাতা · RAKIB’S EDUCATION")}</p>
              <p className="mt-2 text-sm font-medium leading-6 text-slate-600">Department of Information and Communication Engineering<br />পাবনা বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-600">
                <a className="transition hover:text-cyan-700" href="tel:+8801836351996">01836351996</a>
                <a className="transition hover:text-cyan-700" href="mailto:srakibulislam730@gmail.com">srakibulislam730@gmail.com</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="page-container py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-hero px-6 py-9 text-primary-foreground shadow-xl shadow-primary/15 sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" /><div className="pointer-events-none absolute right-20 top-0 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl"><div className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-cyan-200"><BarChart3 className="h-4 w-4" />{t("YOUR JOURNEY STARTS HERE", "তোমার যাত্রা শুরু এখানেই")}</div><h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] sm:text-3xl">{t("Your SSC success story starts today.", "তোমার এসএসসি সাফল্যের যাত্রা শুরু হোক আজই।")}</h2><p className="mt-2 text-sm leading-6 text-white/65">{t("Create your free account and make every practice count.", "ফ্রি অ্যাকাউন্ট খুলে প্রতিটি অনুশীলনকে কাজে লাগাও।")}</p></div>
            <Link to={user ? "/dashboard" : "/register"} className="group inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#12306E] shadow-lg transition hover:-translate-y-1 hover:bg-cyan-50">{user ? t("Go to dashboard", "ড্যাশবোর্ডে যাও") : t("Get started free", "ফ্রি শুরু করো")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
          </div>
        </div>
      </section>

      <section className="home-founder-signoff page-container pb-8 sm:pb-10">
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200/70 bg-white/75 px-4 py-3 shadow-sm">
          <img src="/rakib-portrait.webp" alt="" className="h-11 w-11 rounded-full object-cover object-[center_30%] ring-2 ring-white shadow" loading="lazy" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-800">RAKIB AL HASAN</p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-slate-500">{t("Founder of RAKIB’S EDUCATION", "RAKIB’S EDUCATION-এর প্রতিষ্ঠাতা")}</p>
          </div>
          <span className="ml-2 h-1.5 w-1.5 rounded-full bg-cyan-500" />
        </div>
      </section>
    </div>
  );
}
