import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import AestheticIconBadge, { IconTone } from '@/components/AestheticIconBadge';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Building2,
  Check,
  Compass,
  Feather,
  HeartHandshake,
  Laptop,
  Mail,
  School,
  ShieldCheck,
  Sparkles,
  Timer,
} from 'lucide-react';

const PILLARS: {
  code: string;
  tagline: string;
  title: string;
  desc: string;
  focusAreas: string[];
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    code: 'Pillar 01',
    tagline: 'Muscle Memory & Flow',
    title: 'Motor-Neuron Handwriting',
    desc: 'We retrain grip posture, wrist relaxation, slant, and spacing so students write fast across full 3-hour exams without losing crisp legibility.',
    focusAreas: ['Ergonomic hold & zero cramping', 'Neat margins & readable letterforms'],
    tone: 'violet',
    icon: Feather,
  },
  {
    code: 'Pillar 02',
    tagline: 'Calm Under Clocks',
    title: 'Exam Taking Strategies',
    desc: 'Great answers fail when time runs out. Timed practice quizzes teach smart question selection, pacing discipline, and composed review habits.',
    focusAreas: ['Simulated countdown drills', 'Time-per-mark answer structuring'],
    tone: 'emerald',
    icon: Timer,
  },
  {
    code: 'Pillar 03',
    tagline: 'Smart Digital Readiness',
    title: 'Modern Tech Literacy',
    desc: 'Age-appropriate digital fluency helps learners use technology purposefully for study organization, research clarity, and safer online focus.',
    focusAreas: ['Organized study & note workflows', 'Practical AI-era study discernment'],
    tone: 'sky',
    icon: Laptop,
  },
  {
    code: 'Pillar 04',
    tagline: 'Poise & Articulation',
    title: 'Personality & Expression',
    desc: 'When written work looks clear and habits feel steady, students walk into classrooms, vivas, and stages speaking and writing with quiet pride.',
    focusAreas: ['Reflective writing & blog voice', 'Self-paced confidence habits'],
    tone: 'amber',
    icon: Sparkles,
  },
];

const VISION_COMMITMENTS: {
  title: string;
  detail: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    title: 'Cognitive Penmanship Standard',
    detail:
      'Restore pen-on-paper clarity as a brain-training habit that sharpens memory, neat CBSE/board sheet presentation, and original reasoning.',
    tone: 'violet',
    icon: Feather,
  },
  {
    title: 'Calm Exam Composure',
    detail:
      'Equip learners to finish 180-minute papers without wrist strain, illegible rush, or wasted minutes through structured mock discipline.',
    tone: 'emerald',
    icon: Timer,
  },
  {
    title: 'Transparent Home & Campus Bridge',
    detail:
      'Connect admin-curated courses, zoom-reviewed Handwriting Studio sheets (0–100 rubrics), and live school campus mentoring sessions.',
    tone: 'indigo',
    icon: School,
  },
  {
    title: 'Confident Future Expression',
    detail:
      'Blend foundational writing endurance with thoughtful digital literacy so students step confidently into classrooms, vivas, and careers.',
    tone: 'sky',
    icon: Sparkles,
  },
];

