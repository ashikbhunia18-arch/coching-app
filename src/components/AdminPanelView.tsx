import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import {
  adminDeleteUser,
  adminListAllExamResults,
  adminListAllUsers,
} from '../lib/firestoreService';
import { ADMIN_EMAIL, ExamResult, UserProfile } from '../types';

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const AdminPanelView: React.FC = () => {
  const [tab, setTab] = useState<'users' | 'exams'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingUid, setConfirmingUid] = useState<string | null>(null);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allUsers, allExams] = await Promise.all([
        adminListAllUsers(),
        adminListAllExamResults(),
      ]);
      setUsers(allUsers);
      setExams(allExams);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load admin records. Confirm you are signed in with the authorized admin account.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRemoveUser = async (user: UserProfile) => {
    if (user.email === ADMIN_EMAIL) return;
    setDeletingUid(user.uid);
    setError(null);
    setNotice(null);
    try {
      const { deletedHistory, deletedExams } = await adminDeleteUser(user.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      setExams((prev) => prev.filter((e) => e.userId !== user.uid));
      setConfirmingUid(null);
      setNotice(
        `Removed ${user.nickname || user.email} (${deletedHistory} history items & ${deletedExams} exam results cleared). To permanently block their Google account sign-in, delete or disable it in Firebase Console → Authentication → Users.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this user right now. Please try again.',
      );
    } finally {
      setDeletingUid(null);
    }
  };

  const avgScore =
    exams.length > 0
      ? Math.round(exams.reduce((sum, e) => sum + e.percentage, 0) / exams.length)
      : 0;

  const q = search.trim().toLowerCase();
  const filteredUsers = q
    ? users.filter(
        (u) =>
          u.nickname.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.schoolName.toLowerCase().includes(q) ||
          u.academicLevel.toLowerCase().includes(q),
      )
    : users;

  const filteredExams = q
    ? exams.filter(
        (e) =>
          e.userNickname.toLowerCase().includes(q) ||
          e.userEmail.toLowerCase().includes(q) ||
          e.subject.toLowerCase().includes(q) ||
          e.academicLevel.toLowerCase().includes(q),
      )
    : exams;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#1D4ED8]">Admin Access</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-sm text-slate-600">
            Directory of registered students and submitted exam scores.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Overview KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Registered Students</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {users.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Exams Submitted</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {exams.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Average Exam Score</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {avgScore}%
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto sm:min-w-[280px]">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer tabular-nums ${
              tab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Users ({filteredUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('exams')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer tabular-nums ${
              tab === 'exams' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Exam Results ({filteredExams.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="admin-search" className="sr-only">
            Filter records
          </label>
          <input
            id="admin-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, school..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
          />
        </div>
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mx-auto" />
          <p className="mt-3 text-sm text-slate-600">Loading admin records...</p>
        </div>
      )}

      {!loading && notice && (
        <div
          role="status"
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-2.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-red-200 rounded-2xl p-6 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Nickname</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Class / Stream</th>
                  <th className="py-3.5 px-4 text-right">Age</th>
                  <th className="py-3.5 px-4">School / Institute Name</th>
                  <th className="py-3.5 px-4">Login Time</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelfAdmin = u.email === ADMIN_EMAIL;
                    const isConfirming = confirmingUid === u.uid;
                    const isDeleting = deletingUid === u.uid;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-medium text-slate-900">{u.nickname}</td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono text-xs">{u.email}</td>
                        <td className="py-3.5 px-4 text-slate-800">
                          {u.academicLevel}
                          {u.stream && u.stream !== 'None' ? ` · ${u.stream}` : ''}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {u.age}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">{u.schoolName}</td>
                        <td className="py-3.5 px-4 text-slate-500 text-xs whitespace-nowrap tabular-nums">
                          {formatDateTime(u.loginTime)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {isSelfAdmin ? (
                            <span className="text-xs font-medium text-slate-400">Admin</span>
                          ) : isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmingUid(null)}
                                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleRemoveUser(u)}
                                className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-60"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>{isDeleting ? 'Removing...' : 'Confirm remove'}</span>
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmingUid(u.uid);
                                setNotice(null);
                              }}
                              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && tab === 'exams' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Level / Stream</th>
                  <th className="py-3.5 px-4 text-right">MCQ</th>
                  <th className="py-3.5 px-4 text-right">SAQ</th>
                  <th className="py-3.5 px-4 text-right">Total</th>
                  <th className="py-3.5 px-4 text-right">Percent</th>
                  <th className="py-3.5 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredExams.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No exam results found yet.
                    </td>
                  </tr>
                ) : (
                  filteredExams.map((exam) => (
                    <tr key={exam.id} className="hover:bg-slate-50/50">
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{exam.userNickname}</div>
                        <div className="text-xs font-mono text-slate-500">{exam.userEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{exam.subject}</td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {exam.academicLevel}
                        {exam.stream && exam.stream !== 'None' ? ` · ${exam.stream}` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {exam.mcqScore}/{exam.mcqTotal}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {exam.saqScore}/{exam.saqTotal * 2}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {exam.totalScore}/{exam.maxScore}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold ${
                          exam.percentage >= 60 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {exam.percentage}%
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateTime(exam.createdAtIso)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
