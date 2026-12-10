'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ProtectedRoute from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  AccountApprovalStatus,
  AdminUserDetailResponse,
  UserRole,
} from '@/types/user';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  PlusCircle,
  Power,
  RefreshCw,
  School,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';

type StatusTab = 'ALL' | AccountApprovalStatus;
type RoleFilter = 'ALL' | UserRole;
type ConfirmActionType = 'DEACTIVATE' | 'ACTIVATE' | 'REMOVE';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserDetailResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusTab, setStatusTab] = useState<StatusTab>('ALL');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionUserId, setActionUserId] = useState<number | null>(null);

  // Lifecycle Confirmation Modal
  const [confirmTarget, setConfirmTarget] = useState<{
    action: ConfirmActionType;
    user: AdminUserDetailResponse;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Full User Dossier Modal
  const [selectedUser, setSelectedUser] = useState<AdminUserDetailResponse | null>(null);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);

  // Create Admin Modal
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const getErrorMessage = (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback;

  const fetchUsers = useCallback(
    async (role: RoleFilter, status: StatusTab) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getAllUserDetails(
          role === 'ALL' ? undefined : role,
          status === 'ALL' ? undefined : status
        );
        setUsers(data);
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load user directory.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await api.getAllUserDetails(
          roleFilter === 'ALL' ? undefined : roleFilter,
          statusTab === 'ALL' ? undefined : statusTab
        );
        if (!active) return;
        setUsers(data);
        setError(null);
      } catch (err: unknown) {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load user directory.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [roleFilter, statusTab]);

  useEffect(() => {
    return () => {
      if (selectedPhotoUrl) {
        URL.revokeObjectURL(selectedPhotoUrl);
      }
    };
  }, [selectedPhotoUrl]);

  const closeDossierModal = () => {
    if (selectedPhotoUrl) {
      URL.revokeObjectURL(selectedPhotoUrl);
    }
    setSelectedPhotoUrl(null);
    setSelectedUser(null);
  };

  const openUserDossier = async (user: AdminUserDetailResponse) => {
    if (selectedPhotoUrl) {
      URL.revokeObjectURL(selectedPhotoUrl);
    }
    setSelectedPhotoUrl(null);
    setSelectedUser(user);

    if (user.hasProfilePhoto) {
      setPhotoLoading(true);
      try {
        const url = await api.fetchPendingUserPhotoBlobUrl(user.id);
        setSelectedPhotoUrl(url);
      } catch {
        setSelectedPhotoUrl(null);
      } finally {
        setPhotoLoading(false);
      }
    }
  };

  const handleApprove = async (userId: number) => {
    setActionUserId(userId);
    setError(null);
    setFeedback(null);
    try {
      const res = await api.approvePendingUser(userId);
      setFeedback(res.message || 'Registration approved successfully.');
      await fetchUsers(roleFilter, statusTab);
      if (selectedUser && selectedUser.id === userId) {
        const updated = await api.getUserDetailById(userId);
        setSelectedUser(updated);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to approve registration.'));
    } finally {
      setActionUserId(null);
    }
  };

  const handleReject = async (userId: number) => {
    setActionUserId(userId);
    setError(null);
    setFeedback(null);
    try {
      const res = await api.rejectPendingUser(userId);
      setFeedback(res.message || 'Registration rejected successfully.');
      await fetchUsers(roleFilter, statusTab);
      if (selectedUser && selectedUser.id === userId) {
        const updated = await api.getUserDetailById(userId);
        setSelectedUser(updated);
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to reject registration.'));
    } finally {
      setActionUserId(null);
    }
  };

  const isSelfAccount = (target: AdminUserDetailResponse) =>
    Boolean(currentUser?.email && target.email.toLowerCase() === currentUser.email.toLowerCase());

  const executeConfirmAction = async () => {
    if (!confirmTarget) return;
    const { action, user: target } = confirmTarget;
    setConfirmBusy(true);
    setActionUserId(target.id);
    setError(null);
    setFeedback(null);

    try {
      if (action === 'DEACTIVATE') {
        const updated = await api.deactivateUser(target.id);
        setUsers((prev) => prev.map((item) => (item.id === target.id ? updated : item)));
        if (selectedUser && selectedUser.id === target.id) {
          setSelectedUser(updated);
        }
        setFeedback(
          `Deactivated ${updated.fullName} (${updated.email}). Active sessions have been invalidated.`
        );
      } else if (action === 'ACTIVATE') {
        const updated = await api.activateUser(target.id);
        setUsers((prev) => prev.map((item) => (item.id === target.id ? updated : item)));
        if (selectedUser && selectedUser.id === target.id) {
          setSelectedUser(updated);
        }
        setFeedback(`Reactivated ${updated.fullName} (${updated.email}).`);
      } else {
        const res = await api.removeUser(target.id);
        setUsers((prev) => prev.filter((item) => item.id !== target.id));
        if (selectedUser && selectedUser.id === target.id) {
          closeDossierModal();
        }
        setFeedback(res.message || `Permanently removed ${target.fullName} (${target.email}).`);
      }
      setConfirmTarget(null);
    } catch (err: unknown) {
      const fallback =
        action === 'DEACTIVATE'
          ? 'Failed to deactivate user.'
          : action === 'ACTIVATE'
          ? 'Failed to activate user.'
          : 'Failed to permanently remove user.';
      setError(getErrorMessage(err, fallback));
      setConfirmTarget(null);
    } finally {
      setConfirmBusy(false);
      setActionUserId(null);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (adminPassword.length < 8) {
      setError('Admin password must contain at least 8 characters.');
      return;
    }

    setCreatingAdmin(true);
    try {
      const created = await api.createAdminAccount({
        fullName: adminName.trim(),
        email: adminEmail.trim(),
        password: adminPassword,
      });
      setFeedback(`Admin account created for ${created.email}.`);
      setAdminModalOpen(false);
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      await fetchUsers(roleFilter, statusTab);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to create admin account.'));
    } finally {
      setCreatingAdmin(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(u.id).includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.school || '').toLowerCase().includes(q) ||
      (u.className || '').toLowerCase().includes(q) ||
      (u.phoneNumber || '').toLowerCase().includes(q) ||
      (u.specialization || '').toLowerCase().includes(q) ||
      u.enrollments.some((en) => en.courseTitle.toLowerCase().includes(q))
    );
  });

  const pendingCount = users.filter((u) => u.approvalStatus === 'PENDING').length;
  const studentCount = users.filter((u) => u.role === 'STUDENT').length;
  const teacherCount = users.filter((u) => u.role === 'TEACHER').length;
  const professionalCount = users.filter((u) => u.role === 'PROFESSIONAL').length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-slate-900 text-white border-slate-900';
      case 'TEACHER':
        return 'bg-violet-100 text-[#6D28D9] border-violet-200';
      case 'PROFESSIONAL':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'STUDENT':
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const getApprovalBadge = (status: AccountApprovalStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'PENDING':
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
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
              <ShieldCheck className="h-6 w-6 text-[#7C3AED]" />
              <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Complete User Directory &amp; Approvals
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-100 text-[#7C3AED] border border-violet-200">
                {users.length} Users
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Inspect every user&apos;s complete profile, school/specialization credentials, photo, and course enrollments in deterministic order
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/enrollments"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-violet-50 border border-violet-200 hover:border-[#7C3AED] text-[#7C3AED] text-xs font-bold transition-all"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Course Enrollments
            </Link>

            <button
              type="button"
              onClick={() => fetchUsers(roleFilter, statusTab)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-violet-300 text-slate-700 text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#7C3AED]' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold shadow-md shadow-violet-600/20 transition-all cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Create Admin
            </button>
          </div>
        </div>

        {/* Role & Status Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Listed Users', value: users.length, icon: Users },
            { label: 'Students', value: studentCount, icon: GraduationCap },
            { label: 'Teachers', value: teacherCount, icon: School },
            { label: 'Professionals', value: professionalCount, icon: Briefcase },
            { label: 'Admins', value: adminCount, icon: ShieldCheck },
            { label: 'Pending Review', value: pendingCount, icon: Clock },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="glass-card p-4 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-[11px] font-semibold">{stat.label}</span>
                  <Icon className="w-3.5 h-3.5 text-[#7C3AED]" />
                </div>
                <div className="text-xl font-extrabold text-slate-950">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { id: 'ALL', label: 'All Users' },
              { id: 'PENDING', label: 'Pending Approval' },
              { id: 'APPROVED', label: 'Approved' },
              { id: 'REJECTED', label: 'Rejected' },
            ] as { id: StatusTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLoading(true);
                setStatusTab(tab.id);
              }}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                statusTab === tab.id
                  ? 'bg-[#7C3AED] text-white shadow-md shadow-violet-600/20'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-[#7C3AED]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Role Filter */}
        <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ID, name, email, school, class, phone, specialization, or enrolled course..."
              className="w-full pl-10 pr-4 py-2 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setLoading(true);
              setRoleFilter(e.target.value as RoleFilter);
            }}
            className="px-3.5 py-2 text-xs rounded-xl glass-input text-slate-700 font-semibold focus:outline-none"
          >
            <option value="ALL">All Roles</option>
            <option value="STUDENT">Student</option>
            <option value="TEACHER">Teacher</option>
            <option value="PROFESSIONAL">Professional</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </div>

        {feedback && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Users Table */}
        <div className="glass-card rounded-3xl overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
              <span className="text-xs font-medium">Loading user directory...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-20 text-center text-slate-500 space-y-1">
              <Users className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-bold text-slate-800">No matching users found</p>
              <p className="text-xs">Try changing your status tab, role filter, or search query.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8FF] border-b border-violet-100 text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">ID</th>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role &amp; Status</th>
                    <th className="px-5 py-3.5">Profile Details</th>
                    <th className="px-5 py-3.5 text-center">Enrollments</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => openUserDossier(u)}
                      className="hover:bg-violet-50/40 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-4 font-mono text-slate-400">#{u.id}</td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900">{u.fullName}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-5 py-4 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getRoleBadge(
                              u.role
                            )}`}
                          >
                            {u.role}
                          </span>
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getApprovalBadge(
                              u.approvalStatus
                            )}`}
                          >
                            {u.approvalStatus}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {u.enabled ? 'Enabled' : 'Disabled'}
                          {u.hasProfilePhoto ? ' • Photo on file' : ''}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600 space-y-0.5 max-w-[260px]">
                        {u.role === 'STUDENT' && (
                          <>
                            <div className="truncate">
                              <strong>School:</strong> {u.school || '—'} ({u.className || '—'})
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              <strong>Phone:</strong> {u.phoneNumber || '—'}
                              {u.alternatePhoneNumber ? ` / ${u.alternatePhoneNumber}` : ''}
                            </div>
                          </>
                        )}
                        {u.role === 'TEACHER' && (
                          <>
                            <div className="truncate">
                              <strong>Spec:</strong> {u.specialization || '—'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              <strong>Exp:</strong>{' '}
                              {u.experience != null ? `${u.experience} yrs` : '—'}
                            </div>
                          </>
                        )}
                        {(u.role === 'PROFESSIONAL' || u.role === 'ADMIN') && (
                          <span className="text-slate-400">Standard {u.role.toLowerCase()} profile</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-violet-50 text-[#7C3AED] border border-violet-200">
                          {u.totalEnrollments} ({u.activeEnrollments} active)
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td
                        className="px-5 py-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openUserDossier(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-violet-100 text-slate-700 hover:text-[#7C3AED] font-bold text-[11px] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            Details
                          </button>

                          {u.approvalStatus === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApprove(u.id)}
                                disabled={actionUserId === u.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors disabled:opacity-60 cursor-pointer"
                              >
                                <UserCheck className="w-3 h-3" />
                                Approve
                              </button>

                              <button
                                type="button"
                                onClick={() => handleReject(u.id)}
                                disabled={actionUserId === u.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition-colors disabled:opacity-60 cursor-pointer"
                              >
                                <UserX className="w-3 h-3" />
                                Reject
                              </button>
                            </>
                          )}

                          {isSelfAccount(u) ? (
                            <span
                              title="You cannot deactivate or remove your currently signed-in admin account"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] font-bold text-[10px]"
                            >
                              You
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmTarget({
                                    action: u.enabled ? 'DEACTIVATE' : 'ACTIVATE',
                                    user: u,
                                  })
                                }
                                disabled={actionUserId === u.id}
                                className={
                                  u.enabled
                                    ? 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] transition-colors disabled:opacity-60 cursor-pointer'
                                    : 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] transition-colors disabled:opacity-60 cursor-pointer'
                                }
                              >
                                {u.enabled ? (
                                  <>
                                    <Ban className="w-3 h-3" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <Power className="w-3 h-3" />
                                    Activate
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmTarget({ action: 'REMOVE', user: u })}
                                disabled={actionUserId === u.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition-colors disabled:opacity-60 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Full User Dossier Modal */}
      {selectedUser && (
        <div
          onClick={closeDossierModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-[2rem] border border-violet-200 p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                {photoLoading ? (
                  <div className="w-16 h-16 rounded-2xl bg-violet-50 border border-violet-100 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                  </div>
                ) : selectedPhotoUrl ? (
                  <Image
                    src={selectedPhotoUrl}
                    alt={selectedUser.fullName}
                    width={64}
                    height={64}
                    unoptimized
                    className="w-16 h-16 rounded-2xl object-cover border border-violet-200"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center font-extrabold text-xl">
                    {selectedUser.fullName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-950">
                      {selectedUser.fullName}
                    </h2>
                    <span className="font-mono text-xs text-slate-400">#{selectedUser.id}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <Mail className="w-3.5 h-3.5 text-[#7C3AED]" />
                    <span>{selectedUser.email}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getRoleBadge(
                        selectedUser.role
                      )}`}
                    >
                      {selectedUser.role}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getApprovalBadge(
                        selectedUser.approvalStatus
                      )}`}
                    >
                      {selectedUser.approvalStatus}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      {selectedUser.enabled ? 'Account Enabled' : 'Account Disabled'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDossierModal}
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                aria-label="Close user details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Account & Role Profile Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                  Account Metadata
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Registered At</span>
                  <span className="font-semibold text-slate-900">
                    {selectedUser.createdAt
                      ? new Date(selectedUser.createdAt).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Profile Photo</span>
                  <span className="font-semibold text-slate-900">
                    {selectedUser.hasProfilePhoto ? 'Uploaded' : 'Not provided'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Enrollments</span>
                  <span className="font-bold text-[#7C3AED]">
                    {selectedUser.totalEnrollments} ({selectedUser.activeEnrollments} active,{' '}
                    {selectedUser.completedEnrollments} completed)
                  </span>
                </div>
              </div>

              {selectedUser.role === 'STUDENT' && (
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                    Student Profile
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">School</span>
                    <span className="font-semibold text-slate-900 text-right">
                      {selectedUser.school || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Class / Grade</span>
                    <span className="font-semibold text-slate-900 text-right">
                      {selectedUser.className || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Phone
                    </span>
                    <span className="font-semibold text-slate-900">
                      {selectedUser.phoneNumber || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Alternate Phone</span>
                    <span className="font-semibold text-slate-900">
                      {selectedUser.alternatePhoneNumber || '—'}
                    </span>
                  </div>
                </div>
              )}

              {selectedUser.role === 'TEACHER' && (
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                    Teacher Profile
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Specialization</span>
                    <span className="font-semibold text-slate-900 text-right">
                      {selectedUser.specialization || '—'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Experience</span>
                    <span className="font-semibold text-slate-900">
                      {selectedUser.experience != null
                        ? `${selectedUser.experience} years`
                        : '—'}
                    </span>
                  </div>
                </div>
              )}

              {(selectedUser.role === 'PROFESSIONAL' || selectedUser.role === 'ADMIN') && (
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-violet-100 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C3AED]">
                    Role Details
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    {selectedUser.role === 'ADMIN'
                      ? 'Administrator governance account with full platform oversight.'
                      : 'Working professional learner and community contributor account.'}
                  </p>
                </div>
              )}
            </div>

            {/* User Course Enrollments List */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Course Enrollments ({selectedUser.enrollments.length})
              </h3>
              {selectedUser.enrollments.length === 0 ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
                  This user has not enrolled in any courses yet.
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500 font-bold">
                      <tr>
                        <th className="px-4 py-2.5">Course</th>
                        <th className="px-4 py-2.5">Category / Level</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Enrolled</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedUser.enrollments.map((en) => (
                        <tr key={en.enrollmentId}>
                          <td className="px-4 py-3 font-bold text-slate-900">{en.courseTitle}</td>
                          <td className="px-4 py-3 text-slate-600">
                            {en.category} • {en.level}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#7C3AED]">{en.status}</td>
                          <td className="px-4 py-3 text-slate-500">
                            {en.enrolledAt ? new Date(en.enrolledAt).toLocaleDateString() : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {selectedUser.approvalStatus === 'PENDING' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedUser.id)}
                      disabled={actionUserId === selectedUser.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Approve Account
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(selectedUser.id)}
                      disabled={actionUserId === selectedUser.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      Reject Account
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 mr-2">
                    Status: <strong>{selectedUser.approvalStatus}</strong> · Account:{' '}
                    <strong className={selectedUser.enabled ? 'text-emerald-700' : 'text-amber-700'}>
                      {selectedUser.enabled ? 'ACTIVE' : 'DEACTIVATED'}
                    </strong>
                  </span>
                )}

                {isSelfAccount(selectedUser) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-[#7C3AED] text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Current Admin Session
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTarget({
                          action: selectedUser.enabled ? 'DEACTIVATE' : 'ACTIVATE',
                          user: selectedUser,
                        })
                      }
                      disabled={actionUserId === selectedUser.id}
                      className={
                        selectedUser.enabled
                          ? 'inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer disabled:opacity-60'
                          : 'inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer disabled:opacity-60'
                      }
                    >
                      {selectedUser.enabled ? (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <Power className="w-3.5 h-3.5" />
                          Activate
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmTarget({ action: 'REMOVE', user: selectedUser })}
                      disabled={actionUserId === selectedUser.id}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove User
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={closeDossierModal}
                className="px-5 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Admin Modal */}
      {adminModalOpen && (
        <div
          onClick={() => setAdminModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-violet-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-950">Create Administrator</h3>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  maxLength={150}
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl glass-input focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {creatingAdmin ? 'Creating...' : 'Provision Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Deactivate / Activate / Remove Confirmation Modal */}
      {confirmTarget && (
        <div
          onClick={() => {
            if (!confirmBusy) setConfirmTarget(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 p-7 max-w-md w-full space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={
                    confirmTarget.action === 'REMOVE'
                      ? 'w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0'
                      : confirmTarget.action === 'DEACTIVATE'
                      ? 'w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0'
                      : 'w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0'
                  }
                >
                  {confirmTarget.action === 'REMOVE' ? (
                    <Trash2 className="w-5 h-5" />
                  ) : confirmTarget.action === 'DEACTIVATE' ? (
                    <Ban className="w-5 h-5" />
                  ) : (
                    <Power className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-950">
                    {confirmTarget.action === 'REMOVE'
                      ? 'Permanently Remove User'
                      : confirmTarget.action === 'DEACTIVATE'
                      ? 'Deactivate User Account'
                      : 'Reactivate User Account'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {confirmTarget.user.fullName} ({confirmTarget.user.email})
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmTarget(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={
                confirmTarget.action === 'REMOVE'
                  ? 'rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 leading-relaxed'
                  : confirmTarget.action === 'DEACTIVATE'
                  ? 'rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed'
                  : 'rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 leading-relaxed'
              }
            >
              {confirmTarget.action === 'REMOVE' ? (
                <p>
                  This permanently deletes the account along with profile details, course enrollments,
                  lesson progress, quiz history, and uploaded files. This action cannot be undone.
                </p>
              ) : confirmTarget.action === 'DEACTIVATE' ? (
                <p>
                  Deactivating immediately invalidates active sessions and blocks sign-in while keeping
                  enrollments and historical data intact. You can reactivate this account later.
                </p>
              ) : (
                <p>
                  Reactivating restores account access so the user can sign in again with their existing
                  credentials.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={executeConfirmAction}
                className={
                  confirmTarget.action === 'REMOVE'
                    ? 'inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-60 cursor-pointer'
                    : confirmTarget.action === 'DEACTIVATE'
                    ? 'inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold disabled:opacity-60 cursor-pointer'
                    : 'inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-60 cursor-pointer'
                }
              >
                {confirmBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {confirmTarget.action === 'REMOVE'
                  ? confirmBusy
                    ? 'Removing...'
                    : 'Yes, Remove Permanently'
                  : confirmTarget.action === 'DEACTIVATE'
                  ? confirmBusy
                    ? 'Deactivating...'
                    : 'Yes, Deactivate Account'
                  : confirmBusy
                  ? 'Activating...'
                  : 'Yes, Activate Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}
