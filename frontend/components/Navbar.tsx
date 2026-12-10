'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import AestheticIconBadge, { IconTone } from '@/components/AestheticIconBadge';
import {
  BookOpenCheck,
  Timer,
  GraduationCap,
  Feather,
  FileText,
  LayoutDashboard,
  LogOut,
  User,
  Menu,
  X,
  ChevronDown,
  ShieldAlert,
  ArrowRight,
  BarChart3,
  CalendarClock,
  CreditCard,
  Newspaper,
  TrendingUp,
  Users,
} from 'lucide-react';

function NavbarContent() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen]);

  const getDashboardHref = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'TEACHER':
        return '/teacher/dashboard';
      case 'PROFESSIONAL':
        return '/professional/dashboard';
      case 'STUDENT':
      default:
        return '/student/dashboard';
    }
  };

  const serviceItems: {
    name: string;
    desc: string;
    href: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    tone: IconTone;
    badge: string;
  }[] = [
    {
      name: 'Online Courses & Lessons',
      desc: 'Curated curricula, video player & progress tracking',
      href: '/courses',
      icon: BookOpenCheck,
      tone: 'indigo',
      badge: 'Live',
    },
    {
      name: 'Handwriting Practice Studio',
      desc: 'Drills, scan uploads & mentor grading',
      href: '/handwriting',
      icon: Feather,
      tone: 'violet',
      badge: 'Live',
    },
    {
      name: 'Timed Quizzes & Assessments',
      desc: 'Exam strategy simulation & scorecards',
      href: '/quizzes',
      icon: Timer,
      tone: 'emerald',
      badge: 'Live',
    },
    {
      name: 'Analytics & Role Portals',
      desc: 'Student, teacher, professional & admin metrics',
      href: user ? getDashboardHref() : '/login',
      icon: BarChart3,
      tone: 'sky',
      badge: 'Live',
    },
    {
      name: 'Campus Mentoring & Sessions',
      desc: 'Live workshops & mentoring at school campuses',
      href: '/#campus-sessions',
      icon: CalendarClock,
      tone: 'amber',
      badge: 'Live',
    },
  ];

  const isServicesActive =
    pathname.startsWith('/courses') ||
    pathname.startsWith('/handwriting') ||
    pathname.startsWith('/quizzes');

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-100 text-slate-900 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px]">
          {/* Brand Logo */}
          <Link href="/" className="group transition-transform hover:scale-[1.01]">
            <BrandLogo variant="navbar" />
          </Link>

          {/* Center Nav Links */}
          <div className="hidden md:flex items-center gap-1 lg:gap-2">
            <Link
              href="/"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname === '/'
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Home
            </Link>

            <Link
              href="/about"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname === '/about'
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              About
            </Link>

            {/* Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setServicesOpen(true)}
              onMouseLeave={() => setServicesOpen(false)}
            >
              <button
                type="button"
                onClick={() => setServicesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                  isServicesActive
                    ? 'text-[#7C3AED] bg-violet-50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>Services</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    servicesOpen ? 'rotate-180 text-[#7C3AED]' : ''
                  }`}
                />
              </button>

              {servicesOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-80 z-50">
                  <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-violet-950/10 p-2 space-y-1">
                    {serviceItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setServicesOpen(false)}
                          className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-violet-50/70 transition-colors group"
                        >
                          <AestheticIconBadge icon={Icon} tone={item.tone} size="xs" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 group-hover:text-[#7C3AED] truncate">
                                {item.name}
                              </span>
                              <span
                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full ${
                                  item.badge === 'Live'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-violet-50 text-violet-700 border border-violet-200'
                                }`}
                              >
                                {item.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/courses"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname.startsWith('/courses')
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Courses
            </Link>

            <Link
              href="/handwriting"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname.startsWith('/handwriting')
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Handwriting
            </Link>

            <Link
              href="/articles"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname.startsWith('/articles')
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Articles
            </Link>

            <Link
              href="/blog"
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                pathname.startsWith('/blog')
                  ? 'text-[#7C3AED] bg-violet-50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Blog
            </Link>
          </div>

          {/* Right Action Menu */}
          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <div ref={dropdownRef} className="relative flex items-center gap-2.5">
                <Link
                  href={getDashboardHref()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-sm"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-violet-300" />
                  <span>Dashboard</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setDropdownOpen((prev) => !prev)}
                  aria-expanded={dropdownOpen}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50/80 border border-violet-200/80 hover:border-violet-400 transition-all text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full bg-[#7C3AED] text-white inline-flex items-center justify-center font-bold text-xs uppercase shrink-0">
                    {user.fullName ? user.fullName[0] : user.email ? user.email[0] : 'U'}
                  </span>
                  <span className="max-w-[110px] truncate">{user.fullName || user.email}</span>
                  <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-white text-[#7C3AED] border border-violet-200 uppercase">
                    {user.role}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                      dropdownOpen ? 'rotate-180 text-[#7C3AED]' : ''
                    }`}
                  />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 max-h-[calc(100vh-5.5rem)] rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/15 flex flex-col overflow-hidden z-50 text-sm">
                    <div className="shrink-0 px-4 py-2.5 border-b border-slate-100 bg-[#FAF8FF]/70">
                      <p className="text-[11px] text-slate-400 font-medium">Signed in as</p>
                      <p className="font-semibold text-slate-900 text-xs truncate">{user.email}</p>
                    </div>

                    <div className="flex-1 overflow-y-auto overscroll-contain py-1.5">
                      <Link
                        href={getDashboardHref()}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#7C3AED]" />
                        Command Dashboard
                      </Link>

                      <Link
                        href="/courses"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <BookOpenCheck className="w-4 h-4 text-[#7C3AED]" />
                        Courses & Lessons
                      </Link>

                      {user.role === 'STUDENT' && (
                        <>
                          <Link
                            href="/enrollments"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <GraduationCap className="w-4 h-4 text-[#7C3AED]" />
                            My Enrollments
                          </Link>
                          <Link
                            href="/progress"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <TrendingUp className="w-4 h-4 text-[#7C3AED]" />
                            My Progress
                          </Link>
                          <Link
                            href="/payments"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <CreditCard className="w-4 h-4 text-[#7C3AED]" />
                            Payments &amp; Receipts
                          </Link>
                        </>
                      )}

                      <Link
                        href="/handwriting"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <Feather className="w-4 h-4 text-[#7C3AED]" />
                        Handwriting Studio
                      </Link>

                      <Link
                        href="/quizzes"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <Timer className="w-4 h-4 text-[#7C3AED]" />
                        Assessments & Quizzes
                      </Link>

                      <Link
                        href="/blog"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <FileText className="w-4 h-4 text-[#7C3AED]" />
                        Community Blogs
                      </Link>

                      <Link
                        href="/articles"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <Newspaper className="w-4 h-4 text-[#7C3AED]" />
                        Education &amp; Skills Articles
                      </Link>

                      <Link
                        href="/profile"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                      >
                        <User className="w-4 h-4 text-slate-500" />
                        Account Profile
                      </Link>

                      {user.role === 'ADMIN' && (
                        <>
                          <div className="px-4 pt-2.5 pb-1 mt-1 border-t border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Admin Governance
                          </div>
                          <Link
                            href="/admin/courses"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <BookOpenCheck className="w-4 h-4 text-[#7C3AED]" />
                            Manage Courses
                          </Link>
                          <Link
                            href="/admin/lessons"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <FileText className="w-4 h-4 text-[#7C3AED]" />
                            Lesson Studio
                          </Link>
                          <Link
                            href="/admin/quizzes"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <Timer className="w-4 h-4 text-[#7C3AED]" />
                            Quizzes Studio
                          </Link>
                          <Link
                            href="/admin/analytics"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <BarChart3 className="w-4 h-4 text-[#7C3AED]" />
                            Platform Analytics
                          </Link>
                          <Link
                            href="/admin/enrollments"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <Users className="w-4 h-4 text-[#7C3AED]" />
                            Enrolled Persons
                          </Link>
                          <Link
                            href="/admin/payments"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <CreditCard className="w-4 h-4 text-[#7C3AED]" />
                            Payments &amp; Revenue
                          </Link>
                          <Link
                            href="/progress"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <TrendingUp className="w-4 h-4 text-[#7C3AED]" />
                            Student Progress
                          </Link>
                          <Link
                            href="/admin/blogs"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <FileText className="w-4 h-4 text-[#7C3AED]" />
                            Blog Moderation
                          </Link>
                          <Link
                            href="/admin/articles"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#7C3AED] hover:bg-violet-50 transition-colors"
                          >
                            <Newspaper className="w-4 h-4 text-[#7C3AED]" />
                            Editorial Articles Studio
                          </Link>
                          <Link
                            href="/admin/users"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <ShieldAlert className="w-4 h-4 text-rose-500" />
                            User Directory &amp; Approvals
                          </Link>
                        </>
                      )}
                    </div>

                    <div className="shrink-0 border-t border-slate-100 bg-white p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-full text-xs font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50/70 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:border-violet-400 hover:text-[#7C3AED] transition-all shadow-xs"
                >
                  Get Started
                </Link>
                <Link
                  href="/#contact"
                  className="inline-flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full text-xs font-semibold bg-slate-950 hover:bg-[#7C3AED] text-white transition-all shadow-md shadow-slate-900/15"
                >
                  <span>Contact Us</span>
                  <span className="w-6 h-6 rounded-full bg-white text-slate-950 flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white shadow-lg max-h-[calc(100vh-72px)] flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-4 space-y-1.5">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              About
            </Link>
            <Link
              href="/courses"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Courses &amp; Lessons
            </Link>
            <Link
              href="/handwriting"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Handwriting Studio
            </Link>
            <Link
              href="/quizzes"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Timed Assessments
            </Link>
            <Link
              href="/articles"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Education &amp; Skills Articles
            </Link>
            <Link
              href="/blog"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:text-[#7C3AED] hover:bg-violet-50"
            >
              Community Blog
            </Link>

            <div className="border-t border-slate-100 pt-3 mt-2">
              {user ? (
                <div className="space-y-2">
                  <Link
                    href={getDashboardHref()}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-bold text-[#7C3AED] bg-violet-50"
                  >
                    Dashboard ({user.role})
                  </Link>
                  {user.role === 'STUDENT' && (
                    <>
                      <Link
                        href="/enrollments"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        My Enrollments
                      </Link>
                      <Link
                        href="/progress"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        My Progress
                      </Link>
                      <Link
                        href="/payments"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Payments &amp; Receipts
                      </Link>
                    </>
                  )}
                  <Link
                    href="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Account Profile
                  </Link>
                  {user.role === 'ADMIN' && (
                    <>
                      <Link
                        href="/admin/courses"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Manage Courses
                      </Link>
                      <Link
                        href="/admin/lessons"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Lesson Studio
                      </Link>
                      <Link
                        href="/admin/quizzes"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Quizzes Studio
                      </Link>
                      <Link
                        href="/admin/analytics"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Platform Analytics
                      </Link>
                      <Link
                        href="/admin/enrollments"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Enrolled Persons
                      </Link>
                      <Link
                        href="/admin/payments"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Payments &amp; Revenue
                      </Link>
                      <Link
                        href="/progress"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Student Progress
                      </Link>
                      <Link
                        href="/admin/blogs"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Blog Moderation
                      </Link>
                      <Link
                        href="/admin/articles"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#7C3AED] hover:bg-violet-50"
                      >
                        Editorial Articles Studio
                      </Link>
                      <Link
                        href="/admin/users"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        User Directory &amp; Approvals
                      </Link>
                    </>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-full text-sm font-semibold text-slate-700 bg-slate-100"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-full text-sm font-bold bg-[#7C3AED] text-white"
                  >
                    Get Started
                  </Link>
                  <Link
                    href="/#contact"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center px-4 py-2.5 rounded-full text-sm font-bold bg-slate-950 text-white"
                  >
                    Contact Us
                  </Link>
                </div>
              )}
            </div>
          </div>

          {user && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<nav className="h-[72px] bg-white/95 border-b border-slate-100" />}>
      <NavbarContent />
    </Suspense>
  );
}
