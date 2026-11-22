import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, PlayCircle, ShieldCheck, Sparkles, Target, Trophy, Zap, Clock3, BarChart3, Star } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { meta } from "@/components/site-shell";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Smart chapter-wise MCQ practice and creative question exams for SSC students in Bangladesh."),
  component: Home,
});

function Home() {
  const { t, lang } = useLang();
  const features = [
    { icon: BookOpen, number: "01", title: t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন"), desc: t("Build confidence one chapter at a time with focused MCQ practice.", "নির্দিষ্ট অধ্যায়ের MCQ অনুশীলনের মাধ্যমে ধাপে ধাপে আত্মবিশ্বাস বাড়াও।"), tone: "blue" },
    { icon: Target, number: "02", title: t("Real exam experience", "বাস্তব পরীক্ষার অভিজ্ঞতা"), desc: t("Timed tests, question palette and a focused exam environment.", "সময়-নিয়ন্ত্রিত পরীক্ষা, প্রশ্ন প্যালেট ও বাস্তব পরীক্ষার পরিবেশ।"), tone: "cyan" },
    { icon: Trophy, number: "03", title: t("Track your progress", "নিজের অগ্রগতি দেখো"), desc: t("Review your results and discover where to improve next.", "ফলাফল বিশ্লেষণ করে কোথায় উন্নতি করতে হবে তা বুঝে নাও।"), tone: "amber" },
  ];
  return (
    <div className="overflow-hidden">
      <section className="bg-hero relative isolate overflow-hidden text-primary-foreground">
        <div className="pointer-events-none absolute -right-40 -top-44 h-[34rem] w-[34rem] rounded-full border border-white/[.08]" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-[26rem] w-[26rem] rounded-full border border-white/[.08]" />
        <div className="pointer-events-none absolute right-[15%] top-[20%] h-72 w-72 rounded-full bg-cyan-400/10 blur-[90px]" />
        <div className="page-container relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.08fr_.92fr] lg:gap-8 lg:py-24">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.08] px-3.5 py-2 text-[10px] font-extrabold tracking-[.13em] text-white/85 shadow-inner shadow-white/5 backdrop-blur"><Sparkles className="h-3.5 w-3.5 text-amber-300" />{t("YOUR SMART SSC PREPARATION PARTNER", "তোমার স্মার্ট এসএসসি প্রস্তুতির সঙ্গী")}</div>
            <h1 className="mt-7 max-w-2xl font-display text-[2.65rem] font-extrabold leading-[1.08] tracking-[-.055em] sm:text-5xl lg:text-[3.65rem]">
              {t("Prepare smarter.", "প্রস্তুতি হোক ")}<span className="block bg-gradient-to-r from-cyan-200 via-sky-200 to-emerald-200 bg-clip-text text-transparent">{t("Perform better.", "আরও স্মার্ট।")}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-7 text-white/70 sm:text-base sm:leading-8">{t("Practice SSC MCQs chapter by chapter, take timed exams and see exactly how far you have improved.", "অধ্যায়ভিত্তিক MCQ অনুশীলন করো, সময় ধরে পরীক্ষা দাও, আর নিজের উন্নতি নিজেই দেখো।")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/subjects" search={{ s: undefined }} className="group inline-flex items-center gap-2.5 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl shadow-black/15 transition duration-300 hover:-translate-y-1 hover:bg-cyan-50 hover:shadow-2xl"><PlayCircle className="h-4 w-4 text-blue-700" />{t("Start practicing", "অনুশীলন শুরু করো")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[.06] px-5 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-1 hover:border-white/35 hover:bg-white/[.12]">{t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}</Link>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-[11px] font-semibold text-white/60 sm:text-xs">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" />{t("Student-focused learning", "শিক্ষার্থীদের জন্য তৈরি")}</span>
              <span className="inline-flex items-center gap-2"><Zap className="h-4 w-4 text-amber-300" />{t("Instant exam feedback", "সাথে সাথে ফলাফল")}</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[440px] lg:mr-0">
            <div className="absolute -inset-7 rounded-[2.5rem] bg-cyan-300/10 blur-3xl" />
            <div className="absolute -right-5 -top-5 z-20 flex items-center gap-2 rounded-2xl border border-white/15 bg-[#102d60]/90 px-3.5 py-3 shadow-xl backdrop-blur-xl sm:-right-8"><span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-300/15 text-emerald-200"><CheckCircle2 className="h-4 w-4" /></span><span><span className="block text-[10px] font-bold text-white/55">{t("Your next goal", "পরবর্তী লক্ষ্য")}</span><span className="mt-0.5 block text-xs font-extrabold text-white">{t("Keep improving", "এগিয়ে যেতে থাকো")}</span></span></div>
            <div className="relative rounded-[1.8rem] border border-white/15 bg-white/[.09] p-4 shadow-[0_30px_90px_-25px_rgba(0,0,0,.5)] backdrop-blur-2xl sm:p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div><div className="text-[10px] font-extrabold uppercase tracking-[.17em] text-white/45">{t("YOUR STUDY SPACE", "তোমার পড়ার জায়গা")}</div><div className="mt-1.5 font-display text-lg font-extrabold tracking-tight">{t("Ready to level up?", "এগিয়ে যেতে প্রস্তুত?")}</div></div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-cyan-300/25 to-blue-300/10 text-cyan-100 ring-1 ring-white/10"><GraduationCap className="h-6 w-6" /></div>
              </div>
              <div className="mt-4 rounded-2xl border border-white/[.08] bg-[#061735]/55 p-4 sm:p-5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-white/55"><span>{t("Today's focus", "আজকের লক্ষ্য")}</span><span className="rounded-full bg-emerald-300/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">{t("Start now", "এখনই শুরু")}</span></div>
                <div className="mt-3 text-[22px] font-extrabold leading-tight tracking-tight sm:text-2xl">{t("One chapter at a time.", "একবারে একটি অধ্যায়।")}</div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-300" /></div>
                <div className="mt-2 text-right text-[10px] font-medium text-white/40">{t("Your progress starts here", "তোমার প্রস্তুতি শুরু হোক এখান থেকে")}</div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:bg-white/[.08]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-300/10 text-cyan-200"><BookOpen className="h-[18px] w-[18px]" /></span><div className="mt-3 text-sm font-extrabold">{t("Practice", "অনুশীলন")}</div><div className="mt-1 text-[11px] text-white/45">{t("Learn at your pace", "নিজের গতিতে শেখো")}</div></div>
                <div className="rounded-2xl border border-white/10 bg-white/[.045] p-4 transition hover:bg-white/[.08]"><span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-300/10 text-amber-200"><Trophy className="h-[18px] w-[18px]" /></span><div className="mt-3 text-sm font-extrabold">{t("Exams", "পরীক্ষা")}</div><div className="mt-1 text-[11px] text-white/45">{t("Test your skills", "নিজেকে যাচাই করো")}</div></div>
              </div>
              <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-emerald-300/10 bg-emerald-300/[.07] px-3.5 py-3 text-[11px] font-semibold text-emerald-100/80"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />{t("Every attempt helps you improve.", "প্রতিটি চেষ্টাই তোমাকে এগিয়ে নেবে।")}</div>
            </div>
            <div className="absolute -bottom-5 -left-5 z-20 hidden items-center gap-2 rounded-2xl border border-white/15 bg-[#102d60]/90 px-3.5 py-3 shadow-xl backdrop-blur-xl sm:flex"><span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-300/15 text-amber-200"><Star className="h-4 w-4 fill-current" /></span><span className="text-xs font-extrabold text-white">{t("Learn. Practice. Succeed.", "শেখো। অনুশীলন করো। সফল হও।")}</span></div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </section>

      <section className="page-container py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center"><p className="eyebrow">{t("A BETTER WAY TO PREPARE", "প্রস্তুতির নতুন অভিজ্ঞতা")}</p><h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] text-foreground sm:text-3xl">{t("Everything you need to study with confidence", "আত্মবিশ্বাসের সঙ্গে প্রস্তুতির জন্য যা প্রয়োজন")}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{t("A focused learning experience designed around the way SSC students prepare.", "এসএসসি শিক্ষার্থীদের প্রস্তুতির কথা মাথায় রেখে সাজানো একটি সহজ ও কার্যকর প্ল্যাটফর্ম।")}</p></div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, number, title, desc, tone }) => <article key={title} className="surface-card group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-6 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl">
            <div className="absolute right-5 top-5 font-display text-3xl font-extrabold tracking-tight text-muted/70">{number}</div>
            <div className={`grid h-12 w-12 place-items-center rounded-2xl transition duration-300 group-hover:scale-110 ${tone === "blue" ? "bg-blue-500/10 text-blue-600 dark:text-blue-300" : tone === "cyan" ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" : "bg-amber-500/10 text-amber-700 dark:text-amber-300"}`}><Icon className="h-5 w-5" /></div>
            <h3 className="mt-5 text-base font-extrabold tracking-tight text-foreground">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{desc}</p>
            <div className="mt-5 inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[.13em] text-primary">{t("MADE FOR YOUR SUCCESS", "তোমার সাফল্যের জন্য")}<ArrowRight className="h-3 w-3 transition group-hover:translate-x-1" /></div>
          </article>)}
        </div>
      </section>

      <section className="section-tint border-y border-border/60">
        <div className="page-container py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div><p className="eyebrow">{t("EXPLORE YOUR SUBJECTS", "বিষয় বেছে নাও")}</p><h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] text-foreground sm:text-3xl">{t("Choose where to begin", "শুরু করো তোমার পছন্দের বিষয় দিয়ে")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Your next study session is just one click away.", "তোমার পরবর্তী পড়া শুরু করতে আর মাত্র এক ক্লিক।")}</p></div>
            <Link to="/subjects" search={{ s: undefined }} className="group inline-flex items-center gap-2 rounded-xl border border-border/70 bg-card px-4 py-2.5 text-xs font-extrabold text-foreground shadow-sm transition hover:border-primary/25 hover:text-primary">{t("View all subjects", "সব বিষয় দেখো")}<ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {subjects.map(s => <Link key={s.id} to="/subjects" search={{ s: s.id }} className="interactive-card group rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-2xl transition duration-300 group-hover:scale-110 group-hover:bg-primary/10">{s.icon}</div>
              <div className="mt-3 text-[13px] font-extrabold leading-snug text-foreground">{lang === "bn" ? s.bn : s.en}</div>
              <div className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground transition group-hover:text-primary">{t("Explore", "দেখো")}<ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" /></div>
            </Link>)}
          </div>
        </div>
      </section>

      <section className="page-container py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-hero px-6 py-9 text-primary-foreground shadow-xl shadow-primary/15 sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10" /><div className="pointer-events-none absolute right-20 top-0 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="max-w-xl"><div className="inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-cyan-200"><BarChart3 className="h-4 w-4" />{t("YOUR JOURNEY STARTS HERE", "তোমার যাত্রা শুরু এখানেই")}</div><h2 className="mt-3 font-display text-2xl font-extrabold tracking-[-.035em] sm:text-3xl">{t("Your SSC success story starts today.", "তোমার এসএসসি সাফল্যের যাত্রা শুরু হোক আজই।")}</h2><p className="mt-2 text-sm leading-6 text-white/65">{t("Create your free account and make every practice count.", "ফ্রি অ্যাকাউন্ট খুলে প্রতিটি অনুশীলনকে কাজে লাগাও।")}</p></div>
            <Link to="/register" className="group inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:-translate-y-1 hover:bg-cyan-50">{t("Get started free", "ফ্রি শুরু করো")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
