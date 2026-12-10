'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import BrandLogo from '@/components/BrandLogo';
import AestheticIconBadge, { IconTone } from '@/components/AestheticIconBadge';
import { ArticleResponse, AUDIENCE_META, TOPIC_META } from '@/types/article';
import { CourseResponse } from '@/types/course';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  Feather,
  GraduationCap,
  HeartHandshake,
  Mail,
  Newspaper,
  Quote,
  School,
  Sparkles,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react';

interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  tag: string;
  headline: string;
  highlight: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  thumbTitle: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'courses',
    image: '/images/hero-mentor.jpg',
    alt: 'Mentor guiding students in a modern sunlit classroom',
    tag: 'Structured Curricula',
    headline: 'Empowering Education',
    highlight: 'Through Strategy & Skill',
    description:
      'Learn beyond textbook memorization with guided video courses, clear lesson milestones, and verified skill progress.',
    primaryCtaLabel: 'Explore Courses',
    primaryCtaHref: '/courses',
    secondaryCtaLabel: 'Join Free',
    secondaryCtaHref: '/register',
    thumbTitle: 'Guided Courses',
  },
  {
    id: 'handwriting',
    image: '/images/slide-handwriting.jpg',
    alt: 'Student practicing neat legible cursive handwriting on lined paper',
    tag: 'Handwriting Studio',
    headline: 'Master Legible Speed',
    highlight: '& Exam Endurance',
    description:
      'Build effortless penmanship, ergonomic grip, and clear written presentation reviewed directly by expert mentors.',
    primaryCtaLabel: 'Open Handwriting Studio',
    primaryCtaHref: '/handwriting',
    secondaryCtaLabel: 'Browse Drills',
    secondaryCtaHref: '/handwriting/exercises',
    thumbTitle: 'Handwriting Studio',
  },
  {
    id: 'exams',
    image: '/images/slide-exams.jpg',
    alt: 'Student preparing calmly for timed digital assessments on a laptop',
    tag: 'Exam Strategy',
    headline: 'Conquer Timed Exams',
    highlight: 'With Calm Precision',
    description:
      'Practice simulated online quizzes with live timers, instant score breakdowns, and measurable mastery tracking.',
    primaryCtaLabel: 'Practice Quizzes',
    primaryCtaHref: '/quizzes',
    secondaryCtaLabel: 'Explore Courses',
    secondaryCtaHref: '/courses',
    thumbTitle: 'Timed Exams',
  },
  {
    id: 'trends',
    image: '/images/slide-trends.jpg',
    alt: 'Student, parent, and educator collaborating over modern education insights',
    tag: 'Education & Skills Dispatch',
    headline: 'Insights for Students,',
    highlight: 'Teachers & Parents',
    description:
      'Read curated trend briefings on study science, AI fluency, and modern learning habits tailored for every role.',
    primaryCtaLabel: 'Read Trend Articles',
    primaryCtaHref: '/articles',
    secondaryCtaLabel: 'Community Blog',
    secondaryCtaHref: '/blog',
    thumbTitle: 'Trends & Insights',
  },
];

const CORE_FEATURES: {
  tag: string;
  title: string;
  desc: string;
  highlights: string[];
  href: string;
  cta: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    tag: 'Structured Mastery',
    title: 'Courses & Video Lessons',
    desc: 'Master penmanship mechanics, exam execution, tech literacy, and expressive poise through carefully paced chapter sequences.',
    highlights: ['Cinema video player & guided notes', 'Verified completion certificates'],
    href: '/courses',
    cta: 'Browse Courses',
    tone: 'indigo',
    icon: BookOpenCheck,
  },
  {
    tag: 'Motor-Neuron Craft',
    title: 'Handwriting Studio',
    desc: 'Turn slow, tiring handwriting into crisp, rhythmic flow with sheet practice and personalized feedback from trained evaluators.',
    highlights: ['Scan & PDF practice sheet uploads', 'Rubric scoring & stroke guidance'],
    href: '/handwriting',
    cta: 'Practice Writing',
    tone: 'violet',
    icon: Feather,
  },
  {
    tag: 'Exam Composure',
    title: 'Timed Assessments',
    desc: 'Walk into exam halls calm and assured by rehearsing under realistic countdown clocks with clear performance breakdowns.',
    highlights: ['Live countdown pacing drills', 'Instant scorecards & question telemetry'],
    href: '/quizzes',
    cta: 'Start Assessment',
    tone: 'emerald',
    icon: Timer,
  },
  {
    tag: 'Measurable Growth',
    title: 'Progress & Analytics',
    desc: 'Watch daily discipline compound—every completed chapter, quiz milestone, and handwriting score tracked clearly in one place.',
    highlights: ['Lesson completion & streak history', 'Role dashboards for mentors & admins'],
    href: '/progress',
    cta: 'Track Growth',
    tone: 'sky',
    icon: TrendingUp,
  },
];

