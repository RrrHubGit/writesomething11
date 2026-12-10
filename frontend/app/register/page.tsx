'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import { RegisterRequest, UserResponse, UserRole } from '@/types/user';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  ImagePlus,
  Loader2,
  Lock,
  Mail,
  Phone,
  School,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';

type PublicRole = Exclude<UserRole, 'ADMIN'>;

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const COUNTRY_CODE_OPTIONS = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+33', label: 'France (+33)' },
  { code: '+81', label: 'Japan (+81)' },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [role, setRole] = useState<PublicRole>('STUDENT');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student-specific fields
  const [school, setSchool] = useState('');
  const [className, setClassName] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [altPhoneCountryCode, setAltPhoneCountryCode] = useState('+91');
  const [alternatePhoneNumber, setAlternatePhoneNumber] = useState('');

  // Teacher-specific fields
  const [specialization, setSpecialization] = useState('');
  const [experience, setExperience] = useState('');

  // Optional profile photo (STUDENT & TEACHER only)
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<UserResponse | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const clearPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRoleChange = (newRole: PublicRole) => {
    setRole(newRole);
    setError(null);
    if (newRole === 'PROFESSIONAL') {
      clearPhoto();
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type.toLowerCase())) {
      setError('Profile photo must be a JPG, JPEG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setError('Profile photo must not exceed 5 MB.');
      return;
    }

    setError(null);
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedName.length > 100) {
      setError('Full name is required and cannot exceed 100 characters.');
      return;
    }

    if (!trimmedEmail || trimmedEmail.length > 150) {
      setError('Please enter a valid email address (max 150 characters).');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password confirmation.');
      return;
    }

    const payload: RegisterRequest = {
      fullName: trimmedName,
      email: trimmedEmail,
      password,
      role,
    };

    if (role === 'STUDENT') {
      if (!school.trim()) {
        setError('School name is required for student registration.');
        return;
      }
      if (!className.trim()) {
        setError('Class or grade is required for student registration.');
        return;
      }

      const formatPhoneField = (
        countryCode: string,
        rawDigits: string,
        label: string
      ): string | undefined => {
        const digits = rawDigits.replace(/\D/g, '');
        if (!digits) return undefined;
        const cc = countryCode.trim();
        if (!/^\+[1-9]\d{0,3}$/.test(cc)) {
          throw new Error(`${label} requires a valid country code (e.g. +91).`);
        }
        if (digits.length !== 10) {
          throw new Error(`${label} must be exactly 10 digits with country code.`);
        }
        return `${cc} ${digits}`;
      };

      try {
        const formattedPhone = formatPhoneField(phoneCountryCode, phoneNumber, 'Phone number');
        const formattedAltPhone = formatPhoneField(
          altPhoneCountryCode,
          alternatePhoneNumber,
          'Alternate phone number'
        );
        payload.school = school.trim();
        payload.className = className.trim();
        if (formattedPhone) payload.phoneNumber = formattedPhone;
        if (formattedAltPhone) payload.alternatePhoneNumber = formattedAltPhone;
      } catch (validationErr: unknown) {
        setError(
          validationErr instanceof Error
            ? validationErr.message
            : 'Please enter a valid 10-digit phone number with country code.'
        );
        return;
      }
    }

    if (role === 'TEACHER') {
      if (!specialization.trim()) {
        setError('Specialization is required for teacher registration.');
        return;
      }
      payload.specialization = specialization.trim();
      if (experience.trim() !== '') {
        const parsedExp = Number(experience);
        if (!Number.isInteger(parsedExp) || parsedExp < 0 || parsedExp > 80) {
          setError('Years of experience must be a whole number between 0 and 80.');
          return;
        }
        payload.experience = parsedExp;
      }
    }

    setLoading(true);
    try {
      const created = await register(
        payload,
        role === 'STUDENT' || role === 'TEACHER' ? photoFile : null
      );
      if (created.approvalStatus !== 'APPROVED') {
        setRegisteredUser(created);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Registration failed. Please check your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (registeredUser) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#FAF8FF] to-white">
        <div className="w-full max-w-lg rounded-[2rem] bg-white border border-violet-200 shadow-xl shadow-violet-950/10 p-8 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-violet-100 text-[#7C3AED] flex items-center justify-center mx-auto shadow-inner">
            <Clock className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Status: {registeredUser.approvalStatus}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
              Registration Submitted!
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Your <strong className="text-slate-900">{registeredUser.role}</strong> account has been
              registered. For platform security, an administrator must approve your account before you
              can sign in.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Full Name</span>
              <span className="font-bold text-slate-900">{registeredUser.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="font-bold text-slate-900">{registeredUser.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Role</span>
              <span className="font-bold text-[#7C3AED]">{registeredUser.role}</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/login?registered=pending"
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold text-xs shadow-md shadow-violet-600/25 transition-all"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center py-3 px-5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[88vh] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#FAF8FF] via-white to-white">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Editorial Info Panel */}
        <div className="lg:col-span-5 rounded-[2rem] bg-gradient-to-br from-[#5B21B6] via-[#7C3AED] to-[#8B5CF6] text-white p-8 sm:p-10 shadow-2xl shadow-violet-700/20 space-y-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="footer" theme="dark" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Join WRITE SOMETHING
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight leading-tight">
              Create Your Verified Learning Account
            </h1>
            <p className="text-xs sm:text-sm text-violet-100 leading-relaxed">
              Register as a Student, Teacher, or Contributor. All public accounts undergo quick
              administrator verification to protect classroom &amp; evaluation integrity.
            </p>
          </div>

          <div className="space-y-3 pt-2 text-xs text-violet-50">
            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-violet-200" />
                Students
              </div>
              <p className="text-violet-100/90 text-[11px] leading-relaxed">
                Practice motor-neuron handwriting, take timed exams, enroll in courses, and track progress.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <School className="w-4 h-4 text-violet-200" />
                Teachers &amp; Mentors
              </div>
              <p className="text-violet-100/90 text-[11px] leading-relaxed">
                Create handwriting exercises, review student scans with 0–100 feedback, and author blogs.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-violet-200" />
                Graduates &amp; Contributors
              </div>
              <p className="text-violet-100/90 text-[11px] leading-relaxed">
                Share educational blogs, practice clear writing poise, and explore modern tech literacy.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 text-[11px] text-violet-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Admin accounts are provisioned internally by an existing administrator.</span>
          </div>
        </div>

        {/* Right Registration Form Card */}
        <div className="lg:col-span-7 rounded-[2rem] bg-white border border-slate-200/90 shadow-xl shadow-violet-950/5 p-7 sm:p-9">
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-[#7C3AED] flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-950">Account Registration</h2>
                <p className="text-xs text-slate-500">Complete role details for approval</p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-violet-50 text-[#7C3AED] border border-violet-200">
              Role: {role}
            </span>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selector (Public Roles Only) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-2">
                Select Account Type
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'STUDENT' as PublicRole,
                    label: 'Student',
                    sub: 'Courses & Handwriting',
                    icon: BookOpen,
                  },
                  {
                    id: 'TEACHER' as PublicRole,
                    label: 'Teacher',
                    sub: 'Evaluation & Mentoring',
                    icon: School,
                  },
                  {
                    id: 'PROFESSIONAL' as PublicRole,
                    label: 'Professional',
                    sub: 'Upskilling & Blogs',
                    icon: Briefcase,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleRoleChange(item.id)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#7C3AED] bg-[#F8F6FF] ring-2 ring-violet-500/20 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-violet-200 hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl mb-2 flex items-center justify-center ${
                          active ? 'bg-[#7C3AED] text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="text-xs font-extrabold text-slate-900">{item.label}</div>
                      <div className="text-[10px] text-slate-500">{item.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Common Account Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.com"
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Student Role-Specific Fields */}
            {role === 'STUDENT' && (
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Student Academic Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      School / Institution <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={150}
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      placeholder="e.g. St. Xavier High School"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Class / Grade <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={className}
                      onChange={(e) => setClassName(e.target.value)}
                      placeholder="e.g. Grade 10 / B.A. Year 1"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900"
                    />
                  </div>
                  {[
                    {
                      key: 'phone',
                      label: 'Phone Number (Optional)',
                      countryCode: phoneCountryCode,
                      setCountryCode: setPhoneCountryCode,
                      digits: phoneNumber,
                      setDigits: setPhoneNumber,
                      placeholder: '10-digit mobile number',
                    },
                    {
                      key: 'altPhone',
                      label: 'Alternate Phone (Optional)',
                      countryCode: altPhoneCountryCode,
                      setCountryCode: setAltPhoneCountryCode,
                      digits: alternatePhoneNumber,
                      setDigits: setAlternatePhoneNumber,
                      placeholder: '10-digit guardian number',
                    },
                  ].map((field) => {
                    const isCustomCode = !COUNTRY_CODE_OPTIONS.some(
                      (opt) => opt.code === field.countryCode
                    );
                    const digitCount = field.digits.length;
                    return (
                      <div key={field.key} className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-slate-700">
                            {field.label}
                          </label>
                          <span
                            className={`text-[10px] font-bold ${
                              digitCount === 0
                                ? 'text-slate-400'
                                : digitCount === 10
                                ? 'text-emerald-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {digitCount === 0
                              ? 'Country code + 10 digits'
                              : digitCount === 10
                              ? `${field.countryCode} ${field.digits} (10/10 digits)`
                              : `${digitCount}/10 digits required`}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`${field.label} country code`}
                            value={isCustomCode ? 'OTHER' : field.countryCode}
                            onChange={(e) =>
                              field.setCountryCode(
                                e.target.value === 'OTHER' ? '+' : e.target.value
                              )
                            }
                            className="px-2.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-800 font-semibold shrink-0"
                          >
                            {COUNTRY_CODE_OPTIONS.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.label}
                              </option>
                            ))}
                            <option value="OTHER">Other (+)</option>
                          </select>

                          {isCustomCode && (
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={5}
                              value={field.countryCode}
                              onChange={(e) => {
                                const codeDigits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                field.setCountryCode(`+${codeDigits}`);
                              }}
                              placeholder="+Code"
                              aria-label={`${field.label} custom country code`}
                              className="w-20 px-2.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900 font-mono shrink-0"
                            />
                          )}

                          <div className="relative flex-1">
                            <Phone className="absolute left-3.5 top-3 h-3.5 w-3.5 text-slate-400" />
                            <input
                              type="tel"
                              inputMode="numeric"
                              maxLength={10}
                              value={field.digits}
                              onChange={(e) =>
                                field.setDigits(e.target.value.replace(/\D/g, '').slice(0, 10))
                              }
                              placeholder={field.placeholder}
                              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900 font-medium tracking-wide"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Teacher Role-Specific Fields */}
            {role === 'TEACHER' && (
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Educator Credentials
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Specialization <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={150}
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Calligraphy & Exam Strategy"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Experience in Years (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      placeholder="e.g. 5"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-slate-200 focus:border-[#7C3AED] focus:outline-none text-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Optional Profile Photo (Student & Teacher Only) */}
            {(role === 'STUDENT' || role === 'TEACHER') && (
              <div className="p-4 rounded-2xl border border-dashed border-violet-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {photoPreviewUrl ? (
                    <Image
                      src={photoPreviewUrl}
                      alt="Profile preview"
                      width={48}
                      height={48}
                      unoptimized
                      className="w-12 h-12 rounded-xl object-cover border border-violet-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-violet-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                      <ImagePlus className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Profile Photo (Optional)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {photoFile
                        ? `${photoFile.name} (${(photoFile.size / 1024).toFixed(0)} KB)`
                        : 'JPG, PNG, or WEBP up to 5 MB for admin verification'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                    id="register-photo-upload"
                  />
                  <label
                    htmlFor="register-photo-upload"
                    className="px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-[#7C3AED] text-xs font-bold text-slate-700 hover:text-[#7C3AED] cursor-pointer transition-colors"
                  >
                    {photoFile ? 'Change Photo' : 'Upload Photo'}
                  </label>
                  {photoFile && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      className="p-2 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      aria-label="Remove profile photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Passwords */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password (min 8 chars) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm transition-all shadow-lg shadow-violet-600/25 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting {role} Registration...</span>
                </>
              ) : (
                <>
                  <span>Submit {role} Registration</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
            Already registered and approved?{' '}
            <Link href="/login" className="font-bold text-[#7C3AED] hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
