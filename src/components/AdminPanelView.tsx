import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  FileCheck2,
  Globe,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Monitor,
  PlayCircle,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  UserCog,
  Volume2,
  X,
} from 'lucide-react';
import {
  adminDeleteUser,
  adminListAllExamResults,
  adminListAllStudyHistory,
  adminListAllUserAvatars,
  adminListAllUsers,
  adminListRecentActivityLogs,
  adminListUserStudyHistory,
  adminSubscribeActivityLogs,
} from '../lib/firestoreService';
import {
  ActivityAction,
  ActivityLog,
  ADMIN_EMAIL,
  ExamResult,
  StudyHistoryEntry,
  UserProfile,
} from '../types';
import { UserAvatar } from './UserAvatar';

type ActivityFilterGroup =
  | 'all'
  | 'sessions'
  | 'screens'
  | 'questions'
  | 'media'
  | 'maps'
  | 'exams'
  | 'profile';

type DateFilterPreset = 'all' | 'today' | 'yesterday' | '7d' | '30d' | 'custom';

interface TimelineItem extends ActivityLog {
  source: 'live' | 'signup' | 'login' | 'history' | 'exam';
}

function formatFullDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatDateTimeShort(iso?: string): string {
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

function formatDayKey(iso?: string): string {
  if (!iso) return 'unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayHeader(dayKey: string): string {
  if (dayKey === 'unknown') return 'Earlier Records';
  const [y, m, day] = dayKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, day || 1);
  if (Number.isNaN(d.getTime())) return dayKey;
  const now = new Date();
  const todayKey = formatDayKey(now.toISOString());
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yestKey = formatDayKey(yest.toISOString());
  const dateLabel = d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  if (dayKey === todayKey) return `Today — ${dateLabel}`;
  if (dayKey === yestKey) return `Yesterday — ${dateLabel}`;
  return dateLabel;
}

function formatRelative(iso?: string): string {
  if (!iso) return 'Never';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDateTimeShort(iso);
}

function isRecentlyOnline(iso?: string): boolean {
  if (!iso) return false;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts <= 5 * 60 * 1000;
}

function isToday(iso?: string): boolean {
  if (!iso) return false;
  return formatDayKey(iso) === formatDayKey(new Date().toISOString());
}

function toTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function getScreenDisplayName(screen: string): string {
  switch (screen) {
    case 'home':
      return 'Home';
    case 'stream_select':
      return 'Stream Select';
    case 'subject_combo':
      return 'Subject Combination';
    case 'subjects':
      return 'Subject List';
    case 'chat':
      return 'Subject Doubt Chat';
    case 'solution':
      return 'Solution View';
    case 'exam':
      return 'Exam View';
    case 'map_pointing':
      return 'Map Pointing';
    case 'history':
      return 'Study History';
    case 'profile':
      return 'Profile';
    case 'admin':
      return 'Admin Panel';
    default:
      return screen || 'App';
  }
}

function getActionMeta(action: ActivityAction): {
  label: string;
  badgeClass: string;
  icon: React.FC<{ className?: string }>;
  group: Exclude<ActivityFilterGroup, 'all'>;
} {
  switch (action) {
    case 'app_open':
      return {
        label: 'Opened App',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: LogIn,
        group: 'sessions',
      };
    case 'login':
      return {
        label: 'Login / Joined',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: LogIn,
        group: 'sessions',
      };
    case 'logout':
      return {
        label: 'Logged Out',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: LogOut,
        group: 'sessions',
      };
    case 'view_screen':
      return {
        label: 'Viewed Screen',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        icon: Eye,
        group: 'screens',
      };
    case 'select_subject':
      return {
        label: 'Opened Subject',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        icon: BookOpen,
        group: 'screens',
      };
    case 'ask_question':
      return {
        label: 'Asked Question',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: MessageSquare,
        group: 'questions',
      };
    case 'view_solution':
      return {
        label: 'Viewed Solution',
        badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
        icon: ClipboardList,
        group: 'questions',
      };
    case 'play_video':
      return {
        label: 'Played Video',
        badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
        icon: PlayCircle,
        group: 'media',
      };
    case 'play_voice':
      return {
        label: 'Played Voice',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
        icon: Volume2,
        group: 'media',
      };
    case 'open_map':
      return {
        label: 'Opened Map',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: MapPin,
        group: 'maps',
      };
    case 'take_exam':
      return {
        label: 'Started Exam',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
        icon: FileCheck2,
        group: 'exams',
      };
    case 'submit_exam':
      return {
        label: 'Submitted Exam',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        icon: CheckCircle2,
        group: 'exams',
      };
    case 'update_profile':
      return {
        label: 'Updated Profile',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: UserCog,
        group: 'profile',
      };
    case 'change_language':
      return {
        label: 'Changed Language',
        badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
        icon: Globe,
        group: 'profile',
      };
    case 'delete_history':
      return {
        label: 'Deleted History',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        icon: Trash2,
        group: 'questions',
      };
    default:
      return {
        label: String(action),
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: Activity,
        group: 'screens',
      };
  }
}