const AUDIENCE_CARDS: {
  badge: string;
  role: string;
  desc: string;
  highlights: string[];
  href: string;
  cta: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    badge: 'Grades 4–12 & Aspirants',
    role: 'For Students',
    desc: 'Write faster without hand fatigue, structure answers neatly under exam timers, and turn consistent practice into quiet confidence.',
    highlights: ['Speed & neatness handwriting labs', 'Timed mocks & mastery certificates'],
    href: '/articles?audience=STUDENTS',
    cta: 'Student Insights',
    tone: 'violet',
    icon: GraduationCap,
  },
  {
    badge: 'Educators & Evaluators',
    role: 'For Teachers & Mentors',
    desc: 'Inspect handwritten practice sheets with zoom and rotation precision, score fairly out of 100, and mentor learners beyond class hours.',
    highlights: ['High-clarity sheet review desk', 'Detailed mentor feedback tools'],
    href: '/articles?audience=TEACHERS',
    cta: 'Educator Insights',
    tone: 'indigo',
    icon: Award,
  },
  {
    badge: 'Families & Campuses',
    role: 'For Parents & Schools',
    desc: 'Follow real skill growth from home and bring live mentoring assemblies, writing clinics, and teacher workshops to your school campus.',
    highlights: ['Transparent milestone tracking', 'On-campus school workshops & guides'],
    href: '/articles?audience=PARENTS',
    cta: 'Parent & School Guides',
    tone: 'rose',
    icon: HeartHandshake,
  },
];

type InfoModalKey = 'founder' | 'vision' | 'campus';

