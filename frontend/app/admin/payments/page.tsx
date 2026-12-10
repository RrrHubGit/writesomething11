'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { RevenueAnalyticsResponse, StudentAnalyticsResponse } from '@/types/analytics';
import { CourseResponse } from '@/types/course';
import { PaymentMethod, PaymentResponse, PaymentStatus } from '@/types/payment';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  FileText,
  Loader2,
  PlusCircle,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';

type StatusTab = 'ALL' | PaymentStatus;

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [revenue, setRevenue] = useState<RevenueAnalyticsResponse | null>(null);
  const [students, setStudents] = useState<StudentAnalyticsResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  // Manual Payment Modal
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordStudentId, setRecordStudentId] = useState('');
  const [recordCourseId, setRecordCourseId] = useState('');
  const [recordMethod, setRecordMethod] = useState<PaymentMethod>('ADMIN_MANUAL');
  const [recordAmount, setRecordAmount] = useState('');
  const [recordStatus, setRecordStatus] = useState<PaymentStatus>('SUCCESS');
  const [recordDetails, setRecordDetails] = useState('Offline Cash / Bank Transfer');
  const [recordNotes, setRecordNotes] = useState('');
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Refund Modal
  const [refundTarget, setRefundTarget] = useState<PaymentResponse | null>(null);
  const [revokeEnrollment, setRevokeEnrollment] = useState(true);
  const [refundBusy, setRefundBusy] = useState(false);

  // Receipt Preview Modal
  const [receiptTarget, setReceiptTarget] = useState<PaymentResponse | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payList, revRes, studentList, courseList] = await Promise.all([
        api.getAllPaymentsAdmin(),
        api.getRevenueAnalytics(),
        api.getAdminStudentAnalytics().catch(() => [] as StudentAnalyticsResponse[]),
        api.getAllCoursesAdmin().catch(() => [] as CourseResponse[]),
      ]);
      setPayments(payList || []);
      setRevenue(revRes);
      setStudents(studentList || []);
      setCourses(courseList || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load payments ledger.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [payList, revRes, studentList, courseList] = await Promise.all([
          api.getAllPaymentsAdmin(),
          api.getRevenueAnalytics(),
          api.getAdminStudentAnalytics().catch(() => [] as StudentAnalyticsResponse[]),
          api.getAllCoursesAdmin().catch(() => [] as CourseResponse[]),
        ]);
        if (!active) return;
        setPayments(payList || []);
        setRevenue(revRes);
        setStudents(studentList || []);
        setCourses(courseList || []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load payments ledger.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const openRecordModal = () => {
    const firstCourse = courses[0];
    setRecordStudentId(students[0]?.studentId ? String(students[0].studentId) : '');
    setRecordCourseId(firstCourse?.id ? String(firstCourse.id) : '');
    setRecordAmount(firstCourse?.price ? String(firstCourse.price) : '49.00');
    setRecordMethod('ADMIN_MANUAL');
    setRecordStatus('SUCCESS');
    setRecordDetails('Admin Desk Verified Transfer');
    setRecordNotes('');
    setRecordError(null);
    setRecordOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordError(null);
    setError(null);
    setFeedback(null);

    if (!recordStudentId || !recordCourseId) {
      setRecordError('Please select a student and course.');
      return;
    }

    setRecordBusy(true);
    try {
      const created = await api.recordManualPaymentAdmin({
        studentId: Number(recordStudentId),
        courseId: Number(recordCourseId),
        paymentMethod: recordMethod,
        amount: recordAmount ? Number(recordAmount) : undefined,
        status: recordStatus,
        paymentDetails: recordDetails,
        notes: recordNotes,
      });
      setRecordOpen(false);
      setFeedback(
        `Recorded ${created.status} payment (${created.transactionReference}) for ${created.studentName}.`
      );
      await loadAll();
    } catch (err: unknown) {
      setRecordError(getErrorMessage(err, 'Unable to record manual payment.'));
    } finally {
      setRecordBusy(false);
    }
  };

  const handleVerifyPayment = async (p: PaymentResponse) => {
    setBusyId(p.paymentId);
    setError(null);
    setFeedback(null);
    try {
      const verified = await api.verifyPaymentAdmin(p.paymentId);
      setFeedback(
        `Payment ${verified.transactionReference} verified & enrollment activated!`
      );
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to verify payment.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    setRefundBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const refunded = await api.refundPaymentAdmin(refundTarget.paymentId, revokeEnrollment);
      setRefundTarget(null);
      setFeedback(
        `Refund processed for ${refunded.transactionReference}${revokeEnrollment ? ' and enrollment cancelled' : ''}.`
      );
      await loadAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to refund payment.'));
      setRefundTarget(null);
    } finally {
      setRefundBusy(false);
    }
  };

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusTab !== 'ALL' && p.status !== statusTab) return false;
      if (!q) return true;
      return (
        p.transactionReference.toLowerCase().includes(q) ||
        (p.receiptNumber || '').toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentEmail.toLowerCase().includes(q) ||
        p.courseTitle.toLowerCase().includes(q) ||
        p.paymentMethod.toLowerCase().includes(q)
      );
    });
  }, [payments, statusTab, searchQuery]);

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Payment ID',
      'Receipt Number',
      'Transaction Ref',
      'Student',
      'Email',
      'Course',
      'Method',
      'Original',
      'Discount',
      'Amount',
      'Status',
      'Timestamp',
    ];
    const rows = filteredPayments.map((p) =>
      [
        p.paymentId,
        p.receiptNumber || '',
        p.transactionReference,
        p.studentName,
        p.studentEmail,
        p.courseTitle,
        p.paymentMethod,
        p.originalAmount,
        p.discountAmount,
        p.amount,
        p.status,
        p.paidAt || p.createdAt,
      ]
        .map(esc)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'platform-payments-ledger.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getBadgeClass = (status: PaymentStatus) => {
    switch (status) {
      case 'SUCCESS':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PENDING':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'FAILED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'REFUNDED':
      default:
        return 'bg-violet-50 text-[#7C3AED] border-violet-200';
    }
  };

  const refundedCount = payments.filter((p) => p.status === 'REFUNDED').length;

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
              <CreditCard className="h-6 w-6 text-[#7C3AED]" />
              <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Payments Ledger &amp; Revenue Operations
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-100 text-[#7C3AED] border border-violet-200">
                ${Number(revenue?.totalRevenue ?? 0).toFixed(2)} Verified
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Verify pending checkouts, log offline receipts, handle refunds, and monitor live revenue
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={students.length === 0 || courses.length === 0}
              onClick={openRecordModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Record Payment</span>
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold shadow-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-violet-300 text-slate-700 text-xs font-bold shadow-xs cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Revenue KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            {
              label: 'Verified Revenue',
              value: `$${Number(revenue?.totalRevenue ?? 0).toFixed(2)}`,
              icon: DollarSign,
              color: 'text-[#7C3AED] bg-violet-50',
            },
            {
              label: 'Successful',
              value: revenue?.totalSuccessfulPayments ?? 0,
              icon: CheckCircle2,
              color: 'text-emerald-700 bg-emerald-50',
            },
            {
              label: 'Pending Checkout',
              value: revenue?.totalPendingPayments ?? 0,
              icon: Clock,
              color: 'text-amber-700 bg-amber-50',
            },
            {
              label: 'Failed Attempts',
              value: revenue?.totalFailedPayments ?? 0,
              icon: XCircle,
              color: 'text-rose-700 bg-rose-50',
            },
            {
              label: 'Refunded',
              value: refundedCount,
              icon: RotateCcw,
              color: 'text-indigo-700 bg-indigo-50',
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

        {/* Filter Bar */}
        <div className="glass-card p-4 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(['ALL', 'SUCCESS', 'PENDING', 'FAILED', 'REFUNDED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  statusTab === tab
                    ? 'bg-[#7C3AED] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-violet-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, course, receipt, ref..."
              className="w-full sm:w-72 pl-10 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
            />
          </div>
        </div>

        {/* Payments Table */}
        <div className="glass-card rounded-3xl overflow-hidden">
          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
              <span>Loading payment ledger...</span>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="py-16 text-center text-slate-500 space-y-2">
              <ShieldCheck className="h-8 w-8 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-800">No payments match your filter</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold">
                  <tr>
                    <th className="px-6 py-3.5">Ref / Receipt</th>
                    <th className="px-6 py-3.5">Student</th>
                    <th className="px-6 py-3.5">Course</th>
                    <th className="px-6 py-3.5">Method</th>
                    <th className="px-6 py-3.5">Amount</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => {
                    const rowBusy = busyId === p.paymentId;
                    return (
                      <tr key={p.paymentId} className="hover:bg-violet-50/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-mono font-bold text-slate-900">
                            {p.transactionReference}
                          </div>
                          {p.receiptNumber && (
                            <div className="text-[11px] font-mono text-[#7C3AED]">
                              {p.receiptNumber}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{p.studentName}</div>
                          <div className="text-slate-500">{p.studentEmail}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{p.courseTitle}</div>
                          <div className="text-[11px] text-slate-500">
                            Enrollment: {p.enrollmentStatus || `#${p.enrollmentId}`}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-800">{p.paymentMethod}</div>
                          {p.paymentDetails && (
                            <div className="text-[11px] text-slate-500">{p.paymentDetails}</div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-extrabold text-slate-950">
                            ${Number(p.amount).toFixed(2)}
                          </div>
                          {Number(p.discountAmount) > 0 && (
                            <div className="text-[10px] text-emerald-700 font-semibold">
                              -${Number(p.discountAmount).toFixed(2)} ({p.couponCode})
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getBadgeClass(
                              p.status
                            )}`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {(p.status === 'PENDING' || p.status === 'FAILED') && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => handleVerifyPayment(p)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Verify &amp; Activate</span>
                              </button>
                            )}

                            {p.status === 'SUCCESS' && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => {
                                  setRevokeEnrollment(true);
                                  setRefundTarget(p);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Refund</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setReceiptTarget(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white border border-violet-200 text-[10px] font-bold transition-colors cursor-pointer"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Receipt</span>
                            </button>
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

      {/* Record Manual Payment Modal */}
      {recordOpen && (
        <div
          onClick={() => {
            if (!recordBusy) setRecordOpen(false);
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
                  Admin Billing Desk
                </span>
                <h3 className="text-base font-extrabold text-slate-950">Record Manual Payment</h3>
              </div>
              <button
                type="button"
                disabled={recordBusy}
                onClick={() => setRecordOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {recordError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{recordError}</span>
              </div>
            )}

            <form onSubmit={handleRecordPayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student</label>
                <select
                  required
                  value={recordStudentId}
                  onChange={(e) => setRecordStudentId(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900 font-semibold"
                >
                  <option value="">Select student...</option>
                  {students.map((s) => (
                    <option key={s.studentId} value={String(s.studentId)}>
                      #{s.studentId} · {s.studentName} ({s.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Course</label>
                <select
                  required
                  value={recordCourseId}
                  onChange={(e) => {
                    const idStr = e.target.value;
                    setRecordCourseId(idStr);
                    const c = courses.find((x) => String(x.id) === idStr);
                    if (c && Number(c.price) > 0) {
                      setRecordAmount(String(c.price));
                    }
                  }}
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900 font-semibold"
                >
                  <option value="">Select course...</option>
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      #{c.id} · {c.title} (${Number(c.price || 0).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={recordAmount}
                    onChange={(e) => setRecordAmount(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={recordStatus}
                    onChange={(e) => setRecordStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900 font-semibold"
                  >
                    <option value="SUCCESS">SUCCESS (Unlock Now)</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Method</label>
                <select
                  value={recordMethod}
                  onChange={(e) => setRecordMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900 font-semibold"
                >
                  <option value="ADMIN_MANUAL">ADMIN_MANUAL</option>
                  <option value="UPI">UPI</option>
                  <option value="NET_BANKING">NET_BANKING</option>
                  <option value="CARD">CARD</option>
                  <option value="WALLET">WALLET</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reference / Notes
                </label>
                <input
                  type="text"
                  value={recordDetails}
                  onChange={(e) => setRecordDetails(e.target.value)}
                  placeholder="Bank transfer reference..."
                  className="w-full px-3.5 py-2 text-xs rounded-xl glass-input text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={recordBusy}
                  onClick={() => setRecordOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {recordBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Payment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Confirmation Modal */}
      {refundTarget && (
        <div
          onClick={() => {
            if (!refundBusy) setRefundTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-rose-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                  Issue Tuition Refund
                </span>
                <h3 className="text-base font-extrabold text-slate-950 mt-0.5">
                  Refund ${Number(refundTarget.amount).toFixed(2)}
                </h3>
                <p className="text-xs text-slate-500">
                  {refundTarget.studentName} · {refundTarget.courseTitle}
                </p>
              </div>
              <button
                type="button"
                disabled={refundBusy}
                onClick={() => setRefundTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 cursor-pointer">
              <input
                type="checkbox"
                checked={revokeEnrollment}
                onChange={(e) => setRevokeEnrollment(e.target.checked)}
                className="rounded accent-rose-600"
              />
              <span>Also cancel student&apos;s course enrollment access</span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={refundBusy}
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Keep Payment
              </button>
              <button
                type="button"
                disabled={refundBusy}
                onClick={handleConfirmRefund}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {refundBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Refund</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {receiptTarget && (
        <div
          onClick={() => setReceiptTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-7 max-w-lg w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Admin Receipt Inspection
                </span>
                <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {receiptTarget.receiptNumber || receiptTarget.transactionReference}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Student</span>
                <span className="font-bold text-slate-900">
                  {receiptTarget.studentName} ({receiptTarget.studentEmail})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Course</span>
                <span className="font-bold text-slate-900">{receiptTarget.courseTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction Ref</span>
                <span className="font-mono font-bold text-slate-800">
                  {receiptTarget.transactionReference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method / Details</span>
                <span className="font-bold text-slate-800">
                  {receiptTarget.paymentMethod}
                  {receiptTarget.paymentDetails ? ` · ${receiptTarget.paymentDetails}` : ''}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm">
                <span className="font-bold text-slate-950">Paid Total</span>
                <span className="font-extrabold text-[#7C3AED]">
                  ${Number(receiptTarget.amount).toFixed(2)} ({receiptTarget.status})
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="px-5 py-2 rounded-full bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
