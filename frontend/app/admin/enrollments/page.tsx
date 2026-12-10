'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import {
  CourseEnrollmentAnalyticsResponse,
  StudentAnalyticsResponse,
} from '@/types/analytics';
import { CourseResponse } from '@/types/course';
import {
  EnrollmentResponse,
  EnrollmentStatus,
  EnrollmentSummaryResponse,
} from '@/types/enrollment';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Info,
  Layers,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';

type ActiveTab = 'PERSONS' | 'RECORDS';
type StudentFilterMode = 'ENROLLED' | 'ALL';
type StudentStatusFilter = 'ALL' | 'ACTIVE' | 'COMPLETED' | 'PENDING_PAYMENT' | 'CANCELLED';

export default function AdminEnrollmentsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('PERSONS');

  const [students, setStudents] = useState<StudentAnalyticsResponse[]>([]);
  const [courseAnalytics, setCourseAnalytics] = useState<CourseEnrollmentAnalyticsResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [summary, setSummary] = useState<EnrollmentSummaryResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingEnrollmentId, setUpdatingEnrollmentId] = useState<number | null>(null);

  // Admin Assign Student Enrollment Modal
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignCourseId, setAssignCourseId] = useState('');
  const [assignStatus, setAssignStatus] = useState<EnrollmentStatus>('ACTIVE');
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Filters for Enrolled Persons tab
  const [studentSearch, setStudentSearch] = useState('');
  const [studentMode, setStudentMode] = useState<StudentFilterMode>('ENROLLED');
  const [studentStatusFilter, setStudentStatusFilter] = useState<StudentStatusFilter>('ALL');

  // Filters for Course Enrollments tab
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL');
  const [recordStatusFilter, setRecordStatusFilter] = useState<'ALL' | EnrollmentStatus>('ALL');
  const [recordSearch, setRecordSearch] = useState('');

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const loadAll = useCallback(async (courseFilterId: string) => {
    setLoading(true);
    setError(null);
    try {
      const [studentRes, summaryRes, courseAnalyticsRes, allCoursesRes, enrollmentsRes] =
        await Promise.all([
          api.getAdminStudentAnalytics(),
          api.getEnrollmentSummary(),
          api.getAdminCourseAnalytics(),
          api.getAllCoursesAdmin(),
          courseFilterId === 'ALL'
            ? api.getAllEnrollmentsAdmin()
            : api.getEnrollmentsByCourseAdmin(Number(courseFilterId)),
        ]);

      setStudents(studentRes);
      setSummary(summaryRes);
      setCourseAnalytics(courseAnalyticsRes);
      setCourses(allCoursesRes);
      setEnrollments(enrollmentsRes);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load enrollment data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [studentRes, summaryRes, courseAnalyticsRes, allCoursesRes, enrollmentsRes] =
          await Promise.all([
            api.getAdminStudentAnalytics(),
            api.getEnrollmentSummary(),
            api.getAdminCourseAnalytics(),
            api.getAllCoursesAdmin(),
            api.getAllEnrollmentsAdmin(),
          ]);

        if (!active) return;
        setStudents(studentRes);
        setSummary(summaryRes);
        setCourseAnalytics(courseAnalyticsRes);
        setCourses(allCoursesRes);
        setEnrollments(enrollmentsRes);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load enrollment data.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleCourseFilterChange = async (nextCourseId: string) => {
    setSelectedCourseId(nextCourseId);
    setRecordsLoading(true);
    setError(null);
    try {
      const list =
        nextCourseId === 'ALL'
          ? await api.getAllEnrollmentsAdmin()
          : await api.getEnrollmentsByCourseAdmin(Number(nextCourseId));
      setEnrollments(list);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to filter enrollments by course.'));
    } finally {
      setRecordsLoading(false);
    }
  };

  const openAssignModal = () => {
    setAssignStudentId(students[0]?.studentId ? String(students[0].studentId) : '');
    setAssignCourseId(courses[0]?.id ? String(courses[0].id) : '');
    setAssignStatus('ACTIVE');
    setAssignError(null);
    setAssignOpen(true);
  };

  const handleAssignEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);
    setError(null);
    setFeedback(null);

    if (!assignStudentId || !assignCourseId) {
      setAssignError('Please choose both a student and a course.');
      return;
    }

    setAssignBusy(true);
    try {
      const created = await api.assignEnrollmentAdmin(
        Number(assignStudentId),
        Number(assignCourseId),
        assignStatus
      );
      setAssignOpen(false);
      setFeedback(
        `Enrolled ${created.studentName || 'student'} in "${created.courseTitle}" (${created.status}).`
      );
      await loadAll(selectedCourseId);
    } catch (err: unknown) {
      setAssignError(getErrorMessage(err, 'Failed to assign enrollment.'));
    } finally {
      setAssignBusy(false);
    }
  };

  const handleStatusUpdate = async (
    enrollment: EnrollmentResponse,
    nextStatus: EnrollmentStatus
  ) => {
    setUpdatingEnrollmentId(enrollment.enrollmentId);
    setError(null);
    setFeedback(null);
    try {
      const updated = await api.updateEnrollmentStatusAdmin(enrollment.enrollmentId, nextStatus);
      setFeedback(
        `Enrollment #${updated.enrollmentId} (${updated.courseTitle}) updated to ${updated.status}.`
      );
      await loadAll(selectedCourseId);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to update enrollment status.'));
    } finally {
      setUpdatingEnrollmentId(null);
    }
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    let headers: string[];
    let rows: string[];
    let filename: string;

    if (activeTab === 'PERSONS') {
      headers = [
        'Student ID',
        'Name',
        'Email',
        'Total',
        'Active',
        'Completed',
        'Pending Payment',
        'Cancelled',
      ];
      rows = filteredStudents.map((s) =>
        [
          s.studentId,
          s.studentName,
          s.email,
          s.totalEnrollments,
          s.activeEnrollments,
          s.completedEnrollments,
          s.pendingPayments,
          s.cancelledEnrollments,
        ]
          .map(escapeCsv)
          .join(',')
      );
      filename = 'enrolled-students-report.csv';
    } else {
      headers = [
        'Enrollment ID',
        'Student Name',
        'Student Email',
        'Course',
        'Category',
        'Level',
        'Status',
        'Enrolled At',
      ];
      rows = filteredEnrollments.map((item) =>
        [
          item.enrollmentId,
          item.studentName || '',
          item.studentEmail || '',
          item.courseTitle,
          item.category,
          item.level,
          item.status,
          item.enrolledAt,
        ]
          .map(escapeCsv)
          .join(',')
      );
      filename = 'course-enrollments-report.csv';
    }

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const enrolledPersonsCount = students.filter((s) => s.totalEnrollments > 0).length;

  const filteredStudents = students.filter((s) => {
    if (studentMode === 'ENROLLED' && s.totalEnrollments === 0) {
      return false;
    }

    const q = studentSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      s.studentName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      String(s.studentId).includes(q);

    if (!matchesQuery) return false;

    switch (studentStatusFilter) {
      case 'ACTIVE':
        return s.activeEnrollments > 0;
      case 'COMPLETED':
        return s.completedEnrollments > 0;
      case 'PENDING_PAYMENT':
        return s.pendingPayments > 0;
      case 'CANCELLED':
        return s.cancelledEnrollments > 0;
      case 'ALL':
      default:
        return true;
    }
  });

  const filteredEnrollments = enrollments.filter((e) => {
    const matchesStatus = recordStatusFilter === 'ALL' || e.status === recordStatusFilter;
    const q = recordSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      e.courseTitle.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q) ||
      e.level.toLowerCase().includes(q) ||
      (e.studentName || '').toLowerCase().includes(q) ||
      (e.studentEmail || '').toLowerCase().includes(q) ||
      String(e.enrollmentId).includes(q);
    return matchesStatus && matchesQuery;
  });

  const getEnrollmentStatusBadge = (status: EnrollmentStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'COMPLETED':
        return 'bg-violet-100 text-[#6D28D9] border-violet-200';
      case 'PENDING_PAYMENT':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'CANCELLED':
      default:
        return 'bg-rose-50 text-rose-700 border-rose-200';
    }
  };

  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <Link
              href="/admin/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED] mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Overview
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <Users className="h-6 w-6 text-[#7C3AED]" />
              <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Enrolled Persons &amp; Course Enrollments
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-100 text-[#7C3AED] border border-violet-200">
                {enrolledPersonsCount} Enrolled Students
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Monitor every enrolled student, enrollment statuses, and course-wise distribution
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={students.length === 0 || courses.length === 0}
              onClick={openAssignModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Enroll Student</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <UserCheck className="h-3.5 w-3.5" />
              All Users &amp; Approvals
            </Link>
            <button
              type="button"
              onClick={() => loadAll(selectedCourseId)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-violet-300 text-slate-700 text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            {
              label: 'Total Enrollments',
              value: summary?.totalEnrollments ?? 0,
              icon: Layers,
              color: 'text-[#7C3AED] bg-violet-50',
            },
            {
              label: 'Active',
              value: summary?.activeEnrollments ?? 0,
              icon: CheckCircle2,
              color: 'text-emerald-700 bg-emerald-50',
            },
            {
              label: 'Completed',
              value: summary?.completedEnrollments ?? 0,
              icon: BookOpen,
              color: 'text-indigo-700 bg-indigo-50',
            },
            {
              label: 'Pending Payment',
              value: summary?.pendingPayments ?? 0,
              icon: Clock,
              color: 'text-amber-700 bg-amber-50',
            },
            {
              label: 'Cancelled',
              value: summary?.cancelledEnrollments ?? 0,
              icon: XCircle,
              color: 'text-rose-700 bg-rose-50',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="glass-card p-4 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500">{stat.label}</span>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${stat.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-slate-950">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-semibold">{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('PERSONS')}
            className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'PERSONS'
                ? 'bg-[#7C3AED] text-white shadow-md shadow-violet-600/20'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-[#7C3AED]'
            }`}
          >
            Enrolled Persons ({enrolledPersonsCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('RECORDS')}
            className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'RECORDS'
                ? 'bg-[#7C3AED] text-white shadow-md shadow-violet-600/20'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-[#7C3AED]'
            }`}
          >
            Course Enrollments &amp; Breakdown ({enrollments.length})
          </button>
        </div>

        {loading ? (
          <div className="glass-card rounded-3xl py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
            <span className="text-xs font-medium">Loading enrolled persons and analytics...</span>
          </div>
        ) : activeTab === 'PERSONS' ? (
          <div className="space-y-4">
            {/* Filters */}
            <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search enrolled persons by name, email, or student ID..."
                  className="w-full pl-10 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={studentMode}
                  onChange={(e) => setStudentMode(e.target.value as StudentFilterMode)}
                  className="px-3.5 py-2 text-xs rounded-xl glass-input text-slate-700 font-semibold focus:outline-none"
                >
                  <option value="ENROLLED">Enrolled Persons Only</option>
                  <option value="ALL">All Students ({students.length})</option>
                </select>

                <select
                  value={studentStatusFilter}
                  onChange={(e) =>
                    setStudentStatusFilter(e.target.value as StudentStatusFilter)
                  }
                  className="px-3.5 py-2 text-xs rounded-xl glass-input text-slate-700 font-semibold focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">Has Active</option>
                  <option value="COMPLETED">Has Completed</option>
                  <option value="PENDING_PAYMENT">Has Pending Payment</option>
                  <option value="CANCELLED">Has Cancelled</option>
                </select>
              </div>
            </div>

            {/* Enrolled Persons Table */}
            <div className="glass-card rounded-3xl overflow-hidden">
              {filteredStudents.length === 0 ? (
                <div className="py-16 text-center text-slate-500 space-y-1">
                  <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold text-slate-800">No matching enrolled persons</p>
                  <p className="text-xs">
                    {studentMode === 'ENROLLED' && students.length > 0
                      ? 'No students have enrolled in a course yet. Switch to "All Students" to view registered student accounts.'
                      : 'Adjust your search or status filter.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Student ID</th>
                        <th className="px-6 py-3.5">Enrolled Person</th>
                        <th className="px-6 py-3.5 text-center">Total</th>
                        <th className="px-6 py-3.5 text-center">Active</th>
                        <th className="px-6 py-3.5 text-center">Completed</th>
                        <th className="px-6 py-3.5 text-center">Pending Pay</th>
                        <th className="px-6 py-3.5 text-center">Cancelled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s) => (
                        <tr key={s.studentId} className="hover:bg-violet-50/30 transition-colors">
                          <td className="px-6 py-4 font-mono text-slate-400">#{s.studentId}</td>
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{s.studentName}</div>
                            <div className="text-slate-500">{s.email}</div>
                          </td>
                          <td className="px-6 py-4 text-center font-extrabold text-slate-900">
                            {s.totalEnrollments}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {s.activeEnrollments}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-violet-100 text-[#6D28D9] border border-violet-200">
                              {s.completedEnrollments}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              {s.pendingPayments}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex min-w-[28px] justify-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              {s.cancelledEnrollments}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Course-by-Course Summary */}
            {courseAnalytics.length > 0 && (
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-sm font-extrabold text-slate-900">
                  Course-Wise Enrollment Summary
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {courseAnalytics.map((ca) => (
                    <button
                      key={ca.courseId}
                      type="button"
                      onClick={() => handleCourseFilterChange(String(ca.courseId))}
                      className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                        selectedCourseId === String(ca.courseId)
                          ? 'bg-[#F8F6FF] border-[#7C3AED] shadow-sm'
                          : 'bg-white border-slate-200 hover:border-violet-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold text-slate-900 line-clamp-1">
                        {ca.courseTitle}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                        <span className="font-bold text-[#7C3AED]">
                          Total: {ca.totalEnrollments}
                        </span>
                        <span className="text-emerald-700 font-semibold">
                          Active: {ca.activeEnrollments}
                        </span>
                        <span className="text-indigo-700 font-semibold">
                          Completed: {ca.completedEnrollments}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Filter Bar for Enrollment Records */}
            <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Search enrollment records by course, category, level, or ID..."
                  className="w-full pl-10 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>

              <select
                value={selectedCourseId}
                onChange={(e) => handleCourseFilterChange(e.target.value)}
                className="px-3.5 py-2 text-xs rounded-xl glass-input text-slate-700 font-semibold focus:outline-none"
              >
                <option value="ALL">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>

              <select
                value={recordStatusFilter}
                onChange={(e) =>
                  setRecordStatusFilter(e.target.value as 'ALL' | EnrollmentStatus)
                }
                className="px-3.5 py-2 text-xs rounded-xl glass-input text-slate-700 font-semibold focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 text-[11px] text-slate-600 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#7C3AED] shrink-0 mt-0.5" />
              <span>
                Showing course enrollment records ordered newest first with enrolled student details. Use{' '}
                <Link href="/admin/users" className="font-bold text-[#7C3AED] hover:underline">
                  Complete User Directory
                </Link>{' '}
                to inspect every user&apos;s school, phone, specialization, photo, and approval details.
              </span>
            </div>

            {/* Enrollment Records Table */}
            <div className="glass-card rounded-3xl overflow-hidden">
              {recordsLoading ? (
                <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="h-5 w-5 animate-spin text-[#7C3AED]" />
                  <span>Loading course enrollments...</span>
                </div>
              ) : filteredEnrollments.length === 0 ? (
                <div className="py-16 text-center text-slate-500 space-y-1">
                  <BookOpen className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  <p className="text-sm font-bold text-slate-800">No enrollment records found</p>
                  <p className="text-xs">Adjust the course or status filters above.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                      <tr>
                        <th className="px-6 py-3.5">Enrollment ID</th>
                        <th className="px-6 py-3.5">Enrolled Person</th>
                        <th className="px-6 py-3.5">Course</th>
                        <th className="px-6 py-3.5">Category &amp; Level</th>
                        <th className="px-6 py-3.5">Status</th>
                        <th className="px-6 py-3.5">Enrolled Date</th>
                        <th className="px-6 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEnrollments.map((item) => {
                        const rowBusy = updatingEnrollmentId === item.enrollmentId;
                        return (
                          <tr
                            key={item.enrollmentId}
                            className="hover:bg-violet-50/30 transition-colors"
                          >
                            <td className="px-6 py-4 font-mono text-slate-400">
                              #{item.enrollmentId}
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900">
                                {item.studentName || `Student #${item.studentId ?? '—'}`}
                              </div>
                              {item.studentEmail && (
                                <div className="text-slate-500">{item.studentEmail}</div>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <Link
                                href={`/courses/${item.courseId}`}
                                className="font-bold text-slate-900 hover:text-[#7C3AED]"
                              >
                                {item.courseTitle}
                              </Link>
                            </td>
                            <td className="px-6 py-4 text-slate-600">
                              {item.category} • <span className="font-semibold">{item.level}</span>
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getEnrollmentStatusBadge(
                                  item.status
                                )}`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-slate-500">
                              {item.enrolledAt
                                ? new Date(item.enrolledAt).toLocaleString()
                                : 'N/A'}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-wrap items-center justify-end gap-1.5">
                                {item.status === 'PENDING_PAYMENT' && (
                                  <button
                                    type="button"
                                    disabled={rowBusy}
                                    onClick={() => handleStatusUpdate(item, 'ACTIVE')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-60"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Activate</span>
                                  </button>
                                )}

                                {item.status === 'ACTIVE' && (
                                  <button
                                    type="button"
                                    disabled={rowBusy}
                                    onClick={() => handleStatusUpdate(item, 'COMPLETED')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-100 hover:bg-[#7C3AED] text-[#6D28D9] hover:text-white border border-violet-200 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    <Award className="w-3 h-3" />
                                    <span>Complete</span>
                                  </button>
                                )}

                                {(item.status === 'ACTIVE' || item.status === 'PENDING_PAYMENT') && (
                                  <button
                                    type="button"
                                    disabled={rowBusy}
                                    onClick={() => handleStatusUpdate(item, 'CANCELLED')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>Cancel</span>
                                  </button>
                                )}

                                {item.status === 'CANCELLED' && (
                                  <button
                                    type="button"
                                    disabled={rowBusy}
                                    onClick={() => handleStatusUpdate(item, 'ACTIVE')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Reactivate</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Admin Assign Student Enrollment Modal */}
      {assignOpen && (
        <div
          onClick={() => {
            if (!assignBusy) setAssignOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Admin Enrollment Desk
                </span>
                <h3 className="text-base font-extrabold text-slate-950">Enroll Student in Course</h3>
              </div>
              <button
                type="button"
                disabled={assignBusy}
                onClick={() => setAssignOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {assignError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{assignError}</span>
              </div>
            )}

            <form onSubmit={handleAssignEnrollment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student Account</label>
                <select
                  required
                  value={assignStudentId}
                  onChange={(e) => setAssignStudentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900 font-semibold"
                >
                  <option value="">Select student...</option>
                  {students.map((st) => (
                    <option key={st.studentId} value={String(st.studentId)}>
                      #{st.studentId} · {st.studentName} ({st.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Course</label>
                <select
                  required
                  value={assignCourseId}
                  onChange={(e) => setAssignCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900 font-semibold"
                >
                  <option value="">Select course...</option>
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      #{c.id} · {c.title} ({c.published ? 'Published' : 'Draft'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Status</label>
                <select
                  value={assignStatus}
                  onChange={(e) => setAssignStatus(e.target.value as EnrollmentStatus)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900 font-semibold"
                >
                  <option value="ACTIVE">ACTIVE (Instant Access)</option>
                  <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={assignBusy}
                  onClick={() => setAssignOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assignBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {assignBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{assignBusy ? 'Assigning...' : 'Confirm Enrollment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