interface VisionPillar {
  title: string;
  detail: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

interface InfoStory {
  key: InfoModalKey;
  title: string;
  subtitle: string;
  badgeLabel: string;
  actionLabel: string;
  pullQuote: string;
  summary: string;
  paragraphs: string[];
  signOff: string;
  primaryEmailHref?: string;
  tone: IconTone;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  focusChips?: string[];
  visionPillars?: VisionPillar[];
}

const LEADERSHIP_STORIES: InfoStory[] = [
  {
    key: 'founder',
    title: "From the Founder's Desk",
    subtitle: 'Why beautiful writing, exam calm, and daily skill craft unlock a learner’s voice',
    badgeLabel: "Founder's Desk",
    actionLabel: 'Read Full Letter',
    tone: 'amber',
    image: '/images/founder-desk.jpg',
    imageAlt: "From the Founder's Desk — WRITE SOMETHING",
    imageCaption: "From the Founder's Desk",
    pullQuote:
      '"Every learner carries bright ideas inside—our promise is to turn hesitant strokes into clear, confident expression under any exam clock."',
    summary:
      'Across classrooms and board halls, capable students rarely run short on understanding; they lose confidence and marks to cramped hand fatigue, rushed answer layouts, and unpracticed pacing. WRITE SOMETHING was built to make written clarity and calm execution effortless daily habits.',
    focusChips: [
      'Ergonomic Grip & Speed',
      'CBSE & Exam Sheet Clarity',
      '0–100 Mentor Rubrics',
    ],
    paragraphs: [
      'Welcome to WRITE SOMETHING. Looking closely at how Indian students learn and write exams today, one pattern stands out repeatedly: bright learners understand chapters well orally, yet lose quiet confidence—and precious marks—when three hours of continuous writing leaves hands aching and answer pages cluttered.',
      'Good handwriting is never about slow, ornamental calligraphy. It is motor-neuron fluency paired with clear page organization: proper tripod grip, smooth forearm movement, disciplined margins, neat diagrams, and steady pacing so examiners spot every correct value point at first glance.',
      'Beyond penmanship alone, our ecosystem brings together structured courses, mentor-reviewed Handwriting Studio sheets, realistic timed assessments, research-backed articles, and live mentoring workshops on school campuses—all curated under strict academic quality.',
      'Whether you are a student preparing for board milestones, a parent guiding calm home study routines, or a school principal raising campus standards, our goal remains unchanged: beautiful writing that shapes confident, independent minds.',
    ],
    signOff: 'Founder — WRITE SOMETHING ("Beautiful Writing, Confident Minds")',
    primaryEmailHref:
      "mailto:writesomething.in@gmail.com?subject=Message%20to%20the%20Founder's%20Desk%20%E2%80%94%20WRITE%20SOMETHING",
    icon: Feather,
  },
  {
    key: 'vision',
    title: 'Our Vision',
    subtitle: 'Shaping confident learners through penmanship science, strategy, and campus outreach',
    badgeLabel: 'WRITE SOMETHING Charter',
    actionLabel: 'Explore Our Vision',
    tone: 'violet',
    pullQuote:
      '"Where foundational pen-and-paper discipline meets modern assessment strategy—turning clear writing into lifelong intellectual poise."',
    summary:
      'At WRITE SOMETHING, our vision is to restore purposeful handwriting and structured written expression to the heart of modern schooling—building an ecosystem where students think deeper, write without fatigue, and communicate with clarity.',
    visionPillars: [
      {
        title: 'Penmanship as Brain & Memory Science',
        detail:
          'Anchor first learning on paper to strengthen cognitive recall, concept synthesis, and distraction-free focus alongside smart digital habits.',
        tone: 'violet',
        icon: Feather,
      },
      {
        title: 'Examiner-Ready Board & School Fluency',
        detail:
          'Train students from Grades 4–12 in fatigue-free writing speed, clean presentation rules, and calm 180-minute time-per-mark execution.',
        tone: 'emerald',
        icon: Timer,
      },
      {
        title: 'Mentor, Parent & School Alignment',
        detail:
          'Unite zoom-assisted 0–100 evaluation rubrics, curated research articles, and interactive on-campus mentoring sessions across India.',
        tone: 'indigo',
        icon: School,
      },
      {
        title: 'Confident Minds Beyond Textbooks',
        detail:
          'Nurture disciplined daily study habits, articulate reflection, and ethical technology readiness that serve learners well past school exams.',
        tone: 'sky',
        icon: Sparkles,
      },
    ],
    paragraphs: [
      'As an education and skill-building venture rooted in India’s schooling realities, WRITE SOMETHING envisions classrooms and homes where clear written expression is cultivated deliberately rather than left to chance.',
      'As CBSE and national curricula reward competency-based reasoning in the learner’s own words, fluent penmanship releases working memory so students organize arguments crisply, box calculations cleanly, and finish papers with composure.',
      'Through self-paced courses, personal mentor scorecards in Handwriting Studio, research dispatches for parents and educators, and live school-campus workshops, WRITE SOMETHING aims to empower one confident writer at a time—until every answer sheet reflects a clear, fearless mind.',
    ],
    signOff: 'Our Vision — WRITE SOMETHING Institutional Charter',
    primaryEmailHref:
      'mailto:writesomething.in@gmail.com?subject=Institutional%20Vision%20%26%20Partnership%20Enquiry',
    icon: Compass,
  },
];

const CAMPUS_STORY: InfoStory = {
  key: 'campus',
  title: 'School Campus Mentoring & Live Sessions',
  subtitle: 'On-campus workshops tailored for principals, teachers, and student cohorts',
  badgeLabel: 'Campus Program',
  actionLabel: 'Request Campus Session',
  tone: 'indigo',
  pullQuote: '"Live mentoring at school—where every student discovers effortless writing."',
  summary:
    'Bring WRITE SOMETHING mentors directly to your school auditorium or classrooms for practical penmanship, exam strategy, and confidence workshops.',
  paragraphs: [
    '1-Day Campus Clinic: Interactive assembly and grade-wise sessions covering ergonomic pen grip, fatigue-free writing speed, exam-paper presentation, and timed paper planning.',
    'Student Mentorship Cohorts: Small-group mentor mentoring on campus paired with digital Homework & Handwriting Studio scan feedback for sustained measurable improvement.',
    'Educator Alignment: Orientation for school faculty on spotting grip strain early, structuring fair presentation rubrics, and nurturing calm exam habits across Grades 4 to 12.',
  ],
  signOff: 'Campus Outreach Desk — writesomething.in@gmail.com',
  primaryEmailHref:
    'mailto:writesomething.in@gmail.com?subject=Campus%20Mentoring%20%26%20Session%20Request',
  icon: School,
};

export default function HomePage() {
  const { user, getDashboardPath } = useAuth();

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [activeModal, setActiveModal] = useState<InfoModalKey | null>(null);

  const [liveArticles, setLiveArticles] = useState<ArticleResponse[]>([]);
  const [liveCourses, setLiveCourses] = useState<CourseResponse[]>([]);

  // Auto-advance hero slide carousel unless hovered/focused
  useEffect(() => {
    if (sliderPaused) return;
    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [sliderPaused]);

  // Fetch compact public highlights without blocking initial render
  useEffect(() => {
    let active = true;
    const loadHighlights = async () => {
      const [articlesRes, coursesRes] = await Promise.allSettled([
        api.getPublishedArticles({ sort: 'latest', page: 0, size: 3 }),
        api.getPublishedCourses(),
      ]);

      if (!active) return;

      if (articlesRes.status === 'fulfilled' && Array.isArray(articlesRes.value?.content)) {
        setLiveArticles(articlesRes.value.content.slice(0, 3));
      }
      if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value)) {
        setLiveCourses(coursesRes.value.slice(0, 3));
      }
    };

    loadHighlights();
    return () => {
      active = false;
    };
  }, []);

