'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import { LessonResponse } from '@/types/lesson';
import {
  QuestionOptionRequest,
  QuestionResponse,
  QuizAnalyticsResponse,
  QuizResponse,
} from '@/types/quiz';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  Layers,
  Loader2,
  Plus,
  PlusCircle,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface LessonOption {
  lessonId: number;
  lessonTitle: string;
  lessonOrder: number;
  courseId: number;
  courseTitle: string;
}

const DEFAULT_OPTIONS = (): QuestionOptionRequest[] => [
  { optionText: '', correct: true },
  { optionText: '', correct: false },
  { optionText: '', correct: false },
  { optionText: '', correct: false },
];

export default function AdminQuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizResponse[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [analyticsMap, setAnalyticsMap] = useState<Record<number, QuizAnalyticsResponse>>({});
  const [selectedQuiz, setSelectedQuiz] = useState<QuizResponse | null>(null);
  const [questions, setQuestions] = useState<QuestionResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonFilter, setLessonFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');

  // Quiz Modal
  const [quizModalOpen, setQuizModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<QuizResponse | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qDescription, setQDescription] = useState('');
  const [qLessonId, setQLessonId] = useState<string>('');
  const [qTimeLimit, setQTimeLimit] = useState('20');
  const [qPassingScore, setQPassingScore] = useState('70');
  const [qMaxAttempts, setQMaxAttempts] = useState('3');
  const [quizSaving, setQuizSaving] = useState(false);
  const [quizFormError, setQuizFormError] = useState<string | null>(null);

  // Question Modal
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionResponse | null>(null);
  const [questionText, setQuestionText] = useState('');
  const [questionMarks, setQuestionMarks] = useState('5');
  const [questionOrder, setQuestionOrder] = useState('1');
  const [options, setOptions] = useState<QuestionOptionRequest[]>(DEFAULT_OPTIONS());
  const [questionSaving, setQuestionSaving] = useState(false);
  const [questionFormError, setQuestionFormError] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<number | null>(null);

  const loadQuestions = useCallback(async (quizId: number) => {
    setQuestionsLoading(true);
    try {
      const qList = await api.getQuestionsByQuizAdmin(quizId);
      setQuestions([...(qList || [])].sort((a, b) => a.questionOrder - b.questionOrder));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load quiz questions.');
      setQuestions([]);
    } finally {
      setQuestionsLoading(false);
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    const [quizList, courseList, analyticsList] = await Promise.all([
      api.getAllQuizzesAdmin(),
      api.getAllCoursesAdmin().catch(() => [] as CourseResponse[]),
      api.getAllQuizAnalytics().catch(() => [] as QuizAnalyticsResponse[]),
    ]);

    const lessonResults = await Promise.allSettled(
      (courseList || []).map(async (course) => {
        const res = await api.getLessonsByCourse(course.id);
        return (res || []).map((lesson: LessonResponse) => ({
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          lessonOrder: lesson.lessonOrder,
          courseId: course.id,
          courseTitle: course.title,
        }));
      })
    );

    const flatLessons: LessonOption[] = [];
    for (const r of lessonResults) {
      if (r.status === 'fulfilled') flatLessons.push(...r.value);
    }
    flatLessons.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle) || a.lessonOrder - b.lessonOrder);

    const aMap: Record<number, QuizAnalyticsResponse> = {};
    for (const a of analyticsList || []) {
      aMap[a.quizId] = a;
    }

    setQuizzes(quizList || []);
    setLessons(flatLessons);
    setAnalyticsMap(aMap);
    return quizList || [];
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const list = await fetchAllData();
        if (!active) return;
        if (list.length > 0) {
          setSelectedQuiz(list[0]);
          const firstQs = await api.getQuestionsByQuizAdmin(list[0].id).catch(() => [] as QuestionResponse[]);
          if (active) setQuestions(firstQs);
        }
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load quizzes console.');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [fetchAllData]);

  const handleSelectQuiz = (quiz: QuizResponse) => {
    setSelectedQuiz(quiz);
    loadQuestions(quiz.id);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const list = await fetchAllData();
      if (selectedQuiz) {
        const updated = list.find((q) => q.id === selectedQuiz.id) || list[0] || null;
        setSelectedQuiz(updated);
        if (updated) await loadQuestions(updated.id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Refresh failed.');
    } finally {
      setRefreshing(false);
    }
  };

  const openQuizModal = (quiz: QuizResponse | null) => {
    setQuizFormError(null);
    if (!quiz) {
      setEditingQuiz(null);
      setQTitle('');
      setQDescription('');
      setQLessonId(lessons[0] ? String(lessons[0].lessonId) : '');
      setQTimeLimit('20');
      setQPassingScore('70');
      setQMaxAttempts('3');
    } else {
      setEditingQuiz(quiz);
      setQTitle(quiz.title);
      setQDescription(quiz.description || '');
      setQLessonId(String(quiz.lessonId));
      setQTimeLimit(String(quiz.timeLimitMinutes));
      setQPassingScore(String(quiz.passingScore));
      setQMaxAttempts(String(quiz.maxAttempts));
    }
    setQuizModalOpen(true);
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuizFormError(null);
    const lessonIdNum = Number(qLessonId);
    if (!qTitle.trim()) {
      setQuizFormError('Quiz title is required.');
      return;
    }
    if (!lessonIdNum || lessonIdNum < 1) {
      setQuizFormError('Please select a lesson.');
      return;
    }

    setQuizSaving(true);
    try {
      const payload = {
        title: qTitle.trim(),
        description: qDescription.trim() || undefined,
        lessonId: lessonIdNum,
        timeLimitMinutes: Number(qTimeLimit) || 20,
        passingScore: Number(qPassingScore) || 70,
        maxAttempts: Number(qMaxAttempts) || 3,
        published: editingQuiz ? editingQuiz.published : false,
      };

      const saved = editingQuiz
        ? await api.updateQuizAdmin(editingQuiz.id, payload)
        : await api.createQuizAdmin(payload);

      await fetchAllData();
      setSelectedQuiz(saved);
      await loadQuestions(saved.id);
      setQuizModalOpen(false);
      setFeedback(
        editingQuiz
          ? `Updated quiz "${saved.title}".`
          : `Created draft quiz "${saved.title}". Add questions below, then publish it!`
      );
    } catch (err: unknown) {
      setQuizFormError(err instanceof Error ? err.message : 'Unable to save quiz.');
    } finally {
      setQuizSaving(false);
    }
  };

  const handleTogglePublish = async (quiz: QuizResponse) => {
    setBusyId(quiz.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.publishQuizAdmin(quiz.id, !quiz.published);
      await fetchAllData();
      if (selectedQuiz?.id === quiz.id) setSelectedQuiz(updated);
      setFeedback(
        updated.published
          ? `"${updated.title}" is now published live for students.`
          : `"${updated.title}" returned to draft.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to change publish status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteQuiz = async (quiz: QuizResponse) => {
    if (!confirm(`Delete quiz "${quiz.title}"? Quizzes with questions or attempts must be unpublished instead.`)) {
      return;
    }
    setBusyId(quiz.id);
    setError(null);
    try {
      await api.deleteQuizAdmin(quiz.id);
      const list = await fetchAllData();
      if (selectedQuiz?.id === quiz.id) {
        const next = list[0] || null;
        setSelectedQuiz(next);
        if (next) await loadQuestions(next.id);
        else setQuestions([]);
      }
      setFeedback(`Deleted quiz "${quiz.title}".`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete quiz.');
    } finally {
      setBusyId(null);
    }
  };

  const openQuestionModal = (q: QuestionResponse | null) => {
    setQuestionFormError(null);
    if (!q) {
      const nextOrder =
        questions.length > 0 ? Math.max(...questions.map((item) => item.questionOrder)) + 1 : 1;
      setEditingQuestion(null);
      setQuestionText('');
      setQuestionMarks('5');
      setQuestionOrder(String(nextOrder));
      setOptions(DEFAULT_OPTIONS());
    } else {
      setEditingQuestion(q);
      setQuestionText(q.questionText);
      setQuestionMarks(String(q.marks));
      setQuestionOrder(String(q.questionOrder));
      setOptions(
        q.options.map((o) => ({
          optionText: o.optionText,
          correct: Boolean(o.correct),
        }))
      );
    }
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;
    setQuestionFormError(null);

    if (!questionText.trim()) {
      setQuestionFormError('Question text is required.');
      return;
    }
    const cleanedOptions = options.map((o) => ({
      optionText: o.optionText.trim(),
      correct: o.correct,
    }));
    if (cleanedOptions.length < 2 || cleanedOptions.length > 6) {
      setQuestionFormError('Provide between 2 and 6 answer options.');
      return;
    }
    if (cleanedOptions.some((o) => !o.optionText)) {
      setQuestionFormError('Every answer option must have non-empty text.');
      return;
    }
    if (cleanedOptions.filter((o) => o.correct).length !== 1) {
      setQuestionFormError('Exactly one option must be marked as the correct answer.');
      return;
    }

    setQuestionSaving(true);
    try {
      const payload = {
        quizId: selectedQuiz.id,
        questionText: questionText.trim(),
        marks: Number(questionMarks) || 5,
        questionOrder: Number(questionOrder) || 1,
        options: cleanedOptions,
      };
      if (editingQuestion) {
        await api.updateQuestionAdmin(editingQuestion.id, payload);
        setFeedback('Question updated successfully.');
      } else {
        await api.createQuestionAdmin(payload);
        setFeedback('Question added to quiz.');
      }
      await loadQuestions(selectedQuiz.id);
      setQuestionModalOpen(false);
    } catch (err: unknown) {
      setQuestionFormError(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleDeleteQuestion = async (question: QuestionResponse) => {
    if (!selectedQuiz) return;
    if (!confirm(`Remove Question #${question.questionOrder}?`)) return;
    try {
      await api.deleteQuestionAdmin(question.id);
      await loadQuestions(selectedQuiz.id);
      setFeedback('Question removed from active bank.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to delete question.');
    }
  };

  const lessonLabelById = useMemo(() => {
    const map: Record<number, string> = {};
    for (const l of lessons) {
      map[l.lessonId] = `${l.courseTitle} — Ch. ${l.lessonOrder}: ${l.lessonTitle}`;
    }
    return map;
  }, [lessons]);

  const filteredQuizzes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quizzes.filter((item) => {
      if (statusFilter === 'PUBLISHED' && !item.published) return false;
      if (statusFilter === 'DRAFT' && item.published) return false;
      if (lessonFilter !== 'ALL' && String(item.lessonId) !== lessonFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)) ||
        (lessonLabelById[item.lessonId] || '').toLowerCase().includes(q)
      );
    });
  }, [quizzes, statusFilter, lessonFilter, searchQuery, lessonLabelById]);

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/60 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#7C3AED] mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Admin Dashboard</span>
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
                  Quizzes &amp; Question Studio
                </h1>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[10px] font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" /> Admin-Only Authoring
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Build timed lesson assessments, configure answer banks, and publish quizzes live for enrolled students.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 text-xs font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                disabled={lessons.length === 0}
                onClick={() => openQuizModal(null)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-lg shadow-violet-600/20 cursor-pointer disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Quiz</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button type="button" onClick={() => setError(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {feedback && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                {feedback}
              </span>
              <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Main Split Workspace */}
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin text-[#7C3AED]" />
              <p className="text-xs font-semibold">Loading assessments registry...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Quiz Registry */}
              <div className="lg:col-span-5 rounded-3xl bg-white border border-slate-200/90 p-5 shadow-xs space-y-4">
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search quizzes or lessons..."
                      className="w-full pl-9 pr-4 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          statusFilter === st
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {st === 'ALL' ? `All (${quizzes.length})` : st}
                      </button>
                    ))}
                  </div>

                  <select
                    value={lessonFilter}
                    onChange={(e) => setLessonFilter(e.target.value)}
                    aria-label="Filter by lesson"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7C3AED]"
                  >
                    <option value="ALL">All Course Lessons</option>
                    {lessons.map((l) => (
                      <option key={l.lessonId} value={String(l.lessonId)}>
                        {l.courseTitle} — Ch. {l.lessonOrder}: {l.lessonTitle}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredQuizzes.length === 0 ? (
                  <div className="py-10 text-center space-y-2 text-xs text-slate-500">
                    <FileCheck2 className="w-9 h-9 text-violet-300 mx-auto" />
                    <p className="font-bold text-slate-800">No quizzes created yet</p>
                    <p>
                      {lessons.length === 0
                        ? 'Add a course & lesson first in Course/Lesson Studio.'
                        : 'Click "Create Quiz" above to attach a timed assessment to any lesson.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                    {filteredQuizzes.map((quiz) => {
                      const active = selectedQuiz?.id === quiz.id;
                      const stats = analyticsMap[quiz.id];
                      return (
                        <div
                          key={quiz.id}
                          onClick={() => handleSelectQuiz(quiz)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                            active
                              ? 'bg-[#FAF8FF] border-[#7C3AED] shadow-sm'
                              : 'bg-white border-slate-200 hover:border-violet-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-extrabold text-slate-950 truncate">
                                {quiz.title}
                              </h3>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {lessonLabelById[quiz.lessonId] || `Lesson #${quiz.lessonId}`}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                                quiz.published
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {quiz.published ? 'LIVE' : 'DRAFT'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#7C3AED]" />
                              {quiz.timeLimitMinutes}m
                            </span>
                            <span>Pass: {quiz.passingScore}%</span>
                            <span>{quiz.maxAttempts} attempts</span>
                            {stats && (
                              <span className="text-emerald-700 font-semibold">
                                {stats.totalAttempts} taken
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Active Quiz + Question Builder */}
              <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200/90 p-6 shadow-xs space-y-6">
                {!selectedQuiz ? (
                  <div className="py-20 text-center space-y-3 text-slate-500">
                    <Layers className="w-10 h-10 text-violet-300 mx-auto" />
                    <p className="text-sm font-extrabold text-slate-800">
                      Select or Create a Quiz
                    </p>
                    <p className="text-xs max-w-md mx-auto">
                      Choose a quiz on the left to manage its questions, mark correct options, and publish it for students.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-violet-50 text-[#7C3AED] border border-violet-200 text-[10px] font-bold">
                            Quiz #{selectedQuiz.id}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              selectedQuiz.published
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {selectedQuiz.published ? 'Published Live' : 'Draft (Unpublished)'}
                          </span>
                        </div>
                        <h2 className="text-xl font-extrabold text-slate-950">
                          {selectedQuiz.title}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {selectedQuiz.description || 'No description added.'}
                        </p>
                        <p className="text-[11px] font-semibold text-[#7C3AED]">
                          {lessonLabelById[selectedQuiz.lessonId] || `Lesson #${selectedQuiz.lessonId}`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === selectedQuiz.id}
                          onClick={() => handleTogglePublish(selectedQuiz)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer border transition-colors ${
                            selectedQuiz.published
                              ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                              : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{selectedQuiz.published ? 'Unpublish' : 'Publish Quiz'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openQuizModal(selectedQuiz)}
                          className="p-2 rounded-full bg-slate-100 hover:bg-violet-100 text-slate-700 hover:text-[#7C3AED] cursor-pointer"
                          title="Edit Quiz Settings"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          disabled={busyId === selectedQuiz.id}
                          onClick={() => handleDeleteQuiz(selectedQuiz)}
                          className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Delete Quiz"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question Bank Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#7C3AED]" />
                          <span>Question Bank ({questions.length})</span>
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Each quiz needs at least 1 valid active question (with 1 correct option) before publishing.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openQuestionModal(null)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-sm cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Question</span>
                      </button>
                    </div>

                    {questionsLoading ? (
                      <div className="py-14 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                        Loading questions...
                      </div>
                    ) : questions.length === 0 ? (
                      <div className="p-8 rounded-2xl bg-[#FAF8FF] border border-violet-200/80 text-center space-y-2 text-xs text-slate-600">
                        <Award className="w-8 h-8 text-[#7C3AED] mx-auto" />
                        <p className="font-bold text-slate-900">No Questions Added Yet</p>
                        <p>Add multiple-choice questions here so students can take this assessment.</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {questions.map((question) => (
                          <div
                            key={question.id}
                            className="p-5 rounded-2xl bg-[#FAF8FF]/60 border border-violet-100 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-full bg-[#7C3AED] text-white text-[10px] font-bold">
                                    Q{question.questionOrder}
                                  </span>
                                  <span className="text-[11px] font-bold text-slate-600">
                                    {question.marks} mark{question.marks === 1 ? '' : 's'}
                                  </span>
                                </div>
                                <p className="text-sm font-bold text-slate-950">
                                  {question.questionText}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openQuestionModal(question)}
                                  className="p-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-600 hover:text-[#7C3AED] cursor-pointer"
                                  title="Edit Question"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestion(question)}
                                  className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  title="Delete Question"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {question.options.map((opt) => (
                                <div
                                  key={opt.id}
                                  className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                                    opt.correct
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                                      : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <span>{opt.optionText}</span>
                                  {opt.correct && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Create/Edit Quiz Modal */}
        {quizModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveQuiz}
              className="w-full max-w-lg rounded-3xl bg-white border border-violet-200 p-6 sm:p-7 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-extrabold text-slate-950">
                  {editingQuiz ? 'Edit Quiz Configuration' : 'Create New Quiz'}
                </h3>
                <button
                  type="button"
                  onClick={() => setQuizModalOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {quizFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {quizFormError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quiz Title *</label>
                  <input
                    type="text"
                    required
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    placeholder="e.g., Chapter 1 Speed & Alignment Check"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-950 focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Course Lesson *</label>
                  <select
                    value={qLessonId}
                    onChange={(e) => setQLessonId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                  >
                    {lessons.map((l) => (
                      <option key={l.lessonId} value={String(l.lessonId)}>
                        {l.courseTitle} — Ch. {l.lessonOrder}: {l.lessonTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={qDescription}
                    onChange={(e) => setQDescription(e.target.value)}
                    placeholder="Assessment scope and instructions..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Time (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={qTimeLimit}
                      onChange={(e) => setQTimeLimit(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Pass (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={qPassingScore}
                      onChange={(e) => setQPassingScore(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Max Tries
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={qMaxAttempts}
                      onChange={(e) => setQMaxAttempts(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setQuizModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quizSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {quizSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingQuiz ? 'Save Quiz' : 'Create Draft Quiz'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Create/Edit Question Modal */}
        {questionModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <form
              onSubmit={handleSaveQuestion}
              className="w-full max-w-2xl rounded-3xl bg-white border border-violet-200 p-6 sm:p-7 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-extrabold text-slate-950">
                  {editingQuestion ? `Edit Question #${editingQuestion.questionOrder}` : 'Add Question'}
                </h3>
                <button
                  type="button"
                  onClick={() => setQuestionModalOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {questionFormError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {questionFormError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Question Prompt *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Enter your assessment question..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-950 focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Marks</label>
                    <input
                      type="number"
                      min={1}
                      value={questionMarks}
                      onChange={(e) => setQuestionMarks(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Order</label>
                    <input
                      type="number"
                      min={1}
                      value={questionOrder}
                      onChange={(e) => setQuestionOrder(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Answer Options (Select the 1 correct option)
                    </label>
                    {options.length < 6 && (
                      <button
                        type="button"
                        onClick={() =>
                          setOptions((prev) => [...prev, { optionText: '', correct: false }])
                        }
                        className="text-xs font-bold text-[#7C3AED] hover:underline cursor-pointer"
                      >
                        + Add Option
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correctOptionRadio"
                          checked={opt.correct}
                          onChange={() =>
                            setOptions((prev) =>
                              prev.map((item, i) => ({ ...item, correct: i === idx }))
                            )
                          }
                          aria-label={`Mark option ${idx + 1} as correct`}
                          className="w-4 h-4 accent-emerald-600 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={opt.optionText}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, optionText: val } : item
                              )
                            );
                          }}
                          placeholder={`Option ${idx + 1}`}
                          className={`flex-1 px-3.5 py-2 rounded-xl border text-xs focus:outline-none ${
                            opt.correct
                              ? 'bg-emerald-50/70 border-emerald-300 text-slate-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                        {options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setOptions((prev) => {
                                const next = prev.filter((_, i) => i !== idx);
                                if (!next.some((o) => o.correct) && next.length > 0) {
                                  next[0] = { ...next[0], correct: true };
                                }
                                return next;
                              });
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setQuestionModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={questionSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {questionSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingQuestion ? 'Save Question' : 'Add Question'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
