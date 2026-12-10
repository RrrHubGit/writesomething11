import React from 'react';
import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';
import {
  Mail,
  Globe,
  ShieldCheck,
  BookOpenCheck,
  Feather,
  Timer,
  Newspaper,
} from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#0E0B16] text-slate-400 border-t border-white/10 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Column 1: Brand & Contact Info */}
          <div className="space-y-5">
            <Link href="/" className="inline-block">
              <BrandLogo variant="footer" theme="dark" />
            </Link>

            <div className="space-y-3 text-xs">
              <a
                href="mailto:writesomething.in@gmail.com?subject=Enquiry%20%26%20Support%20%E2%80%94%20WRITE%20SOMETHING"
                className="group flex items-center gap-3 rounded-2xl p-1.5 -m-1.5 hover:bg-white/[0.04] transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] ring-1 ring-white/20 shadow-lg shadow-violet-900/40 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Mail className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Enquiry &amp; Support
                  </span>
                  <span className="text-slate-100 font-semibold group-hover:text-violet-300 transition-colors">
                    writesomething.in@gmail.com
                  </span>
                </div>
              </a>

              <div className="flex items-center gap-3 pt-1">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500/80 to-violet-600/90 ring-1 ring-white/15 shadow-lg shadow-indigo-950/40 text-white flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" strokeWidth={1.9} />
                </span>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Academic Ecosystem
                  </span>
                  <span className="text-slate-200 font-medium">Handwriting, Exams &amp; Literacy</span>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Home & Modules */}
          <div>
            <h4 className="font-bold text-white mb-4 text-xs uppercase tracking-wider">Platform</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/" className="hover:text-violet-400 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-violet-400 transition-colors">
                  About WRITE SOMETHING
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-violet-400 transition-colors">
                  Courses & Lessons
                </Link>
              </li>
              <li>
                <Link href="/handwriting" className="hover:text-violet-400 transition-colors">
                  Handwriting Studio
                </Link>
              </li>
              <li>
                <Link href="/quizzes" className="hover:text-violet-400 transition-colors">
                  Timed Assessments
                </Link>
              </li>
              <li>
                <Link href="/articles" className="hover:text-violet-400 transition-colors">
                  Education &amp; Skills Articles
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-violet-400 transition-colors">
                  Community Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Portals & Links */}
          <div>
            <h4 className="font-bold text-white mb-4 text-xs uppercase tracking-wider">Portals</h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/student/dashboard" className="hover:text-violet-400 transition-colors">
                  Student Workspace
                </Link>
              </li>
              <li>
                <Link href="/teacher/dashboard" className="hover:text-violet-400 transition-colors">
                  Teacher & Mentor Hub
                </Link>
              </li>
              <li>
                <Link href="/professional/dashboard" className="hover:text-violet-400 transition-colors">
                  Contributor Portal
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="hover:text-violet-400 transition-colors">
                  Admin Governance
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-violet-400 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-violet-400 transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Quick Explore / Connect */}
          <div className="space-y-4">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">Explore Modules</h4>
            <div className="flex items-center gap-2.5">
              <Link
                href="/courses"
                aria-label="Courses"
                title="Courses"
                className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/15 text-violet-200 hover:border-violet-400/60 hover:bg-gradient-to-br hover:from-[#7C3AED] hover:to-[#4F46E5] hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-600/30 flex items-center justify-center transition-all"
              >
                <BookOpenCheck className="w-4 h-4" strokeWidth={1.85} />
              </Link>
              <Link
                href="/handwriting"
                aria-label="Handwriting Practice"
                title="Handwriting Studio"
                className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/15 text-violet-200 hover:border-violet-400/60 hover:bg-gradient-to-br hover:from-[#7C3AED] hover:to-[#4F46E5] hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-600/30 flex items-center justify-center transition-all"
              >
                <Feather className="w-4 h-4" strokeWidth={1.85} />
              </Link>
              <Link
                href="/quizzes"
                aria-label="Quizzes"
                title="Timed Assessments"
                className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/15 text-violet-200 hover:border-violet-400/60 hover:bg-gradient-to-br hover:from-[#7C3AED] hover:to-[#4F46E5] hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-600/30 flex items-center justify-center transition-all"
              >
                <Timer className="w-4 h-4" strokeWidth={1.85} />
              </Link>
              <Link
                href="/articles"
                aria-label="Education Articles"
                title="Education Articles"
                className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/15 text-violet-200 hover:border-violet-400/60 hover:bg-gradient-to-br hover:from-[#7C3AED] hover:to-[#4F46E5] hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-600/30 flex items-center justify-center transition-all"
              >
                <Newspaper className="w-4 h-4" strokeWidth={1.85} />
              </Link>
              <Link
                href="/profile"
                aria-label="Security & Profile"
                title="Security & Profile"
                className="w-9 h-9 rounded-xl bg-white/[0.06] border border-white/15 text-violet-200 hover:border-violet-400/60 hover:bg-gradient-to-br hover:from-[#7C3AED] hover:to-[#4F46E5] hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-600/30 flex items-center justify-center transition-all"
              >
                <ShieldCheck className="w-4 h-4" strokeWidth={1.85} />
              </Link>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Shaping confident learners through motor-neuron penmanship, strategic exam execution, modern tech literacy, and character development.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <span>© 2026 WRITE SOMETHING. &quot;Beautiful Writing, Confident Minds&quot;</span>
          <div className="flex items-center gap-5">
            <Link href="/about" className="hover:text-slate-300 transition-colors">
              About
            </Link>
            <Link href="/#ecosystem-modules" className="hover:text-slate-300 transition-colors">
              Modules
            </Link>
            <Link href="/#contact" className="hover:text-slate-300 transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