  const currentSlide = HERO_SLIDES[activeSlideIndex];

  const handlePrevSlide = () => {
    setActiveSlideIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const resolvedSecondaryHref =
    currentSlide.id === 'courses' && user ? getDashboardPath() : currentSlide.secondaryCtaHref;
  const resolvedSecondaryLabel =
    currentSlide.id === 'courses' && user ? 'Open Dashboard' : currentSlide.secondaryCtaLabel;

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col overflow-x-hidden">
      {/* ================================================================ */}
      {/* 1. CLEAN VISUAL HERO SLIDER (4 Platform Image Slides)            */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div
          onMouseEnter={() => setSliderPaused(true)}
          onMouseLeave={() => setSliderPaused(false)}
          className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden border border-violet-200/80 shadow-[0_28px_70px_-20px_rgba(124,58,237,0.18)] bg-[#F7F5FF]"
        >
          {/* Slide Stage */}
          <div className="relative min-h-[530px] lg:min-h-[590px] flex flex-col justify-between">
            {/* Layered Slide Backgrounds for Smooth Crossfade */}
            {HERO_SLIDES.map((slide, idx) => (
              <div
                key={slide.id}
                aria-hidden={idx !== activeSlideIndex}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  idx === activeSlideIndex ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
                }`}
              >
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 1280px) 100vw, 1280px"
                  className={`object-cover object-center lg:object-right transition-transform duration-[4500ms] ease-out ${
                    idx === activeSlideIndex ? 'scale-100' : 'scale-105'
                  }`}
                />
              </div>
            ))}

            {/* Soft Directional White/Lavender Scrim for Crisp Left Typography */}
            <div className="absolute inset-0 z-[1] bg-gradient-to-r from-white via-white/90 sm:via-white/82 lg:via-white/62 to-transparent pointer-events-none" />
            <div className="absolute inset-0 z-[1] bg-gradient-to-t from-slate-950/20 via-transparent to-transparent pointer-events-none" />

            {/* Top Row: Slide Counter Pill + Prev/Next Controls */}
            <div className="relative z-10 px-6 sm:px-12 pt-7 flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <BrandLogo variant="hero" />
                <span className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-violet-200/80 shadow-xs text-xs font-semibold text-slate-700">
                  {currentSlide.tag}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex text-[11px] font-mono font-bold text-slate-700 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white shadow-xs">
                  0{activeSlideIndex + 1} / 0{HERO_SLIDES.length}
                </span>
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous slide"
                  className="w-9 h-9 rounded-full bg-white/90 hover:bg-[#7C3AED] text-slate-800 hover:text-white border border-violet-100 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next slide"
                  className="w-9 h-9 rounded-full bg-white/90 hover:bg-[#7C3AED] text-slate-800 hover:text-white border border-violet-100 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Slide Foreground Copy */}
            <div className="relative z-10 px-6 sm:px-12 py-8 max-w-2xl space-y-5">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-slate-950 leading-[1.08]">
                {currentSlide.headline}{' '}
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA]">
                  {currentSlide.highlight}
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {currentSlide.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={currentSlide.primaryCtaHref}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/30 hover:-translate-y-0.5 transition-all"
                >
                  <span>{currentSlide.primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href={resolvedSecondaryHref}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/95 backdrop-blur-md border border-violet-200 hover:border-[#7C3AED] text-slate-800 hover:text-[#7C3AED] font-bold text-xs sm:text-sm shadow-xs transition-all"
                >
                  <span>{resolvedSecondaryLabel}</span>
                </Link>
              </div>
            </div>

            {/* Interactive Slide Thumbnail Selector Strip */}
            <div className="relative z-10 mx-4 sm:mx-8 mb-5 rounded-2xl sm:rounded-3xl bg-white/85 backdrop-blur-xl border border-white shadow-lg shadow-violet-950/5 p-2 sm:p-2.5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {HERO_SLIDES.map((slide, idx) => {
                  const isActive = idx === activeSlideIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`group flex items-center gap-3 p-2 rounded-xl sm:rounded-2xl text-left transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-violet-50 border-[#7C3AED] shadow-xs'
                          : 'bg-white/70 border-transparent hover:bg-white hover:border-violet-200'
                      }`}
                    >
                      <div className="relative w-12 h-9 sm:w-14 sm:h-10 rounded-lg overflow-hidden shrink-0 bg-violet-100">
                        <Image
                          src={slide.image}
                          alt={slide.thumbTitle}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-wider ${
                            isActive ? 'text-[#7C3AED]' : 'text-slate-400'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span
                          className={`block text-xs font-extrabold truncate ${
                            isActive ? 'text-slate-950' : 'text-slate-700'
                          }`}
                        >
                          {slide.thumbTitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 2. ESSENTIAL PLATFORM CAPABILITIES (Clean 4-Card Row)            */}
      {/* ================================================================ */}
      <section
        id="ecosystem-modules"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200/80 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              <Sparkles className="w-3.5 h-3.5" strokeWidth={2} /> Core Experience
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight mt-2">
              Built for Measurable Skill Growth
            </h2>
          </div>
          <Link
            href="/about"
            className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
          >
            <span>How WRITE SOMETHING works</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CORE_FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <AestheticIconBadge icon={Icon} tone={item.tone} size="md" />
                    <span className="px-2.5 py-1 rounded-full bg-[#FAF8FF] border border-violet-100 text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  <ul className="space-y-1.5 pt-1">
                    {item.highlights.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"
                      >
                        <span className="w-4 h-4 rounded-full bg-violet-100 border border-violet-200/80 text-[#7C3AED] flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" strokeWidth={2.8} />
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7C3AED] pt-2 border-t border-slate-100">
                  <span>{item.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================================================================ */}
      {/* 3. WHO WRITE SOMETHING SERVES (Clean 3-Pillar Audience Strip)     */}
      {/* ================================================================ */}
      <section className="bg-[#FAF8FF] border-y border-violet-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-7">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-violet-200/80 shadow-2xs text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
              <Building2 className="w-3.5 h-3.5" strokeWidth={2} /> One Unified Platform
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
              Tailored for Every Learning Role
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {AUDIENCE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.role}
                  href={card.href}
                  className="group p-6 rounded-3xl bg-white border border-violet-100 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <AestheticIconBadge icon={Icon} tone={card.tone} size="sm" />
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF8FF] border border-violet-100 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors">
                      {card.role}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                    <ul className="space-y-1.5 pt-1">
                      {card.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-center gap-2 text-[11px] font-semibold text-slate-700"
                        >
                          <span className="w-4 h-4 rounded-full bg-violet-100 border border-violet-200/80 text-[#7C3AED] flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" strokeWidth={2.8} />
                          </span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7C3AED] pt-2 border-t border-violet-50">
                    <span>{card.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 3B. SCHOOL CAMPUS MENTORING & LIVE SESSIONS CARD                 */}
      {/* ================================================================ */}
      <section
        id="campus-sessions"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-12 pb-4"
      >
        <div className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider shadow-2xs">
                  <School className="w-3.5 h-3.5" strokeWidth={2} /> On-Campus Outreach
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FAF8FF] border border-violet-100 text-slate-600 text-[11px] font-bold">
                  For Schools &amp; Students
                </span>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-tight">
                  Mentoring &amp; Interactive Skill Sessions{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#9333EA]">
                    at Your School Campus
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Partner with WRITE SOMETHING to host live hands-on mentoring, penmanship diagnostics,
                  and calm exam-strategy workshops directly for students inside your school campus.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="group p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 hover:border-violet-300 transition-colors space-y-2">
                  <div className="flex items-center gap-2.5 text-xs font-extrabold text-slate-950">
                    <AestheticIconBadge icon={Building2} tone="indigo" size="xs" />
                    <span>For Schools &amp; Principals</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Grade-wise handwriting baselines, lively auditorium seminars, and faculty rubric orientation sessions.
                  </p>
                </div>

                <div className="group p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 hover:border-violet-300 transition-colors space-y-2">
                  <div className="flex items-center gap-2.5 text-xs font-extrabold text-slate-950">
                    <AestheticIconBadge icon={GraduationCap} tone="violet" size="xs" />
                    <span>For Students on Campus</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Hands-on pen grip &amp; speed drills, calm exam-day pacing workshops, and interactive 1-on-1 Q&amp;A.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveModal('campus')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm shadow-lg shadow-violet-600/25 hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <span>Request Campus Session</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  href="/articles?audience=INSTITUTIONS"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] font-bold text-xs sm:text-sm transition-colors"
                >
                  <span>School Guides</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-violet-100 bg-[#FAF8FF] shadow-md shadow-violet-950/5">
                <Image
                  src="/images/hero-mentor.jpg"
                  alt="WRITE SOMETHING mentor leading a live student session on school campus"
                  fill
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover object-center"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 text-[11px] font-semibold text-slate-600">
                <span>1-Day Clinics · Term Cohorts</span>
                <span className="text-[#7C3AED] font-bold">Grades 4–12 &amp; Colleges</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 4. LIVE COURSES & TREND ARTICLES PREVIEW (Minimal & Live)        */}
      {/* ================================================================ */}
      {(liveCourses.length > 0 || liveArticles.length > 0) && (
        <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 space-y-12">
          {liveCourses.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                    Featured Programs
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                    Popular Courses
                  </h2>
                </div>
                <Link
                  href="/courses"
                  className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
                >
                  View all courses <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {liveCourses.map((course) => (
                  <Link
                    key={course.id}
                    href={`/courses/${course.id}`}
                    className="group p-6 rounded-3xl bg-white border border-slate-200 hover:border-[#7C3AED] shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                        <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200">
                          {course.category}
                        </span>
                        <span className="text-slate-500">{course.level}</span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {course.description || 'Structured lessons with tracked progress and guided practice.'}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-extrabold text-slate-900">
                        {Number(course.price || 0) === 0
                          ? 'Free'
                          : `$${Number(course.price).toFixed(2)}`}
                      </span>
                      <span className="font-bold text-[#7C3AED] inline-flex items-center gap-1">
                        Open Syllabus <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {liveArticles.length > 0 && (
            <div className="space-y-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
                    <Newspaper className="w-3.5 h-3.5" /> Education &amp; Skills Dispatch
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                    Latest Trend Articles
                  </h2>
                </div>
                <Link
                  href="/articles"
                  className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
                >
                  Browse all articles <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {liveArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/articles/${encodeURIComponent(art.slug || String(art.id))}`}
                    className="group p-6 rounded-3xl bg-white border border-slate-200 hover:border-[#7C3AED] shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                            TOPIC_META[art.topic]?.pillClass ||
                            'bg-violet-50 text-[#7C3AED] border-violet-200'
                          }`}
                        >
                          {TOPIC_META[art.topic]?.label || 'Education Trends'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {AUDIENCE_META[art.audience]?.shortLabel || 'All Readers'}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {art.excerpt || art.subtitle || 'Curated trends on learning and skills.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-[#7C3AED]" />
                        {art.readTimeMinutes} min read
                      </span>
                      <span className="font-bold text-[#7C3AED] inline-flex items-center gap-1">
                        Read <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ================================================================ */}
      {/* 5. FROM THE FOUNDER'S DESK & OUR VISION (2-Card Editorial Grid)  */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200/80 text-xs font-bold uppercase tracking-wider text-[#7C3AED]">
            <Quote className="w-3.5 h-3.5" strokeWidth={2} /> Leadership &amp; Direction
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
            Philosophy Behind WRITE SOMETHING
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {LEADERSHIP_STORIES.map((story) => {
            const Icon = story.icon;
            return (
              <div
                key={story.key}
                onClick={() => setActiveModal(story.key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModal(story.key);
                  }
                }}
                role="button"
                tabIndex={0}
                className="group text-left cursor-pointer rounded-[2rem] p-6 sm:p-7 bg-gradient-to-b from-[#FAF8FF] to-white border border-violet-200/90 hover:border-[#7C3AED] shadow-xs hover:shadow-xl hover:shadow-violet-600/10 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <AestheticIconBadge icon={Icon} tone={story.tone} size="md" />
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white text-[#7C3AED] border border-violet-200 shadow-2xs">
                      <Eye className="w-3.5 h-3.5" strokeWidth={2} />
                      {story.badgeLabel}
                    </span>
                  </div>

                  {story.image && (
                    <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-violet-200/80 bg-slate-900 shadow-md shadow-violet-950/10">
                      <Image
                        src={story.image}
                        alt={story.imageAlt || story.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
                      <div className="absolute left-3.5 bottom-3 right-3.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white shadow-sm">
                          <Feather className="w-3 h-3 text-violet-300" strokeWidth={2} />
                          <span>{story.imageCaption || story.title}</span>
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-violet-200 bg-slate-950/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                          WRITE SOMETHING
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 group-hover:text-[#7C3AED] transition-colors">
                      {story.title}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#7C3AED] mt-0.5">
                      {story.subtitle}
                    </p>
                  </div>

                  <div className="px-4 py-3 rounded-2xl bg-white border-l-4 border-[#7C3AED] text-xs font-bold italic text-slate-800 shadow-2xs">
                    {story.pullQuote}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {story.summary}
                  </p>

                  {story.focusChips && story.focusChips.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {story.focusChips.map((chip) => (
                        <span
                          key={chip}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-violet-200/80 text-[11px] font-semibold text-slate-700 shadow-2xs"
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-violet-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                            <Check className="w-2 h-2" strokeWidth={3} />
                          </span>
                          <span>{chip}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {story.visionPillars && story.visionPillars.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {story.visionPillars.map((pillar) => {
                        const PillarIcon = pillar.icon;
                        return (
                          <div
                            key={pillar.title}
                            className="p-3.5 rounded-2xl bg-white border border-violet-100/90 shadow-2xs space-y-1.5"
                          >
                            <div className="flex items-center gap-2">
                              <AestheticIconBadge
                                icon={PillarIcon}
                                tone={pillar.tone}
                                size="xs"
                                interactive={false}
                              />
                              <h4 className="text-xs font-extrabold text-slate-950 leading-snug">
                                {pillar.title}
                              </h4>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-relaxed">
                              {pillar.detail}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-violet-100 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold text-slate-500">
                    {story.signOff}
                  </span>
                  <span className="text-xs font-extrabold text-[#7C3AED] inline-flex items-center gap-1.5 shrink-0">
                    <span>{story.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================ */}
      {/* 6. MINIMAL CONVERSION & ENQUIRY CTA BANNER                       */}
      {/* ================================================================ */}
      <section id="contact" className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 pb-16">
        <div className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#8B5CF6] text-white px-6 sm:px-14 py-12 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl shadow-violet-700/20">
          <div className="pointer-events-none absolute -top-24 right-1/4 w-72 h-72 bg-white/15 blur-3xl rounded-full" />
          <div className="relative z-10 space-y-3 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-violet-100">
              <Award className="w-3.5 h-3.5" strokeWidth={2} /> Start Today · Enquiry &amp; Support
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready to build stronger writing, sharper focus, and exam poise?
            </h2>
            <a
              href="mailto:writesomething.in@gmail.com?subject=Enquiry%20%26%20Support%20%E2%80%94%20WRITE%20SOMETHING"
              className="group/mail inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-950/25 hover:bg-slate-950/40 border border-white/25 text-xs font-semibold text-white backdrop-blur-md transition-colors"
            >
              <span className="w-6 h-6 rounded-full bg-white text-[#6D28D9] flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5" strokeWidth={2.1} />
              </span>
              <span>Enquiry &amp; Support:</span>
              <span className="font-extrabold underline decoration-violet-200/70 underline-offset-2">
                writesomething.in@gmail.com
              </span>
            </a>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href={user ? getDashboardPath() : '/register'}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#5B21B6] hover:bg-violet-50 font-extrabold text-xs sm:text-sm shadow-lg transition-transform hover:scale-105"
            >
              <span>{user ? 'Go to Dashboard' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/articles"
              className="px-6 py-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm backdrop-blur-md transition-colors"
            >
              Explore Articles
            </Link>
          </div>
        </div>
      </section>

      {/* Expandable Leadership / Campus Program Detail Modal */}
      {activeModal && (() => {
        const story = [...LEADERSHIP_STORIES, CAMPUS_STORY].find((s) => s.key === activeModal);
        if (!story) return null;
        const ModalIcon = story.icon;
        return (
          <div
            onClick={() => setActiveModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl bg-white border border-violet-200 rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[88vh] overflow-y-auto space-y-5"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <AestheticIconBadge
                    icon={ModalIcon}
                    tone={story.tone}
                    size="sm"
                    interactive={false}
                  />
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-950">{story.title}</h3>
                    <p className="text-xs font-semibold text-[#7C3AED]">{story.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="p-2 rounded-full bg-slate-100 text-slate-600 hover:text-slate-950 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {story.image && (
                <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-violet-100 shadow-sm">
                  <Image
                    src={story.image}
                    alt={story.imageAlt || story.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-cover object-top"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/75 to-transparent" />
                  <span className="absolute left-3.5 bottom-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white">
                    <Feather className="w-3 h-3 text-violet-300" strokeWidth={2} />
                    <span>{story.imageCaption || story.title}</span>
                  </span>
                </div>
              )}

              <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                {story.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-500">{story.signOff}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {story.primaryEmailHref && (
                    <a
                      href={story.primaryEmailHref}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold"
                    >
                      <Mail className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>writesomething.in@gmail.com</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