const STAKEHOLDERS: {
  tag: string;
  title: string;
  desc: string;
  outcomes: string[];
  href: string;
  cta: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    tag: 'Learners · Grades 4–12 & Beyond',
    title: 'Students & Aspirants',
    desc: 'Follow admin-curated courses, practice offline on ruled paper, upload scans cleanly, and celebrate verified course mastery certificates.',
    outcomes: ['Step-by-step drills & timed assessments', 'Personalized feedback out of 100'],
    href: '/courses',
    cta: 'Explore Courses',
    tone: 'indigo',
    icon: BookOpenCheck,
  },
  {
    tag: 'Evaluators & Faculty',
    title: 'Teachers & Mentors',
    desc: 'Inspect handwritten uploads with zoom and rotation precision, score rubrics transparently, and guide students through meaningful feedback.',
    outcomes: ['Dedicated handwriting evaluation desk', 'Share pedagogy insights on the blog'],
    href: '/handwriting',
    cta: 'Open Handwriting Studio',
    tone: 'violet',
    icon: Award,
  },
  {
    tag: 'Families & School Campuses',
    title: 'Parents & Institutions',
    desc: 'Partner with mentors for on-campus writing clinics and follow vetted education briefings bridging home routines with classroom readiness.',
    outcomes: ['On-campus workshops & assemblies', 'Transparent progress & skill tracking'],
    href: '/#campus-sessions',
    cta: 'Campus Mentoring Programs',
    tone: 'rose',
    icon: HeartHandshake,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-14">
        {/* Hero Statement */}
        <section className="text-center max-w-3xl mx-auto space-y-5">
          <div className="flex flex-col items-center gap-2 pb-1">
            <BrandLogo variant="badge" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7C3AED]">
              &quot;Beautiful Writing, Confident Minds&quot;
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Our Mission &amp; Work Specification
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
            Empowering Learners Through{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7C3AED] to-indigo-600">
              Strategy, Writing &amp; Skill
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            WRITE SOMETHING moves students beyond rote memorization by uniting legible rapid penmanship,
            strategic exam execution, modern tech literacy, and holistic poise across one verified ecosystem.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 text-xs font-bold">
            <span className="px-4 py-2 rounded-full bg-white border border-violet-200/80 text-slate-800 shadow-2xs">
              4 Core Skill Pillars
            </span>
            <span className="px-4 py-2 rounded-full bg-white border border-violet-200/80 text-slate-800 shadow-2xs">
              0–100 Mentor Rubrics
            </span>
            <span className="px-4 py-2 rounded-full bg-white border border-violet-200/80 text-[#7C3AED] shadow-2xs">
              Online Studio + School Campus Sessions
            </span>
          </div>
        </section>

        {/* Four Core Pillars */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                Four Core Pillars
              </span>
              <h2 className="text-2xl font-extrabold text-slate-950">
                What WRITE SOMETHING Focuses On
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#7C3AED]" /> Admin-Curated Curricula &amp; Briefings
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group bg-white p-6 rounded-3xl border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <AestheticIconBadge icon={Icon} tone={item.tone} size="md" />
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF8FF] border border-violet-100 text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                        {item.code}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.tagline}
                      </span>
                      <h3 className="font-extrabold text-slate-950 text-base mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>

                  <ul className="space-y-1.5 pt-3 border-t border-slate-100">
                    {item.focusAreas.map((area) => (
                      <li
                        key={area}
                        className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"
                      >
                        <span className="w-4 h-4 rounded-full bg-violet-100 border border-violet-200/80 text-[#7C3AED] flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" strokeWidth={2.8} />
                        </span>
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* From the Founder's Desk & Our Vision */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-[2rem] bg-white border border-violet-200/80 p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <AestheticIconBadge icon={Feather} tone="amber" size="md" interactive={false} />
                <span className="px-3 py-1 rounded-full bg-[#FAF8FF] border border-violet-200 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Founder&apos;s Desk
                </span>
              </div>

              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-violet-200/80 bg-slate-900 shadow-md shadow-violet-950/10">
                <Image
                  src="/images/founder-desk.jpg"
                  alt="From the Founder's Desk — WRITE SOMETHING"
                  fill
                  sizes="(max-width: 1024px) 100vw, 540px"
                  className="object-cover object-top"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
                <div className="absolute left-3.5 bottom-3 right-3.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white shadow-sm">
                    <Feather className="w-3 h-3 text-violet-300" strokeWidth={2} />
                    <span>From the Founder&apos;s Desk</span>
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-200 bg-slate-950/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                    WRITE SOMETHING
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">
                  From the Founder&apos;s Desk
                </h2>
                <p className="text-xs font-semibold text-[#7C3AED] mt-0.5">
                  Beautiful Writing, Confident Minds — Why Every Stroke Matters
                </p>
              </div>

              <blockquote className="px-4 py-3 rounded-2xl bg-[#FAF8FF] border-l-4 border-[#7C3AED] text-xs font-bold italic text-slate-800">
                &quot;Every learner carries bright ideas inside—our promise is to turn hesitant strokes into clear, confident expression under any exam clock.&quot;
              </blockquote>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Bright Indian students rarely fall short on understanding—they get held back by hand fatigue, hurried answer layouts, and unpracticed exam pacing. WRITE SOMETHING replaces frustration with structured motor-neuron penmanship, clean presentation habits, and honest mentor feedback so every script reflects true ability.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-500">Founder — WRITE SOMETHING</span>
              <a
                href="mailto:writesomething.in@gmail.com?subject=Message%20to%20the%20Founder's%20Desk%20%E2%80%94%20WRITE%20SOMETHING"
                className="inline-flex items-center gap-1.5 font-bold text-[#7C3AED] hover:underline"
              >
                <Mail className="w-3.5 h-3.5" strokeWidth={2} />
                <span>writesomething.in@gmail.com</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[2rem] bg-white border border-violet-200/80 p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <AestheticIconBadge icon={Compass} tone="violet" size="md" interactive={false} />
                <span className="px-3 py-1 rounded-full bg-[#FAF8FF] border border-violet-200 text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Firm Vision Charter
                </span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950">Our Vision</h2>
                <p className="text-xs font-semibold text-[#7C3AED] mt-0.5">
                  Shaping India&apos;s skill-first learning ecosystem for schools, families &amp; aspirants
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                We envision Indian classrooms and homes where readable rapid handwriting and calm exam planning work hand-in-hand with purposeful digital habits—elevating foundational skill building into lifelong confidence across school boards, colleges, and future workplaces.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {VISION_COMMITMENTS.map((item) => {
                  const VIcon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <AestheticIconBadge
                          icon={VIcon}
                          tone={item.tone}
                          size="xs"
                          interactive={false}
                        />
                        <h3 className="text-xs font-extrabold text-slate-950 leading-snug">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-500">WRITE SOMETHING Institutional Vision</span>
              <Link
                href="/#campus-sessions"
                className="inline-flex items-center gap-1 font-bold text-[#7C3AED] hover:underline"
              >
                <span>Campus Workshops</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Ecosystem Roles */}
        <section className="rounded-[2rem] bg-white border border-violet-200/80 p-8 sm:p-10 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              <Building2 className="w-4 h-4" strokeWidth={2} />
              <span>Built for the Complete Academic Circle</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <School className="w-4 h-4 text-[#7C3AED]" strokeWidth={2} /> Serving Individuals &amp; Campuses
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STAKEHOLDERS.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.title}
                  href={s.href}
                  className="group p-6 rounded-3xl bg-[#FAF8FF] border border-violet-100 hover:border-[#7C3AED] hover:bg-white shadow-2xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <AestheticIconBadge icon={Icon} tone={s.tone} size="sm" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                        {s.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors">
                      {s.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
                    <ul className="space-y-1.5 pt-1">
                      {s.outcomes.map((o) => (
                        <li
                          key={o}
                          className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"
                        >
                          <span className="w-4 h-4 rounded-full bg-violet-100 border border-violet-200/80 text-[#7C3AED] flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" strokeWidth={2.8} />
                          </span>
                          <span>{o}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7C3AED] pt-2 border-t border-violet-100/80">
                    <span>{s.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs text-slate-500 leading-relaxed">
                All structured courses, lesson modules, assessments, and research articles on WRITE
                SOMETHING are curated and published strictly by platform administrators to maintain clear quality benchmarks.
              </p>
              <a
                href="mailto:writesomething.in@gmail.com?subject=Enquiry%20%26%20Support%20%E2%80%94%20WRITE%20SOMETHING"
                className="inline-flex items-center gap-2 text-xs font-bold text-[#7C3AED] hover:underline"
              >
                <Mail className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Enquiry &amp; Support: writesomething.in@gmail.com</span>
              </a>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/courses"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-sm shadow-violet-600/20"
              >
                <span>Explore Courses</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/articles"
                className="px-5 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
              >
                Read Trend Articles
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
