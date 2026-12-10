'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import PaymentCheckoutModal from '@/components/PaymentCheckoutModal';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { CourseResponse } from '@/types/course';
import { EnrollmentResponse } from '@/types/enrollment';
import { PaymentResponse, PaymentStatus } from '@/types/payment';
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
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';

type FilterTab = 'ALL' | PaymentStatus;

export default function StudentPaymentsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [checkoutTarget, setCheckoutTarget] = useState<{
    courseId: number;
    courseTitle: string;
    courseCategory?: string | null;
    courseLevel?: string | null;
    coursePrice: number;
    enrollmentId?: number;
    existingPayment?: PaymentResponse | null;
  } | null>(null);

  const [receiptModal, setReceiptModal] = useState<PaymentResponse | null>(null);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const fetchAll = useCallback(async () => {
    const [paymentList, enrollList, courseList] = await Promise.all([
      isStudent ? api.getMyPayments() : Promise.resolve([] as PaymentResponse[]),
      isStudent ? api.getMyEnrollments() : Promise.resolve([] as EnrollmentResponse[]),
      api.getPublishedCourses().catch(() => [] as CourseResponse[]),
    ]);
    setPayments(paymentList || []);
    setEnrollments(enrollList || []);
    setCourses(courseList || []);
  }, [isStudent]);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const init = async () => {
      try {
        const [paymentList, enrollList, courseList] = await Promise.all([
          user.role === 'STUDENT' ? api.getMyPayments() : Promise.resolve([] as PaymentResponse[]),
          user.role === 'STUDENT'
            ? api.getMyEnrollments()
            : Promise.resolve([] as EnrollmentResponse[]),
          api.getPublishedCourses().catch(() => [] as CourseResponse[]),
        ]);
        if (!active) return;
        setPayments(paymentList || []);
        setEnrollments(enrollList || []);
        setCourses(courseList || []);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load payment history.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [user]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    setFeedback(null);
    try {
      await fetchAll();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Unable to refresh payments.'));
    } finally {
      setRefreshing(false);
    }
  };

  const pendingEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'PENDING_PAYMENT'),
    [enrollments]
  );

  const metrics = useMemo(() => {
    const successful = payments.filter((p) => p.status === 'SUCCESS');
    const totalPaid = successful.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalSaved = successful.reduce((sum, p) => sum + Number(p.discountAmount || 0), 0);
    return {
      totalPaid,
      totalSaved,
      successCount: successful.length,
      pendingEnrollmentsCount: pendingEnrollments.length,
    };
  }, [payments, pendingEnrollments]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusTab !== 'ALL' && p.status !== statusTab) return false;
      if (!q) return true;
      return (
        p.courseTitle.toLowerCase().includes(q) ||
        p.transactionReference.toLowerCase().includes(q) ||
        (p.receiptNumber || '').toLowerCase().includes(q) ||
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
      'Course',
      'Method',
      'Original',
      'Discount',
      'Amount Paid',
      'Status',
      'Date',
    ];
    const rows = filteredPayments.map((p) =>
      [
        p.paymentId,
        p.receiptNumber || '',
        p.transactionReference,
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
    a.download = 'my-payments-history.csv';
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

  return (
    <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
      <div className="min-h-screen bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF]/50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header Hero Card */}
          <section className="rounded-[2rem] bg-white border border-violet-200/80 shadow-xl shadow-violet-950/5 p-6 sm:p-8 relative overflow-hidden space-y-6">
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-400/15 blur-3xl" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
                <Link
                  href={isAdmin ? '/admin/dashboard' : '/student/dashboard'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7C3AED]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Dashboard</span>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-[11px] font-bold uppercase tracking-wider">
                    <CreditCard className="w-3.5 h-3.5" /> Tuition &amp; Billing Center
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                    Codes: WRITE10 · WELCOME20 · SCHOLAR50
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
                  Payments &amp; <span className="text-[#7C3AED]">Receipts</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
                  Settle pending course tuition, apply scholarship promo codes, retry declined
                  transactions, and download official receipts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                {isAdmin && (
                  <Link
                    href="/admin/payments"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Admin Payment Ledger</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={filteredPayments.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing || loading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {isAdmin && (
              <div className="relative z-10 p-4 rounded-2xl bg-violet-50 border border-violet-200 text-xs text-slate-700 flex items-center justify-between gap-3">
                <span>
                  Signed in as <strong>Administrator</strong>. Open the Admin Payment Ledger to
                  audit revenue totals, verify transactions, record offline payments, and process
                  refunds.
                </span>
                <Link
                  href="/admin/payments"
                  className="px-4 py-2 rounded-full bg-[#7C3AED] text-white font-bold shrink-0"
                >
                  Open Admin Ledger
                </Link>
              </div>
            )}

            {isStudent && (
              <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500">Total Paid</div>
                    <div className="text-2xl font-extrabold text-slate-950 mt-0.5">
                      ${metrics.totalPaid.toFixed(2)}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center">
                    <DollarSign className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700">Successful</div>
                    <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">
                      {metrics.successCount}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-800">
                      Pending Checkouts
                    </div>
                    <div className="text-2xl font-extrabold text-amber-900 mt-0.5">
                      {metrics.pendingEnrollmentsCount}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-[#7C3AED]">Discounts Saved</div>
                    <div className="text-2xl font-extrabold text-[#5B21B6] mt-0.5">
                      ${metrics.totalSaved.toFixed(2)}
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                    <Tag className="w-4 h-4" />
                  </div>
                </div>
              </div>
            )}
          </section>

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

          {/* Pending Payment Enrollments Banner Cards */}
          {isStudent && pendingEnrollments.length > 0 && (
            <section className="glass-card rounded-3xl p-6 space-y-4 border border-amber-200 bg-amber-50/40">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Action Required
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-950">
                    Pending Tuition Enrollments ({pendingEnrollments.length})
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingEnrollments.map((en) => {
                  const courseObj = courses.find((c) => c.id === en.courseId);
                  const openPayment = payments.find(
                    (p) =>
                      p.enrollmentId === en.enrollmentId &&
                      (p.status === 'PENDING' || p.status === 'FAILED')
                  );
                  return (
                    <div
                      key={en.enrollmentId}
                      className="rounded-2xl bg-white border border-amber-200 p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase text-[#7C3AED]">
                          {en.category} · {en.level}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-950 line-clamp-2">
                          {en.courseTitle}
                        </h3>
                        <p className="text-lg font-extrabold text-slate-900 pt-1">
                          ${Number(courseObj?.price || openPayment?.originalAmount || 0).toFixed(2)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCheckoutTarget({
                            courseId: en.courseId,
                            courseTitle: en.courseTitle,
                            courseCategory: en.category,
                            courseLevel: en.level,
                            coursePrice: Number(
                              courseObj?.price || openPayment?.originalAmount || 0
                            ),
                            enrollmentId: en.enrollmentId,
                            existingPayment: openPayment || null,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Pay &amp; Unlock Course</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Transactions Ledger */}
          {isStudent && (
            <section className="space-y-4">
              <div className="glass-card rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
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
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search receipt, reference, course..."
                    className="pl-9 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 w-full sm:w-64"
                  />
                </div>
              </div>

              <div className="glass-card rounded-3xl overflow-hidden">
                {loading ? (
                  <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
                    <span>Loading payment records...</span>
                  </div>
                ) : filteredPayments.length === 0 ? (
                  <div className="py-16 text-center space-y-2 text-slate-500">
                    <Receipt className="w-9 h-9 mx-auto text-violet-300" />
                    <p className="text-sm font-bold text-slate-800">No transactions yet</p>
                    <p className="text-xs">
                      When you enroll in paid courses, checkout transactions and receipts appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold">
                        <tr>
                          <th className="px-6 py-3.5">Reference &amp; Receipt</th>
                          <th className="px-6 py-3.5">Course</th>
                          <th className="px-6 py-3.5">Method</th>
                          <th className="px-6 py-3.5">Amount</th>
                          <th className="px-6 py-3.5">Status</th>
                          <th className="px-6 py-3.5">Date</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPayments.map((p) => {
                          const courseObj = courses.find((c) => c.id === p.courseId);
                          return (
                            <tr key={p.paymentId} className="hover:bg-violet-50/30">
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
                                <Link
                                  href={`/courses/${p.courseId}`}
                                  className="font-bold text-slate-900 hover:text-[#7C3AED]"
                                >
                                  {p.courseTitle}
                                </Link>
                                {p.failureReason && p.status === 'FAILED' && (
                                  <p className="text-[11px] text-rose-600 mt-0.5">
                                    {p.failureReason}
                                  </p>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-semibold text-slate-800">{p.paymentMethod}</div>
                                {p.paymentDetails && (
                                  <div className="text-[11px] text-slate-500">
                                    {p.paymentDetails}
                                  </div>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-extrabold text-slate-950">
                                  ${Number(p.amount).toFixed(2)}
                                </div>
                                {Number(p.discountAmount) > 0 && (
                                  <div className="text-[10px] text-emerald-700 font-semibold">
                                    Saved ${Number(p.discountAmount).toFixed(2)} ({p.couponCode})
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
                              <td className="px-6 py-4 text-slate-500">
                                {new Date(p.paidAt || p.createdAt).toLocaleString()}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-end gap-2">
                                  {(p.status === 'FAILED' || p.status === 'PENDING') && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCheckoutTarget({
                                          courseId: p.courseId,
                                          courseTitle: p.courseTitle,
                                          courseCategory: p.courseCategory,
                                          courseLevel: p.courseLevel,
                                          coursePrice: Number(
                                            courseObj?.price || p.originalAmount || 0
                                          ),
                                          enrollmentId: p.enrollmentId,
                                          existingPayment: p,
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>{p.status === 'FAILED' ? 'Retry' : 'Complete'}</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setReceiptModal(p)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-violet-50 hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white border border-violet-200 text-[11px] font-bold cursor-pointer transition-colors"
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
            </section>
          )}
        </div>
      </div>

      {/* Checkout Modal */}
      {checkoutTarget && (
        <PaymentCheckoutModal
          open={Boolean(checkoutTarget)}
          onClose={() => setCheckoutTarget(null)}
          courseId={checkoutTarget.courseId}
          courseTitle={checkoutTarget.courseTitle}
          courseCategory={checkoutTarget.courseCategory}
          courseLevel={checkoutTarget.courseLevel}
          coursePrice={checkoutTarget.coursePrice}
          enrollmentId={checkoutTarget.enrollmentId}
          existingPayment={checkoutTarget.existingPayment}
          defaultBillingName={user?.fullName}
          defaultBillingEmail={user?.email}
          onPaymentUpdated={async () => {
            await fetchAll();
          }}
          onPaymentSuccess={async (payment) => {
            await fetchAll();
            setFeedback(
              `Receipt ${payment.receiptNumber || payment.transactionReference} verified! "${checkoutTarget.courseTitle}" is unlocked.`
            );
          }}
        />
      )}

      {/* Detailed Receipt Modal */}
      {receiptModal && (
        <div
          onClick={() => setReceiptModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-7 max-w-lg w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  WRITE SOMETHING Payment Receipt
                </span>
                <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
                  {receiptModal.receiptNumber || receiptModal.transactionReference}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Course</span>
                <span className="font-bold text-slate-900">{receiptModal.courseTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction Ref</span>
                <span className="font-mono font-bold text-slate-800">
                  {receiptModal.transactionReference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method</span>
                <span className="font-bold text-slate-800">
                  {receiptModal.paymentMethod}
                  {receiptModal.paymentDetails ? ` (${receiptModal.paymentDetails})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Original Tuition</span>
                <span className="font-semibold text-slate-900">
                  ${Number(receiptModal.originalAmount).toFixed(2)}
                </span>
              </div>
              {Number(receiptModal.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({receiptModal.couponCode || 'Promo'})</span>
                  <span className="font-bold">
                    -${Number(receiptModal.discountAmount).toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2.5 text-sm">
                <span className="font-bold text-slate-950">Total</span>
                <span className="font-extrabold text-[#7C3AED]">
                  ${Number(receiptModal.amount).toFixed(2)} ({receiptModal.status})
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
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
                onClick={() => setReceiptModal(null)}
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
