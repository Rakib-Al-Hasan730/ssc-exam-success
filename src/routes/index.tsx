import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, PlayCircle, ShieldCheck, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { subjects } from "@/lib/data";
import { btn, btnLight, meta } from "@/components/site-shell";

export const Route = createFileRoute("/")({
  head: () => meta("Online SSC Exams", "Smart chapter-wise MCQ practice and creative question exams for SSC students in Bangladesh."),
  component: Home,
});

function Home() {
  const { t, lang } = useLang();
  const features = [
    { icon: BookOpen, title: t("Chapter-wise practice", "অধ্যায়ভিত্তিক অনুশীলন"), desc: t("Build confidence one chapter at a time.", "একটি একটি অধ্যায় শেষ করে আত্মবিশ্বাস বাড়াও।") },
    { icon: Target, title: t("Real exam experience", "বাস্তব পরীক্ষার অভিজ্ঞতা"), desc: t("Timed tests, question palette and instant results.", "সময়-নিয়ন্ত্রিত পরীক্ষা, প্রশ্ন প্যালেট ও তাৎক্ষণিক ফলাফল।") },
    { icon: Trophy, title: t("Track your progress", "নিজের অগ্রগতি দেখো"), desc: t("Review answers and understand where to improve.", "উত্তর যাচাই করে দুর্বল জায়গাগুলো খুঁজে নাও।") },
  ];
  return (
    <div className="overflow-hidden">
      <section className="relative isolate bg-hero text-primary-foreground">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:py-24">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white/90 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-cyan-200" />
              {t("YOUR SMART SSC PREPARATION PARTNER", "তোমার স্মার্ট এসএসসি প্রস্তুতির সঙ্গী")}
            </div>
            <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
              {t("Prepare smarter. ", "প্রস্তুতি হোক ")}<span className="text-cyan-200">{t("Perform better.", "আরও স্মার্ট।")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
              {t("Practice SSC MCQs chapter by chapter, take timed exams and see exactly how far you have improved.", "অধ্যায়ভিত্তিক MCQ অনুশীলন করো, সময় ধরে পরীক্ষা দাও, আর নিজের উন্নতি নিজেই দেখো।")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/subjects" search={{ s: undefined }} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-cyan-50">
                <PlayCircle className="h-4 w-4" />{t("Start practicing", "অনুশীলন শুরু করো")}<ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">
                {t("Create free account", "ফ্রি অ্যাকাউন্ট খোলো")}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-white/65">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-300" />{t("Student-focused learning", "শিক্ষার্থীদের জন্য তৈরি")}</span>
              <span className="inline-flex items-center gap-1.5"><Zap className="h-4 w-4 text-amber-200" />{t("Instant exam feedback", "সাথে সাথে ফলাফল")}</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-5 rounded-[2rem] bg-cyan-300/10 blur-2xl" />
            <div className="relative rounded-[1.75rem] border border-white/15 bg-white/10 p-4 shadow-2xl shadow-slate-950/20 backdrop-blur-xl sm:p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div><div className="text-xs font-semibold text-white/60">{t("YOUR STUDY SPACE", "তোমার পড়ার জায়গা")}</div><div className="mt-1 font-display text-lg font-bold">{t("Ready to level up?", "এগিয়ে যেতে প্রস্তুত?")}</div></div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-cyan-200/15 text-cyan-100"><GraduationCap className="h-6 w-6" /></div>
              </div>
              <div className="mt-4 rounded-2xl bg-slate-950/20 p-4">
                <div className="flex items-center justify-between text-xs text-white/65"><span>{t("Today's focus", "আজকের লক্ষ্য")}</span><span className="rounded-full bg-emerald-300/15 px-2.5 py-1 font-semibold text-emerald-200">{t("Start now", "এখনই শুরু")}</span></div>
                <div className="mt-3 text-2xl font-extrabold">{t("One chapter at a time.", "একবারে একটি অধ্যায়।")}</div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300" /></div>
                <div className="mt-2 text-right text-[11px] text-white/50">{t("Your progress starts here", "তোমার প্রস্তুতি শুরু হোক এখান থেকে")}</div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><BookOpen className="h-5 w-5 text-cyan-200" /><div className="mt-3 text-sm font-bold">{t("Practice", "অনুশীলন")}</div><div className="mt-1 text-xs text-white/55">{t("Learn at your pace", "নিজের গতিতে শেখো")}</div></div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><Trophy className="h-5 w-5 text-amber-200" /><div className="mt-3 text-sm font-bold">{t("Exams", "পরীক্ষা")}</div><div className="mt-1 text-xs text-white/55">{t("Test your skills", "নিজেকে যাচাই করো")}</div></div>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-xs text-white/65"><CheckCircle2 className="h-4 w-4 text-emerald-300" />{t("Every attempt helps you improve.", "প্রতিটি চেষ্টাই তোমাকে এগিয়ে নেবে।")}</div>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-accent">{t("A better way to prepare", "প্রস্তুতির নতুন অভিজ্ঞতা")}</p>
          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">{t("Everything you need to study with confidence", "আত্মবিশ্বাসের সঙ্গে প্রস্তুতির জন্য যা প্রয়োজন")}</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("A focused learning experience designed around the way SSC students prepare.", "এসএসসি শিক্ষার্থীদের প্রস্তুতির কথা মাথায় রেখে সাজানো একটি সহজ ও কার্যকর প্ল্যাটফর্ম।")}</p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {features.map(({icon: Icon,title,desc},i) => <div key={title} className="group rounded-2xl border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-card"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="h-5 w-5" /></div><div className="mt-5 text-lg font-bold text-primary">{title}</div><p className="mt-2 text-sm leading-6 text-muted-foreground">{desc}</p><div className="mt-5 text-xs font-bold text-accent">{t("MADE FOR YOUR SUCCESS", "তোমার সাফল্যের জন্য")}</div></div>)}
        </div>
      </section>

      <section className="border-y bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-accent">{t("Explore your subjects", "বিষয় বেছে নাও")}</p><h2 className="mt-2 font-display text-2xl font-extrabold text-primary sm:text-3xl">{t("Choose where to begin", "শুরু করো তোমার পছন্দের বিষয় দিয়ে")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Your next study session is just one click away.", "তোমার পরবর্তী পড়া শুরু করতে আর মাত্র এক ক্লিক।")}</p></div>
            <Link to="/subjects" search={{s:undefined}} className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-accent">{t("View all subjects", "সব বিষয় দেখো")}<ArrowRight className="h-4 w-4"/></Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {subjects.map((s) => <Link key={s.id} to="/subjects" search={{ s: s.id }} className="group rounded-2xl border bg-card p-4 transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-card"><div className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-2xl transition group-hover:scale-105">{s.icon}</div><div className="mt-3 text-sm font-bold text-foreground">{lang === "bn" ? s.bn : s.en}</div><div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground group-hover:text-accent">{t("Explore", "দেখো")}<ArrowRight className="h-3 w-3"/></div></Link>)}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-hero p-7 text-primary-foreground sm:flex-row sm:items-center sm:p-9">
          <div><h2 className="font-display text-2xl font-extrabold">{t("Your SSC success story starts today.", "তোমার এসএসসি সাফল্যের যাত্রা শুরু হোক আজই।")}</h2><p className="mt-2 text-sm text-white/70">{t("Create your free account and make every practice count.", "ফ্রি অ্যাকাউন্ট খুলে প্রতিটি অনুশীলনকে কাজে লাগাও।")}</p></div>
          <Link to="/register" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 transition hover:bg-cyan-50">{t("Get started free", "ফ্রি শুরু করো")}<ArrowRight className="h-4 w-4"/></Link>
        </div>
      </section>
    </div>
  );
}
