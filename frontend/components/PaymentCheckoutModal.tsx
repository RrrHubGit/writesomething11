'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { PaymentMethod, PaymentResponse } from '@/types/payment';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Play,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';

interface PaymentCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  courseId: number;
  courseTitle: string;
  courseCategory?: string | null;
  courseLevel?: string | null;
  coursePrice: number;
  enrollmentId?: number;
  existingPayment?: PaymentResponse | null;
  defaultBillingName?: string;
  defaultBillingEmail?: string;
  onPaymentSuccess?: (payment: PaymentResponse) => void;
  onPaymentUpdated?: (payment: PaymentResponse) => void;
}

const PROMO_CODES: Record<string, number> = {
  WRITE10: 10,
  WELCOME20: 20,
  SCHOLAR50: 50,
};

const ACCEPTED_PROMO_CODES: Record<string, number> = {
  ...PROMO_CODES,
  PROSCORE10: 10,
};

export default function PaymentCheckoutModal(props: PaymentCheckoutModalProps) {
  if (!props.open) return null;

  const dialogKey = `${props.courseId}-${props.enrollmentId ?? 'new'}-${
    props.existingPayment?.paymentId ?? 'none'
  }-${props.existingPayment?.status ?? 'init'}`;

  return <PaymentCheckoutDialog key={dialogKey} {...props} />;
}

