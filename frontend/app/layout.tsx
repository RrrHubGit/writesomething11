import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'WRITE SOMETHING — Beautiful Writing, Confident Minds',
  description:
    'WRITE SOMETHING unifies motor-neuron handwriting mastery, exam taking strategies, modern tech literacy, and holistic personality development for students, teachers, parents, and schools.',
  icons: {
    icon: '/images/write-something-logo.png',
    apple: '/images/write-something-logo.png',
  },
};

// Allow blocking route for Next.js 16 Partial Prerendering
export const instant = false;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-white text-slate-900 antialiased selection:bg-violet-600 selection:text-white font-sans">
        <AuthProvider>
          <Suspense fallback={<nav className="h-[72px] bg-white/95 border-b border-slate-100" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
