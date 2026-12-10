export type ArticleAudience =
  | 'ALL'
  | 'STUDENTS'
  | 'TEACHERS'
  | 'PARENTS'
  | 'PROFESSIONALS'
  | 'INSTITUTIONS';

export type ArticleTopic =
  | 'EDUCATION_TRENDS'
  | 'FUTURE_SKILLS'
  | 'EXAM_STRATEGY'
  | 'PENMANSHIP_SCIENCE'
  | 'PARENT_GUIDE'
  | 'TEACHER_PEDAGOGY'
  | 'EDTECH_INNOVATION';

export type ArticleStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface ArticleResponse {
  id: number;
  title: string;
  slug: string;
  subtitle?: string | null;
  excerpt?: string | null;
  content?: string | null;
  keyTakeaways?: string[];
  coverImageUrl?: string | null;
  audience: ArticleAudience;
  topic: ArticleTopic;
  tags?: string[];
  ctaLabel?: string | null;
  ctaHref?: string | null;
  sourceReference?: string | null;
  featured: boolean;
  status: ArticleStatus;
  readTimeMinutes: number;
  viewsCount: number;
  helpfulCount: number;
  authorId?: number;
  authorName?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

export interface ArticleRequest {
  title: string;
  subtitle?: string;
  excerpt?: string;
  content: string;
  keyTakeaways?: string[];
  coverImageUrl?: string;
  audience: ArticleAudience;
  topic: ArticleTopic;
  tags?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  sourceReference?: string;
  featured?: boolean;
  status?: ArticleStatus;
}

export interface ArticlePublicOverviewResponse {
  totalPublished: number;
  featuredArticles: ArticleResponse[];
  trendingArticles: ArticleResponse[];
  audienceCounts: Record<string, number>;
  topicCounts: Record<string, number>;
}

export interface ArticleAdminStatsResponse {
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  archivedArticles: number;
  featuredArticles: number;
  totalViews: number;
  totalHelpful: number;
}

export interface ArticleAudienceMeta {
  value: ArticleAudience;
  label: string;
  shortLabel: string;
  tagline: string;
  defaultCtaLabel: string;
  defaultCtaHref: string;
  badgeClass: string;
}

export const AUDIENCE_META: Record<ArticleAudience, ArticleAudienceMeta> = {
  ALL: {
    value: 'ALL',
    label: 'All Readers',
    shortLabel: 'Everyone',
    tagline: 'Research-backed education & skill transformation briefs for the entire learning ecosystem.',
    defaultCtaLabel: 'Explore Courses',
    defaultCtaHref: '/courses',
    badgeClass: 'bg-slate-900 text-white border-slate-900',
  },
  STUDENTS: {
    value: 'STUDENTS',
    label: 'Students',
    shortLabel: 'For Students',
    tagline: 'Exam composure, handwriting stamina, and core future skills that boost scores.',
    defaultCtaLabel: 'Start Handwriting & Courses',
    defaultCtaHref: '/courses',
    badgeClass: 'bg-violet-50 text-[#7C3AED] border-violet-200',
  },
  TEACHERS: {
    value: 'TEACHERS',
    label: 'Teachers & Mentors',
    shortLabel: 'For Teachers',
    tagline: 'Modern pedagogy, rubric design, and classroom engagement strategies.',
    defaultCtaLabel: 'Explore Educator Tools',
    defaultCtaHref: '/handwriting',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  PARENTS: {
    value: 'PARENTS',
    label: 'Parents & Families',
    shortLabel: 'For Parents',
    tagline: 'Practical home routines to build calm focus, screen balance, and steady academic growth.',
    defaultCtaLabel: 'Discover Student Programs',
    defaultCtaHref: '/courses',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  PROFESSIONALS: {
    value: 'PROFESSIONALS',
    label: 'Graduates & Mentors',
    shortLabel: 'Graduates',
    tagline: 'Communication poise, structured writing clarity, and digital literacy habits.',
    defaultCtaLabel: 'Explore Core Courses',
    defaultCtaHref: '/courses',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  INSTITUTIONS: {
    value: 'INSTITUTIONS',
    label: 'Schools & Institutions',
    shortLabel: 'For Schools',
    tagline: 'Institutional quality benchmarks, holistic skill audits, and blended campus learning.',
    defaultCtaLabel: 'About WRITE SOMETHING Mission',
    defaultCtaHref: '/about',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
};

export interface ArticleTopicMeta {
  value: ArticleTopic;
  label: string;
  pillClass: string;
  gradientClass: string;
}

export const TOPIC_META: Record<ArticleTopic, ArticleTopicMeta> = {
  EDUCATION_TRENDS: {
    value: 'EDUCATION_TRENDS',
    label: 'Education Trends',
    pillClass: 'bg-violet-50 text-[#7C3AED] border-violet-200',
    gradientClass: 'from-[#7C3AED] via-indigo-600 to-purple-800',
  },
  FUTURE_SKILLS: {
    value: 'FUTURE_SKILLS',
    label: 'Future Skills',
    pillClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    gradientClass: 'from-indigo-600 via-[#7C3AED] to-slate-900',
  },
  EXAM_STRATEGY: {
    value: 'EXAM_STRATEGY',
    label: 'Exam Strategy',
    pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    gradientClass: 'from-emerald-600 via-teal-700 to-slate-900',
  },
  PENMANSHIP_SCIENCE: {
    value: 'PENMANSHIP_SCIENCE',
    label: 'Penmanship Science',
    pillClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    gradientClass: 'from-fuchsia-600 via-[#7C3AED] to-indigo-900',
  },
  PARENT_GUIDE: {
    value: 'PARENT_GUIDE',
    label: 'Parent Guide',
    pillClass: 'bg-sky-50 text-sky-700 border-sky-200',
    gradientClass: 'from-sky-600 via-indigo-600 to-violet-900',
  },
  TEACHER_PEDAGOGY: {
    value: 'TEACHER_PEDAGOGY',
    label: 'Teacher Pedagogy',
    pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
    gradientClass: 'from-amber-600 via-violet-700 to-slate-900',
  },
  EDTECH_INNOVATION: {
    value: 'EDTECH_INNOVATION',
    label: 'EdTech & AI',
    pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
    gradientClass: 'from-rose-600 via-purple-700 to-slate-950',
  },
};

export const ARTICLE_AUDIENCES = Object.values(AUDIENCE_META);
export const ARTICLE_TOPICS = Object.values(TOPIC_META);