function PaymentCheckoutDialog({
  onClose,
  courseId,
  courseTitle,
  courseCategory,
  courseLevel,
  coursePrice,
  enrollmentId,
  existingPayment,
  defaultBillingName = '',
  defaultBillingEmail = '',
  onPaymentSuccess,
  onPaymentUpdated,
}: PaymentCheckoutModalProps) {
  const initialMethod: PaymentMethod = existingPayment
    ? existingPayment.paymentMethod === 'ADMIN_MANUAL'
      ? 'CARD'
      : existingPayment.paymentMethod
    : 'CARD';

  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [couponInput, setCouponInput] = useState(existingPayment?.couponCode || '');
  const [appliedCoupon, setAppliedCoupon] = useState<string>(existingPayment?.couponCode || '');
  const [billingName, setBillingName] = useState(
    existingPayment?.billingName || defaultBillingName
  );
  const [billingEmail, setBillingEmail] = useState(
    existingPayment?.billingEmail || defaultBillingEmail
  );
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [upiId, setUpiId] = useState('student@okaxis');
  const [bankName, setBankName] = useState('HDFC Bank NetBanking');
  const [walletName, setWalletName] = useState('WRITE SOMETHING Instant Wallet');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultPayment, setResultPayment] = useState<PaymentResponse | null>(
    existingPayment?.status === 'SUCCESS' ? existingPayment : null
  );

  const effectiveBasePrice = useMemo(() => {
    if (existingPayment?.originalAmount && Number(existingPayment.originalAmount) > 0) {
      return Number(existingPayment.originalAmount);
    }
    return Number(coursePrice || 0);
  }, [existingPayment, coursePrice]);

  const discountPct = appliedCoupon ? ACCEPTED_PROMO_CODES[appliedCoupon] || 0 : 0;
  const discountAmount = useMemo(
    () => Math.round(effectiveBasePrice * discountPct) / 100,
    [effectiveBasePrice, discountPct]
  );
  const finalAmount = useMemo(
    () => Math.max(0, Number((effectiveBasePrice - discountAmount).toFixed(2))),
    [effectiveBasePrice, discountAmount]
  );

  const handleApplyCoupon = () => {
    setError(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon('');
      return;
    }
    if (!ACCEPTED_PROMO_CODES[code]) {
      setError('Invalid promo code. Try WRITE10, WELCOME20, or SCHOLAR50.');
      return;
    }
    setAppliedCoupon(code);
  };

  const buildMethodSummary = (): string => {
    switch (method) {
      case 'CARD': {
        const digits = cardNumber.replace(/\D/g, '');
        const last4 = digits.slice(-4) || '4242';
        return `Card ending •••• ${last4} (${cardExpiry || '12/28'})`;
      }
      case 'UPI':
        return `UPI ID: ${upiId.trim() || 'student@okaxis'}`;
      case 'NET_BANKING':
        return bankName;
      case 'WALLET':
      default:
        return walletName;
    }
  };

  const submitCheckout = async (simulateOutcome: 'SUCCESS' | 'FAILED') => {
    setBusy(true);
    setError(null);

    try {
      const paymentDetails = buildMethodSummary();
      let updated: PaymentResponse;

      if (existingPayment && existingPayment.status === 'FAILED') {
        updated = await api.retryPayment(existingPayment.paymentId, {
          paymentMethod: method,
          paymentDetails,
          simulateOutcome,
        });
      } else if (
        existingPayment &&
        existingPayment.status === 'PENDING' &&
        (existingPayment.couponCode || '') === appliedCoupon
      ) {
        updated = await api.confirmPayment(existingPayment.paymentId, {
          paymentMethod: method,
          paymentDetails,
          simulateOutcome,
        });
      } else {
        const initiated = await api.initiatePayment({
          courseId,
          enrollmentId: existingPayment?.enrollmentId ?? enrollmentId,
          paymentMethod: method,
          couponCode: appliedCoupon || undefined,
          billingName: billingName.trim() || undefined,
          billingEmail: billingEmail.trim() || undefined,
        });

        updated = await api.confirmPayment(initiated.paymentId, {
          paymentMethod: method,
          paymentDetails,
          simulateOutcome,
        });
      }

      setResultPayment(updated);
      onPaymentUpdated?.(updated);

      if (updated.status === 'SUCCESS') {
        onPaymentSuccess?.(updated);
      } else if (updated.status === 'FAILED') {
        setError(updated.failureReason || 'Payment declined by gateway. You can retry cleanly.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to process checkout payment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={() => {
        if (!busy) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-[2rem] border border-violet-200 max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7C3AED] bg-violet-50 border border-violet-200 px-2.5 py-0.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> Secure WRITE SOMETHING Checkout
            </span>
            <h2 className="text-xl font-extrabold text-slate-950 mt-2 line-clamp-1">
              {resultPayment?.status === 'SUCCESS'
                ? 'Payment Verified & Course Unlocked'
                : courseTitle}
            </h2>
            {(courseCategory || courseLevel) && (
              <p className="text-xs text-slate-500 mt-0.5">
                {[courseCategory, courseLevel].filter(Boolean).join(' • ')}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Receipt State after SUCCESS */}
        {resultPayment?.status === 'SUCCESS' ? (
          <div className="space-y-5">
            <div className="rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-[#FAF8FF] border border-emerald-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Official Tuition Receipt
                    </p>
                    <p className="text-lg font-extrabold text-slate-950 font-mono">
                      {resultPayment.receiptNumber || resultPayment.transactionReference}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold text-slate-500 block">Amount Paid</span>
                  <span className="text-2xl font-extrabold text-slate-950">
                    ${Number(resultPayment.amount).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t border-emerald-200/70 pt-4">
                <div>
                  <span className="text-slate-400 block">Transaction Reference</span>
                  <span className="font-mono font-bold text-slate-800">
                    {resultPayment.transactionReference}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Payment Method</span>
                  <span className="font-bold text-slate-800">
                    {resultPayment.paymentMethod}
                    {resultPayment.paymentDetails ? ` · ${resultPayment.paymentDetails}` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Billed Student</span>
                  <span className="font-bold text-slate-800">
                    {resultPayment.billingName || resultPayment.studentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Enrollment Access</span>
                  <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                    {resultPayment.enrollmentStatus || 'ACTIVE'}
                  </span>
                </div>
              </div>

              {Number(resultPayment.discountAmount) > 0 && (
                <div className="rounded-xl bg-violet-50 border border-violet-200 px-3 py-2 text-xs text-[#6D28D9] font-semibold flex items-center justify-between">
                  <span>Promo Discount Applied ({resultPayment.couponCode})</span>
                  <span>-${Number(resultPayment.discountAmount).toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-slate-700 hover:text-[#7C3AED] text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/payments"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold"
                >
                  Payment History
                </Link>
                <Link
                  href={`/courses/${courseId}/learn`}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Learning Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Price & Promo Summary */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="md:col-span-3 rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Tag className="w-3.5 h-3.5 text-[#7C3AED]" />
                  <span>Promo / Scholarship Code</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter code (WRITE10, WELCOME20)"
                    className="flex-1 px-3 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900 uppercase font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#7C3AED] text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Apply
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(PROMO_CODES).map(([code, pct]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setCouponInput(code);
                        setAppliedCoupon(code);
                        setError(null);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                        appliedCoupon === code
                          ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                          : 'bg-white text-[#7C3AED] border-violet-200 hover:border-[#7C3AED]'
                      }`}
                    >
                      {code} ({pct}% OFF)
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 rounded-2xl bg-white border border-violet-200 p-4 space-y-2 flex flex-col justify-between">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Course Tuition</span>
                    <span className="font-semibold text-slate-900">
                      ${effectiveBasePrice.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount {appliedCoupon ? `(${appliedCoupon})` : ''}</span>
                    <span className="font-bold">-${discountAmount.toFixed(2)}</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                  <span className="text-xs font-bold text-slate-900">Total Due</span>
                  <span className="text-2xl font-extrabold text-[#7C3AED]">
                    ${finalAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-800">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { key: 'CARD', label: 'Card', icon: CreditCard },
                    { key: 'UPI', label: 'UPI', icon: Smartphone },
                    { key: 'NET_BANKING', label: 'Net Banking', icon: Building2 },
                    { key: 'WALLET', label: 'Wallet', icon: Wallet },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = method === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setMethod(item.key)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-violet-50 border-[#7C3AED] text-[#7C3AED] shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-violet-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Method Details */}
              <div className="rounded-2xl bg-slate-50/80 border border-slate-200 p-4 space-y-3">
                {method === 'CARD' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Expiry
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                )}

                {method === 'UPI' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      UPI Virtual Address
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="username@bank"
                      className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                    />
                  </div>
                )}

                {method === 'NET_BANKING' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Select Issuing Bank
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900 font-semibold"
                    >
                      <option value="HDFC Bank NetBanking">HDFC Bank NetBanking</option>
                      <option value="ICICI Bank Corporate/Retail">ICICI Bank Corporate/Retail</option>
                      <option value="State Bank of India">State Bank of India</option>
                      <option value="Axis Bank Internet Banking">Axis Bank Internet Banking</option>
                    </select>
                  </div>
                )}

                {method === 'WALLET' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Digital Wallet Provider
                    </label>
                    <select
                      value={walletName}
                      onChange={(e) => setWalletName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900 font-semibold"
                    >
                      <option value="WRITE SOMETHING Instant Wallet">WRITE SOMETHING Instant Wallet</option>
                      <option value="Paytm / PhonePe Wallet">Paytm / PhonePe Wallet</option>
                      <option value="Amazon Pay">Amazon Pay</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Billing Name
                    </label>
                    <input
                      type="text"
                      value={billingName}
                      onChange={(e) => setBillingName(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Receipt Email
                    </label>
                    <input
                      type="email"
                      value={billingEmail}
                      onChange={(e) => setBillingEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl glass-input bg-white text-slate-900"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={busy}
                onClick={() => submitCheckout('FAILED')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Simulate Declined Test</span>
              </button>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submitCheckout('SUCCESS')}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white text-xs font-bold shadow-md shadow-violet-600/20 cursor-pointer disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {busy
                      ? 'Processing Payment...'
                      : `Pay $${finalAmount.toFixed(2)} & Unlock`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