export const AdminPanelView: React.FC = () => {
  const [tab, setTab] = useState<'activity' | 'users' | 'exams'>('activity');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [allStudyHistory, setAllStudyHistory] = useState<StudyHistoryEntry[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [actionGroup, setActionGroup] = useState<ActivityFilterGroup>('all');
  const [selectedUserFilter, setSelectedUserFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customDate, setCustomDate] = useState<string>('');
  const [hideAdminLogs, setHideAdminLogs] = useState(false);

  const [loading, setLoading] = useState(true);
  const [streamLive, setStreamLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logWarning, setLogWarning] = useState<string | null>(null);
  const [confirmingUid, setConfirmingUid] = useState<string | null>(null);
  const [deletingUid, setDeletingUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Per-student inspector drawer state
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);
  const [drawerTab, setDrawerTab] = useState<'activity' | 'questions' | 'exams'>('activity');
  const [inspectHistory, setInspectHistory] = useState<StudyHistoryEntry[]>([]);
  const [inspectHistoryLoading, setInspectHistoryLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setLogWarning(null);
    const warnings: string[] = [];
    try {
      const [allUsers, allExams, allAvatars] = await Promise.all([
        adminListAllUsers(),
        adminListAllExamResults(500),
        adminListAllUserAvatars(300).catch(() => ({} as Record<string, string>)),
      ]);
      setUsers(allUsers);
      setExams(allExams);
      setAvatars(allAvatars);

      try {
        const allHistory = await adminListAllStudyHistory(500);
        setAllStudyHistory(allHistory);
      } catch (histErr) {
        setAllStudyHistory([]);
        warnings.push(
          histErr instanceof Error
            ? `Saved questions could not load: ${histErr.message}`
            : 'Saved questions could not load.',
        );
      }

      try {
        const recentLogs = await adminListRecentActivityLogs(500);
        setLogs(recentLogs);
      } catch (logErr) {
        warnings.push(
          logErr instanceof Error
            ? `Live activity stream unavailable: ${logErr.message}`
            : 'Live activity stream unavailable.',
        );
      }

      if (warnings.length > 0) {
        setLogWarning(warnings.join(' · '));
      }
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

  // Live real-time stream of user activity while Admin Panel is open
  useEffect(() => {
    const unsubscribe = adminSubscribeActivityLogs(
      (liveLogs) => {
        setLogs(liveLogs);
        setStreamLive(true);
        setLogWarning((prev) =>
          prev && prev.includes('Live activity stream') ? null : prev,
        );
      },
      (err) => {
        setStreamLive(false);
        setLogWarning(
          err instanceof Error
            ? `Live activity stream unavailable: ${err.message}`
            : 'Live activity stream unavailable.',
        );
      },
      500,
    );
    return () => unsubscribe();
  }, []);

  const userMap = useMemo(() => {
    const m = new Map<string, UserProfile>();
    for (const u of users) m.set(u.uid, u);
    return m;
  }, [users]);

  /**
   * Complete unified Day-1 -> Now timeline combining:
   * 1) Real-time activityLogs (screens, opens, video/voice, maps, profile, logout)
   * 2) Every user's First Joined / First Login date & time (users.createdAt)
   * 3) Every user's Latest Login date & time (users.loginTime)
   * 4) Every historical studyHistory question asked from Day 1 (createdAt)
   * 5) Every historical examResults submission from Day 1 (createdAt)
   */
  const unifiedTimeline = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = [];

    // 1. Live activity logs
    for (const log of logs) {
      items.push({ ...log, source: 'live' });
    }

    // Helper to avoid duplicating events that already exist in activityLogs within ±2 minutes
    const hasNearbyLiveEvent = (uid: string, action: ActivityAction, iso: string, detailHint?: string) => {
      const targetMs = toTimestampMs(iso);
      if (!targetMs) return false;
      return logs.some((l) => {
        if (l.userId !== uid) return false;
        if (l.action !== action) return false;
        const diff = Math.abs(toTimestampMs(l.createdAtIso) - targetMs);
        if (diff > 2 * 60 * 1000) return false;
        if (detailHint && l.details && !l.details.toLowerCase().includes(detailHint.toLowerCase())) {
          return false;
        }
        return true;
      });
    };

    // 2. User First Signup & Latest Login records from Day 1
    for (const u of users) {
      if (u.createdAtIso) {
        items.push({
          id: `signup_${u.uid}`,
          userId: u.uid,
          userEmail: u.email,
          userNickname: u.nickname,
          action: 'login',
          screen: 'home',
          subject: '',
          academicLevel: u.academicLevel,
          details: `First Joined / Account Created · ${u.academicLevel}${u.stream && u.stream !== 'None' ? ` (${u.stream})` : ''} · ${u.schoolName}`,
          device: 'Registered',
          createdAtIso: u.createdAtIso,
          source: 'signup',
        });
      }

      if (u.loginTime) {
        const sameAsSignup =
          u.createdAtIso && Math.abs(toTimestampMs(u.loginTime) - toTimestampMs(u.createdAtIso)) < 2 * 60 * 1000;
        if (!sameAsSignup && !hasNearbyLiveEvent(u.uid, 'app_open', u.loginTime)) {
          items.push({
            id: `login_${u.uid}_${u.loginTime}`,
            userId: u.uid,
            userEmail: u.email,
            userNickname: u.nickname,
            action: 'app_open',
            screen: 'home',
            subject: '',
            academicLevel: u.academicLevel,
            details: `Logged into VidyaPath · ${u.academicLevel}${u.stream && u.stream !== 'None' ? ` (${u.stream})` : ''}`,
            device: 'Saved Login',
            createdAtIso: u.loginTime,
            source: 'login',
          });
        }
      }
    }

    // 3. Every historical studyHistory question since Day 1
    for (const h of allStudyHistory) {
      const u = userMap.get(h.userId);
      const qPreview = (h.question || '').slice(0, 32);
      if (hasNearbyLiveEvent(h.userId, 'ask_question', h.createdAtIso || '', qPreview)) continue;
      items.push({
        id: `hist_${h.id}`,
        userId: h.userId,
        userEmail: u?.email || h.userId,
        userNickname: u?.nickname || 'Student',
        action: 'ask_question',
        screen: 'solution',
        subject: h.subject,
        academicLevel: h.academicLevel,
        details: h.question,
        device: 'Saved History',
        createdAtIso: h.createdAtIso || '',
        source: 'history',
      });
    }

    // 4. Every historical exam submission since Day 1
    for (const ex of exams) {
      if (hasNearbyLiveEvent(ex.userId, 'submit_exam', ex.createdAtIso || '')) continue;
      items.push({
        id: `exam_${ex.id}`,
        userId: ex.userId,
        userEmail: ex.userEmail,
        userNickname: ex.userNickname,
        action: 'submit_exam',
        screen: 'exam',
        subject: ex.subject,
        academicLevel: ex.academicLevel,
        details: `Exam Score: ${ex.totalScore}/${ex.maxScore} (${ex.percentage}%) · MCQ ${ex.mcqScore}/${ex.mcqTotal}, SAQ ${ex.saqScore}/${ex.saqTotal * 2}`,
        device: 'Saved Exam',
        createdAtIso: ex.createdAtIso || '',
        source: 'exam',
      });
    }

    return items.sort((a, b) => toTimestampMs(b.createdAtIso) - toTimestampMs(a.createdAtIso));
  }, [logs, users, allStudyHistory, exams, userMap]);

  const openStudentInspector = useCallback(
    async (user: UserProfile) => {
      setInspectUser(user);
      setDrawerTab('activity');
      setInspectHistory(allStudyHistory.filter((h) => h.userId === user.uid));
      setInspectHistoryLoading(true);
      try {
        const entries = await adminListUserStudyHistory(user.uid);
        setInspectHistory(entries);
      } catch {
        // Keep already-loaded subset from allStudyHistory
      } finally {
        setInspectHistoryLoading(false);
      }
    },
    [allStudyHistory],
  );

  const handleRemoveUser = async (user: UserProfile) => {
    if (user.email === ADMIN_EMAIL) return;
    setDeletingUid(user.uid);
    setError(null);
    setNotice(null);
    try {
      const { deletedHistory, deletedExams } = await adminDeleteUser(user.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== user.uid));
      setExams((prev) => prev.filter((e) => e.userId !== user.uid));
      setAllStudyHistory((prev) => prev.filter((h) => h.userId !== user.uid));
      setLogs((prev) => prev.filter((l) => l.userId !== user.uid));
      if (inspectUser?.uid === user.uid) setInspectUser(null);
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

  // Latest event per userId from unified timeline
  const latestItemByUser = useMemo(() => {
    const map = new Map<string, TimelineItem>();
    for (const item of unifiedTimeline) {
      if (!map.has(item.userId)) {
        map.set(item.userId, item);
      }
    }
    return map;
  }, [unifiedTimeline]);

  const activeTodayCount = useMemo(() => {
    const set = new Set<string>();
    for (const item of unifiedTimeline) {
      if (isToday(item.createdAtIso)) set.add(item.userId);
    }
    return set.size;
  }, [unifiedTimeline]);

  const avgScore =
    exams.length > 0
      ? Math.round(exams.reduce((sum, e) => sum + e.percentage, 0) / exams.length)
      : 0;

  const q = search.trim().toLowerCase();

  const matchesDateFilter = useCallback(
    (iso?: string) => {
      if (datePreset === 'all') return true;
      const ms = toTimestampMs(iso);
      if (!ms) return false;
      const now = new Date();
      const todayKey = formatDayKey(now.toISOString());
      const itemKey = formatDayKey(iso);
      if (datePreset === 'today') return itemKey === todayKey;
      if (datePreset === 'yesterday') {
        const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
        return itemKey === formatDayKey(yest.toISOString());
      }
      if (datePreset === '7d') return Date.now() - ms <= 7 * 24 * 60 * 60 * 1000;
      if (datePreset === '30d') return Date.now() - ms <= 30 * 24 * 60 * 60 * 1000;
      if (datePreset === 'custom') {
        if (!customDate) return true;
        return itemKey === customDate;
      }
      return true;
    },
    [datePreset, customDate],
  );

  const filteredTimeline = useMemo(() => {
    return unifiedTimeline.filter((item) => {
      if (hideAdminLogs && item.userEmail === ADMIN_EMAIL) return false;
      if (selectedUserFilter !== 'all' && item.userId !== selectedUserFilter) return false;
      if (actionGroup !== 'all' && getActionMeta(item.action).group !== actionGroup) return false;
      if (!matchesDateFilter(item.createdAtIso)) return false;
      if (!q) return true;
      return (
        item.userNickname.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q) ||
        item.screen.toLowerCase().includes(q) ||
        item.device.toLowerCase().includes(q) ||
        getActionMeta(item.action).label.toLowerCase().includes(q)
      );
    });
  }, [unifiedTimeline, hideAdminLogs, selectedUserFilter, actionGroup, matchesDateFilter, q]);

  const groupedTimeline = useMemo(() => {
    const groups: Array<{ dayKey: string; header: string; items: TimelineItem[] }> = [];
    const byDay = new Map<string, TimelineItem[]>();
    for (const item of filteredTimeline) {
      const key = formatDayKey(item.createdAtIso);
      const bucket = byDay.get(key);
      if (bucket) bucket.push(item);
      else byDay.set(key, [item]);
    }
    for (const [dayKey, items] of byDay.entries()) {
      groups.push({ dayKey, header: formatDayHeader(dayKey), items });
    }
    return groups;
  }, [filteredTimeline]);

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

  const inspectTimeline = useMemo(
    () => (inspectUser ? unifiedTimeline.filter((item) => item.userId === inspectUser.uid) : []),
    [inspectUser, unifiedTimeline],
  );
  const inspectGroupedTimeline = useMemo(() => {
    const byDay = new Map<string, TimelineItem[]>();
    for (const item of inspectTimeline) {
      const key = formatDayKey(item.createdAtIso);
      const list = byDay.get(key);
      if (list) list.push(item);
      else byDay.set(key, [item]);
    }
    return Array.from(byDay.entries()).map(([dayKey, items]) => ({
      dayKey,
      header: formatDayHeader(dayKey),
      items,
    }));
  }, [inspectTimeline]);

  const inspectExams = useMemo(
    () => (inspectUser ? exams.filter((e) => e.userId === inspectUser.uid) : []),
    [inspectUser, exams],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-[#1D4ED8]">Admin Access</p>
            {streamLive && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Admin Panel</h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete history from each student&apos;s first login day with exact date &amp; time — logins, screens, questions asked, videos watched, maps, and exam scores.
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Registered Students</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {users.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Active Today</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
            {activeTodayCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Records (Day 1 → Now)</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1D4ED8] tabular-nums">
            {unifiedTimeline.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Average Exam Score</p>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {avgScore}%
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl w-full lg:w-auto lg:min-w-[420px]">
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums whitespace-nowrap ${
              tab === 'activity' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Timeline ({filteredTimeline.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums whitespace-nowrap ${
              tab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Users ({filteredUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('exams')}
            className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums whitespace-nowrap ${
              tab === 'exams' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Exams ({filteredExams.length})
          </button>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="admin-search" className="sr-only">
            Filter records
          </label>
          <input
            id="admin-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, email, question, subject..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Filters for Timeline tab */}
      {tab === 'activity' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by student"
            value={selectedUserFilter}
            onChange={(e) => setSelectedUserFilter(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
          >
            <option value="all">All Students</option>
            {users.map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.nickname} ({u.academicLevel})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by action type"
            value={actionGroup}
            onChange={(e) => setActionGroup(e.target.value as ActivityFilterGroup)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
          >
            <option value="all">All Activities</option>
            <option value="sessions">Joined / Login / App Open / Logout</option>
            <option value="screens">Screens & Subjects Viewed</option>
            <option value="questions">Questions & Solutions</option>
            <option value="media">Video & Voice Played</option>
            <option value="maps">Map Pointing</option>
            <option value="exams">Exams</option>
            <option value="profile">Profile & Language</option>
          </select>

          <select
            aria-label="Filter by date range"
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DateFilterPreset)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
          >
            <option value="all">All Time (From Day 1)</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="custom">Specific Date</option>
          </select>

          {datePreset === 'custom' && (
            <input
              type="date"
              aria-label="Pick specific date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            />
          )}

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hideAdminLogs}
              onChange={(e) => setHideAdminLogs(e.target.checked)}
              className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Hide admin</span>
          </label>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mx-auto" />
          <p className="mt-3 text-sm text-slate-600">Loading complete history from day 1...</p>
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

      {!loading && logWarning && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
          {logWarning}
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-red-200 rounded-2xl p-6 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* TAB 1: FULL DAY-1 -> NOW GROUPED TIMELINE */}
      {!loading && !error && tab === 'activity' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              <span>
                Users: <strong className="text-slate-900">{users.length}</strong>
              </span>
              <span>
                Live events: <strong className="text-slate-900">{logs.length}</strong>
              </span>
              <span>
                Saved questions: <strong className="text-slate-900">{allStudyHistory.length}</strong>
              </span>
              <span>
                Exams: <strong className="text-slate-900">{exams.length}</strong>
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              Admin: {ADMIN_EMAIL}
            </span>
          </div>

          {logs.length === 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-xs text-blue-900">
              No live activity events saved yet. Students&apos; first login, questions, and exams from earlier days are shown below — and live tracking (app open, screens, video/voice, maps, resume, logout) starts appearing as soon as users open the updated app.
            </div>
          )}

          {groupedTimeline.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl py-12 px-6 text-center">
              <Activity className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="mt-3 text-sm font-medium text-slate-700">No matching activity found.</p>
              <p className="mt-1 text-xs text-slate-500">
                Try switching Date Range to &ldquo;All Time (From Day 1)&rdquo; or clearing your filters.
              </p>
            </div>
          ) : (
            groupedTimeline.map((group) => (
              <div
                key={group.dayKey}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>{group.header}</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    {group.items.length} event{group.items.length === 1 ? '' : 's'}
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const meta = getActionMeta(item.action);
                    const Icon = meta.icon;
                    const isMobile = /android|ios|mobile/i.test(item.device);
                    const matchedUser = userMap.get(item.userId);
                    return (
                      <li key={item.id} className="p-4 hover:bg-slate-50/70 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <span
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${meta.badgeClass}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (matchedUser) openStudentInspector(matchedUser);
                                  }}
                                  className="text-sm font-semibold text-slate-900 hover:text-[#1D4ED8] cursor-pointer text-left"
                                >
                                  {item.userNickname}
                                </button>
                                <span className="text-xs font-mono text-slate-500 truncate">
                                  {item.userEmail}
                                </span>
                                <span
                                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                                >
                                  {item.source === 'signup' ? 'First Joined (Day 1)' : meta.label}
                                </span>
                              </div>

                              <p className="mt-1 text-sm text-slate-800 break-words">
                                {item.details || getScreenDisplayName(item.screen)}
                              </p>

                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                <span>Screen: {getScreenDisplayName(item.screen)}</span>
                                {item.subject && <span>Subject: {item.subject}</span>}
                                {item.academicLevel && <span>{item.academicLevel}</span>}
                                <span className="inline-flex items-center gap-1">
                                  {isMobile ? (
                                    <Smartphone className="w-3 h-3" />
                                  ) : (
                                    <Monitor className="w-3 h-3" />
                                  )}
                                  {item.device}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="pl-12 sm:pl-0 sm:text-right shrink-0">
                            <p className="text-xs font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                              {formatFullDateTime(item.createdAtIso)}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                              {formatRelative(item.createdAtIso)}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: USERS DIRECTORY WITH FIRST JOINED, LAST ACTIVE & VIEW LOG */}
      {!loading && !error && tab === 'users' && (
        <>
          {/* Mobile card layout so timestamps & last activity are readable without horizontal scroll */}
          <div className="md:hidden space-y-3">
            {filteredUsers.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl py-10 px-4 text-center text-sm text-slate-500">
                No matching users found.
              </div>
            ) : (
              filteredUsers.map((u) => {
                const isSelfAdmin = u.email === ADMIN_EMAIL;
                const isConfirming = confirmingUid === u.uid;
                const isDeleting = deletingUid === u.uid;
                const latest = latestItemByUser.get(u.uid);
                const lastActiveIso = latest?.createdAtIso || u.loginTime;
                const online = isRecentlyOnline(lastActiveIso);

                return (
                  <div
                    key={`m_${u.uid}`}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="relative shrink-0">
                          <UserAvatar
                            src={avatars[u.uid]}
                            name={u.nickname}
                            email={u.email}
                            sizeClass="w-10 h-10"
                            textClass="text-xs"
                          />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                              online ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{u.nickname}</p>
                          <p className="text-xs font-mono text-slate-500 truncate">{u.email}</p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {u.academicLevel}
                            {u.stream && u.stream !== 'None' ? ` · ${u.stream}` : ''} · {u.schoolName}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 text-xs bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Joined (Day 1):</span>
                        <span className="font-medium text-slate-800 tabular-nums">
                          {formatDateTimeShort(u.createdAtIso || u.loginTime)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Last Active:</span>
                        <span className="font-medium text-emerald-700 tabular-nums">
                          {formatRelative(lastActiveIso)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 text-right tabular-nums">
                        {formatFullDateTime(lastActiveIso)}
                      </div>
                    </div>

                    {latest && (
                      <div className="text-xs text-slate-700">
                        <span className="font-semibold text-slate-900">
                          {latest.source === 'signup'
                            ? 'First Joined'
                            : getActionMeta(latest.action).label}
                        </span>
                        {' · '}
                        {getScreenDisplayName(latest.screen)}
                        {latest.details && (
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                            {latest.details}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openStudentInspector(u)}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] text-xs font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Full History</span>
                      </button>

                      {isSelfAdmin ? (
                        <span className="text-xs font-medium text-slate-400 px-2">Admin</span>
                      ) : isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmingUid(null)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleRemoveUser(u)}
                            className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            <span>{isDeleting ? 'Removing...' : 'Confirm'}</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingUid(u.uid);
                            setNotice(null);
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop table layout */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[1060px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Class / Stream</th>
                  <th className="py-3.5 px-4">First Login / Joined</th>
                  <th className="py-3.5 px-4">Last Active / Login</th>
                  <th className="py-3.5 px-4">Last Seen Doing</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelfAdmin = u.email === ADMIN_EMAIL;
                    const isConfirming = confirmingUid === u.uid;
                    const isDeleting = deletingUid === u.uid;
                    const latest = latestItemByUser.get(u.uid);
                    const lastActiveIso = latest?.createdAtIso || u.loginTime;
                    const online = isRecentlyOnline(lastActiveIso);

                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="relative shrink-0">
                              <UserAvatar
                                src={avatars[u.uid]}
                                name={u.nickname}
                                email={u.email}
                                sizeClass="w-9 h-9"
                                textClass="text-xs"
                              />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                                  online ? 'bg-emerald-500' : 'bg-slate-300'
                                }`}
                                title={online ? 'Online recently' : 'Offline'}
                              />
                            </div>
                            <div>
                              <div className="font-medium text-slate-900">{u.nickname}</div>
                              <div className="text-xs font-mono text-slate-500">{u.email}</div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                                {u.schoolName} · Age {u.age}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 whitespace-nowrap">
                          {u.academicLevel}
                          {u.stream && u.stream !== 'None' ? ` · ${u.stream}` : ''}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-xs font-medium text-slate-800 tabular-nums">
                            {formatDateTimeShort(u.createdAtIso || u.loginTime)}
                          </div>
                          <div className="text-[11px] text-slate-500">Day 1</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-xs font-medium text-slate-800 tabular-nums">
                            {formatFullDateTime(lastActiveIso)}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-medium tabular-nums">
                            {formatRelative(lastActiveIso)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-[230px]">
                          {latest ? (
                            <div>
                              <div className="text-xs font-medium text-slate-800 truncate">
                                {latest.source === 'signup'
                                  ? 'First Joined'
                                  : getActionMeta(latest.action).label}{' '}
                                · {getScreenDisplayName(latest.screen)}
                              </div>
                              {latest.details && (
                                <div className="text-[11px] text-slate-500 truncate">
                                  {latest.details}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No record yet</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openStudentInspector(u)}
                              className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Full History</span>
                            </button>

                            {isSelfAdmin ? (
                              <span className="text-xs font-medium text-slate-400 px-1.5">Admin</span>
                            ) : isConfirming ? (
                              <>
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
                                  <span>{isDeleting ? 'Removing...' : 'Confirm'}</span>
                                </button>
                              </>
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
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      {/* TAB 3: EXAM RESULTS */}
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
                  <th className="py-3.5 px-4">Date &amp; Time</th>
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
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatFullDateTime(exam.createdAtIso)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PER-STUDENT FULL HISTORY DRAWER (DAY 1 -> NOW) */}
      {inspectUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Full history for ${inspectUser.nickname}`}
          onClick={() => setInspectUser(null)}
        >
          <div
            className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50/70">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    src={avatars[inspectUser.uid]}
                    name={inspectUser.nickname}
                    email={inspectUser.email}
                    sizeClass="w-11 h-11"
                    textClass="text-sm"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold text-slate-900 truncate">
                      {inspectUser.nickname}
                    </h2>
                    <p className="text-xs font-mono text-slate-500 truncate">{inspectUser.email}</p>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600">
                  <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold text-slate-500">First Login: </span>
                    <span className="tabular-nums font-medium text-slate-800">
                      {formatFullDateTime(inspectUser.createdAtIso || inspectUser.loginTime)}
                    </span>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold text-slate-500">Last Login: </span>
                    <span className="tabular-nums font-medium text-slate-800">
                      {formatFullDateTime(inspectUser.loginTime)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                aria-label="Close student log"
                className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 pb-2 border-b border-slate-200">
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setDrawerTab('activity')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                    drawerTab === 'activity' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Timeline ({inspectTimeline.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('questions')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                    drawerTab === 'questions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Questions ({inspectHistory.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('exams')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                    drawerTab === 'exams' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Exams ({inspectExams.length})
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {drawerTab === 'activity' && (
                inspectGroupedTimeline.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10">
                    No activity recorded for this student yet.
                  </p>
                ) : (
                  inspectGroupedTimeline.map((group) => (
                    <div key={group.dayKey} className="space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 sticky top-0 bg-white py-1">
                        <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>{group.header}</span>
                      </div>
                      <ul className="space-y-2">
                        {group.items.map((item) => {
                          const meta = getActionMeta(item.action);
                          const Icon = meta.icon;
                          return (
                            <li
                              key={item.id}
                              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md border ${meta.badgeClass}`}
                                >
                                  <Icon className="w-3 h-3" />
                                  {item.source === 'signup' ? 'First Joined (Day 1)' : meta.label}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 font-medium tabular-nums">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  {formatFullDateTime(item.createdAtIso)}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-slate-900 break-words">
                                {item.details || getScreenDisplayName(item.screen)}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                {getScreenDisplayName(item.screen)}
                                {item.subject ? ` · ${item.subject}` : ''}
                                {` · ${item.device}`}
                              </p>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))
                )
              )}

              {drawerTab === 'questions' && (
                inspectHistoryLoading && inspectHistory.length === 0 ? (
                  <div className="py-10 text-center">
                    <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8] mx-auto" />
                  </div>
                ) : inspectHistory.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10">
                    This student has not asked any saved questions yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {inspectHistory.map((item) => (
                      <li
                        key={item.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-[#1D4ED8]">
                            {item.subject} · {item.academicLevel}
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatFullDateTime(item.createdAtIso)}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900">{item.question}</p>
                        <p className="text-xs text-slate-600 line-clamp-2">{item.onlySolution}</p>
                      </li>
                    ))}
                  </ul>
                )
              )}

              {drawerTab === 'exams' && (
                inspectExams.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-10">
                    No exam submissions yet for this student.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {inspectExams.map((exam) => (
                      <li
                        key={exam.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{exam.subject}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {exam.academicLevel} · {formatFullDateTime(exam.createdAtIso)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-900 tabular-nums">
                            {exam.totalScore}/{exam.maxScore}
                          </p>
                          <p
                            className={`text-xs font-semibold tabular-nums ${
                              exam.percentage >= 60 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {exam.percentage}%
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
