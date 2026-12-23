import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  FileCheck2,
  Loader2,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import {
  adminSyncAllUsersToLeaderboard,
  listLeaderboardAvatars,
  subscribeLeaderboard,
} from '../lib/firestoreService';
import { ExamResult, LeaderboardEntry, StudyHistoryEntry, UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';

export const VIDYA_POINTS_PER_EXAM = 10;

interface ScoreViewProps {
  profile: UserProfile;
  avatarUrl?: string | null;
  exams: ExamResult[];
  doubts: StudyHistoryEntry[];
  loading?: boolean;
  isAdmin?: boolean;
  language?: string;
  onBack: () => void;
  onOpenMyTrack: () => void;
}

interface RankTier {
  id: string;
  minPoints: number;
  nextPoints: number | null;
  titleEn: string;
  titleBn: string;
  titleHi: string;
}

const RANK_TIERS: RankTier[] = [
  {
    id: 'beginner',
    minPoints: 0,
    nextPoints: 50,
    titleEn: 'Starter Learner',
    titleBn: 'নবীন শিক্ষার্থী',
    titleHi: 'प्रारंभिक शिक्षार्थी',
  },
  {
    id: 'active',
    minPoints: 50,
    nextPoints: 150,
    titleEn: 'Dedicated Learner',
    titleBn: 'নিয়মিত শিক্ষার্থী',
    titleHi: 'नियमित शिक्षार्थी',
  },
  {
    id: 'scholar',
    minPoints: 150,
    nextPoints: 300,
    titleEn: 'Rising Scholar',
    titleBn: 'মেধাবী শিক্ষার্থী',
    titleHi: 'उभरता विद्वान',
  },
  {
    id: 'achiever',
    minPoints: 300,
    nextPoints: 500,
    titleEn: 'Top Achiever',
    titleBn: 'সেরা শিক্ষার্থী',
    titleHi: 'शीर्ष विजेता',
  },
  {
    id: 'champion',
    minPoints: 500,
    nextPoints: null,
    titleEn: 'Vidya Champion',
    titleBn: 'বিদ্যা চ্যাম্পিয়ন',
    titleHi: 'विद्या चैंपियन',
  },
];

function getRankTier(points: number): RankTier {
  let matched = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (points >= tier.minPoints) matched = tier;
  }
  return matched;
}

function getTierTitle(tier: RankTier, lang: string): string {
  if (lang === 'bn') return tier.titleBn;
  if (lang === 'hi') return tier.titleHi;
  return tier.titleEn;
}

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

export const ScoreView: React.FC<ScoreViewProps> = ({
  profile,
  avatarUrl,
  exams,
  doubts,
  loading = false,
  isAdmin = false,
  language = 'en',
  onBack,
  onOpenMyTrack,
}) => {
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'my_score'>('leaderboard');
  const [board, setBoard] = useState<LeaderboardEntry[]>([]);
  const [boardLoading, setBoardLoading] = useState(true);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [avatarMap, setAvatarMap] = useState<Record<string, string>>({});
  const autoSyncedRef = useRef(false);

  const isBn = language === 'bn';
  const isHi = language === 'hi';

  const totalExams = exams.length;
  const totalPoints = totalExams * VIDYA_POINTS_PER_EXAM;
  const avgPercent = useMemo(() => {
    if (exams.length === 0) return 0;
    return Math.round(exams.reduce((sum, e) => sum + (e.percentage || 0), 0) / exams.length);
  }, [exams]);

  const bestPercent = useMemo(() => {
    if (exams.length === 0) return 0;
    return exams.reduce((max, e) => Math.max(max, e.percentage || 0), 0);
  }, [exams]);

  useEffect(() => {
    setBoardLoading(true);
    setBoardError(null);
    const unsubscribe = subscribeLeaderboard(
      (entries) => {
        setBoard(entries);
        setBoardLoading(false);
        setBoardError(null);
      },
      (err) => {
        setBoardLoading(false);
        setBoardError(err.message || 'Unable to load leaderboard right now.');
      },
      200,
    );
    return () => unsubscribe();
  }, []);

  // Load everyone's non-PII profile photo once for the leaderboard
  useEffect(() => {
    let active = true;
    listLeaderboardAvatars(200)
      .then((map) => {
        if (active) setAvatarMap(map);
      })
      .catch(() => {
        // Keep graceful initials fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const runAdminSync = useCallback(
    async (manual: boolean) => {
      if (!isAdmin) return;
      setSyncingAll(true);
      if (manual) setSyncNote(null);
      try {
        const [res, freshAvatars] = await Promise.all([
          adminSyncAllUsersToLeaderboard(),
          listLeaderboardAvatars(200),
        ]);
        setAvatarMap(freshAvatars);
        if (manual || res.synced > 0) {
          const msg = isBn
            ? `${res.totalUsers} জন শিক্ষার্থীর মধ্যে ${res.synced} জন আপডেট হয়েছে।`
            : isHi
              ? `${res.totalUsers} में से ${res.synced} छात्र सिंक हुए।`
              : `Synced ${res.totalUsers} student${res.totalUsers === 1 ? '' : 's'} (${res.synced} updated).`;
          setSyncNote(res.failed > 0 ? `${msg} (${res.failed} failed)` : msg);
        }
      } catch (err) {
        if (manual) {
          setSyncNote(
            err instanceof Error ? err.message : 'Unable to sync all students right now.',
          );
        }
      } finally {
        setSyncingAll(false);
      }
    },
    [isAdmin, isBn, isHi],
  );

  useEffect(() => {
    if (!isAdmin || autoSyncedRef.current) return;
    autoSyncedRef.current = true;
    void runAdminSync(false);
  }, [isAdmin, runAdminSync]);

  // Ensure the current signed-in user always appears accurately with latest local score
  const mergedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const selfEntry: LeaderboardEntry = {
      uid: profile.uid,
      nickname: profile.nickname,
      academicLevel: profile.academicLevel,
      stream: profile.stream || 'None',
      examCount: totalExams,
      vidyaPoints: totalPoints,
      avgPercentage: avgPercent,
    };
    const withoutSelf = board.filter((entry) => entry.uid !== profile.uid);
    return [...withoutSelf, selfEntry].sort(
      (a, b) =>
        b.vidyaPoints - a.vidyaPoints ||
        b.avgPercentage - a.avgPercentage ||
        a.nickname.localeCompare(b.nickname),
    );
  }, [board, profile, totalExams, totalPoints, avgPercent]);

  const myRank = useMemo(() => {
    const idx = mergedLeaderboard.findIndex((e) => e.uid === profile.uid);
    return idx >= 0 ? idx + 1 : 1;
  }, [mergedLeaderboard, profile.uid]);

  const topThree = mergedLeaderboard.slice(0, 3);

  const tier = getRankTier(totalPoints);
  const progressPct = useMemo(() => {
    if (tier.nextPoints === null) return 100;
    const span = tier.nextPoints - tier.minPoints;
    if (span <= 0) return 100;
    return Math.min(100, Math.max(0, Math.round(((totalPoints - tier.minPoints) / span) * 100)));
  }, [tier, totalPoints]);

  const examsToNextTier =
    tier.nextPoints !== null
      ? Math.max(1, Math.ceil((tier.nextPoints - totalPoints) / VIDYA_POINTS_PER_EXAM))
      : 0;

  const subjectBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { subject: string; count: number; totalPct: number; bestPct: number; points: number }
    >();
    for (const ex of exams) {
      const key = ex.subject || 'General';
      const cur = map.get(key) || { subject: key, count: 0, totalPct: 0, bestPct: 0, points: 0 };
      cur.count += 1;
      cur.totalPct += ex.percentage || 0;
      cur.bestPct = Math.max(cur.bestPct, ex.percentage || 0);
      cur.points += VIDYA_POINTS_PER_EXAM;
      map.set(key, cur);
    }
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        avgPct: Math.round(item.totalPct / item.count),
      }))
      .sort((a, b) => b.points - a.points || b.avgPct - a.avgPct);
  }, [exams]);

  const copy = {
    back: isBn ? 'ফিরে যান' : isHi ? 'वापस' : 'Back',
    title: isBn
      ? 'স্কোর ও লিডারবোর্ড'
      : isHi
        ? 'स्कोर और लीडरबोर्ड'
        : 'Score & Leaderboard',
    subtitle: isBn
      ? 'প্রতিটি পরীক্ষা শেষ করলেই +১০ বিদ্যা পয়েন্ট! সবার নাম ও স্কোর র‍্যাঙ্ক অনুযায়ী এখানে দেখা যাবে।'
      : isHi
        ? 'हर परीक्षा पर +10 विद्या पॉइंट्स! सभी छात्रों के नाम और स्कोर रैंक के अनुसार देखें।'
        : 'Earn +10 Vidya Points for every completed exam. See everyone’s name, rank, and live Vidya Points.',
    ruleTag: isBn
      ? `১ পরীক্ষা = ${VIDYA_POINTS_PER_EXAM} বিদ্যা পয়েন্ট`
      : isHi
        ? `1 परीक्षा = ${VIDYA_POINTS_PER_EXAM} विद्या पॉइंट्स`
        : `1 Exam = ${VIDYA_POINTS_PER_EXAM} Vidya Points`,
    tabLeaderboard: isBn ? 'লিডারবোর্ড' : isHi ? 'लीडरबोर्ड' : 'Leaderboard',
    tabMyScore: isBn ? 'আমার স্কোর' : isHi ? 'मेरा स्कोर' : 'My Score',
    yourRank: isBn ? 'তোমার র‍্যাঙ্ক' : isHi ? 'आपकी रैंक' : 'Your Rank',
    totalVp: isBn ? 'মোট বিদ্যা পয়েন্ট' : isHi ? 'कुल विद्या पॉइंट्स' : 'Total Vidya Points',
    examsLabel: isBn ? 'মোট পরীক্ষা' : isHi ? 'कुल परीक्षाएँ' : 'Exams Taken',
    avgLabel: isBn ? 'গড় স্কোর' : isHi ? 'औसत स्कोर' : 'Average Score',
    bestLabel: isBn ? 'সর্বোচ্চ স্কোর' : isHi ? 'सर्वश्रेष्ठ स्कोर' : 'Best Score',
    doubtsLabel: isBn ? 'শেখা প্রশ্ন' : isHi ? 'हल किए प्रश्न' : 'Questions Studied',
    levelPrefix: isBn ? 'বর্তমান স্তর' : isHi ? 'वर्तमान स्तर' : 'Current Rank',
    maxReached: isBn
      ? 'দারুণ! তুমি সর্বোচ্চ স্তরে পৌঁছে গেছ।'
      : isHi
        ? 'शानदार! आप शीर्ष स्तर पर पहुँच गए हैं।'
        : 'Outstanding! You have reached the top Vidya Champion rank.',
    nextHint: (n: number, nextPts: number) =>
      isBn
        ? `পরবর্তী স্তরে (${nextPts} VP) পৌঁছাতে আর ${n}টি পরীক্ষা দাও।`
        : isHi
          ? `अगले स्तर (${nextPts} VP) के लिए ${n} और परीक्षा दें।`
          : `Complete ${n} more exam${n === 1 ? '' : 's'} to reach ${nextPts} Vidya Points.`,
    allStudentsTitle: isBn ? 'সবার র‍্যাঙ্ক তালিকা' : isHi ? 'सभी छात्रों की रैंकिंग' : 'All Students Ranking',
    youTag: isBn ? 'তুমি' : isHi ? 'आप' : 'You',
    subjectTitle: isBn ? 'বিষয়ভিত্তিক বিদ্যা পয়েন্ট' : isHi ? 'विषयवार विद्या पॉइंट्स' : 'Subject-wise Points',
    historyTitle: isBn ? 'পরীক্ষায় অর্জিত পয়েন্টের তালিকা' : isHi ? 'परीक्षा से अर्जित पॉइंट्स' : 'Exam Points History',
    emptyTitle: isBn ? 'এখনো কোনো বিদ্যা পয়েন্ট অর্জন করোনি' : isHi ? 'अभी कोई विद्या पॉइंट्स नहीं हैं' : 'No Vidya Points yet',
    emptyDesc: isBn
      ? 'যেকোনো বিষয় খুলে প্রথম পরীক্ষা দাও এবং সাথে সাথে ১০ বিদ্যা পয়েন্ট অর্জন করো।'
      : isHi
        ? 'किसी भी विषय की पहली परीक्षा दें और तुरंत 10 विद्या पॉइंट्स पाएं।'
        : 'Open any subject and complete your first practice exam to earn your first 10 Vidya Points.',
    startExamCta: isBn ? 'পরীক্ষা শুরু করো (+১০ VP)' : isHi ? 'परीक्षा शुरू करें (+10 VP)' : 'Start an Exam (+10 VP)',
    takeMoreCta: isBn ? 'আরও পরীক্ষা দাও' : isHi ? 'और परीक्षा दें' : 'Take Another Exam',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{copy.ruleTag}</span>
        </span>
      </div>

      {/* Hero Vidya Points Card */}
      <section className="bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-3 min-w-0">
            <div className="flex items-center gap-3">
              <UserAvatar
                src={avatarUrl}
                name={profile.nickname}
                email={profile.email}
                sizeClass="w-12 h-12"
                textClass="text-base"
                className="border-white/40 bg-white/15 text-white"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-blue-100">
                  {copy.levelPrefix} · {copy.yourRank}: #{myRank}
                </p>
                <p className="font-display text-lg font-bold text-white truncate">
                  {getTierTitle(tier, language)}
                </p>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {copy.title}
              </h1>
              <p className="mt-1.5 text-sm text-blue-100 max-w-xl leading-relaxed">
                {copy.subtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-1 gap-3 shrink-0">
            <div className="bg-white/15 border border-white/25 backdrop-blur-xs rounded-2xl px-5 py-4 sm:min-w-[190px] text-center">
              <Trophy className="w-6 h-6 text-amber-300 mx-auto" aria-hidden="true" />
              <p className="mt-1 text-[11px] font-medium text-blue-100">{copy.totalVp}</p>
              <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums tracking-tight">
                {loading ? '—' : totalPoints}
              </p>
              <p className="text-[11px] font-semibold text-amber-200 tabular-nums">
                {totalExams} × {VIDYA_POINTS_PER_EXAM} VP
              </p>
            </div>
            <div className="sm:hidden bg-white/15 border border-white/25 backdrop-blur-xs rounded-2xl px-5 py-4 text-center flex flex-col justify-center">
              <Crown className="w-6 h-6 text-amber-300 mx-auto" aria-hidden="true" />
              <p className="mt-1 text-[11px] font-medium text-blue-100">{copy.yourRank}</p>
              <p className="font-display text-3xl font-bold tabular-nums tracking-tight">
                #{myRank}
              </p>
              <p className="text-[11px] text-blue-100 tabular-nums">
                / {mergedLeaderboard.length}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 pt-5 border-t border-white/20">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-blue-100 mb-2">
            <span className="font-semibold text-white">
              {getTierTitle(tier, language)}
            </span>
            <span className="tabular-nums">
              {tier.nextPoints !== null
                ? `${totalPoints} / ${tier.nextPoints} VP`
                : `${totalPoints} VP (MAX)`}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-300 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-blue-100">
            {tier.nextPoints !== null
              ? copy.nextHint(examsToNextTier, tier.nextPoints)
              : copy.maxReached}
          </p>
        </div>
      </section>

      {/* Tabs: Leaderboard | My Score */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl max-w-md">
        <button
          type="button"
          onClick={() => setActiveTab('leaderboard')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
            activeTab === 'leaderboard'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{copy.tabLeaderboard} ({mergedLeaderboard.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('my_score')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
            activeTab === 'my_score'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>{copy.tabMyScore}</span>
        </button>
      </div>

      {/* LEADERBOARD TAB */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-5">
          {boardError && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
              {boardError}
            </div>
          )}

          {/* Top 3 Podium */}
          {topThree.length > 0 && (
            <div className={topThree.length === 1 ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-2 sm:grid-cols-3 gap-3'}>
              {topThree.map((entry, idx) => {
                const rank = idx + 1;
                const isMe = entry.uid === profile.uid;
                const style =
                  rank === 1
                    ? 'bg-gradient-to-b from-amber-50 to-white border-amber-300'
                    : rank === 2
                      ? 'bg-gradient-to-b from-slate-100 to-white border-slate-300'
                      : 'bg-gradient-to-b from-orange-50 to-white border-orange-200';
                const badgeColor =
                  rank === 1
                    ? 'bg-amber-500 text-white'
                    : rank === 2
                      ? 'bg-slate-500 text-white'
                      : 'bg-orange-500 text-white';
                const spanClass =
                  rank === 1 && topThree.length === 3
                    ? 'col-span-2 sm:col-span-1'
                    : '';

                return (
                  <div
                    key={entry.uid}
                    className={`rounded-2xl border p-4 text-center flex flex-col items-center gap-2 ${style} ${spanClass} ${
                      isMe ? 'ring-2 ring-[#1D4ED8]/30' : ''
                    }`}
                  >
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeColor}`}
                    >
                      {rank === 1 ? <Crown className="w-3 h-3" /> : <Medal className="w-3 h-3" />}
                      <span>#{rank}</span>
                    </span>
                    <UserAvatar
                      src={isMe ? (avatarUrl || avatarMap[entry.uid] || null) : (avatarMap[entry.uid] || null)}
                      name={entry.nickname}
                      sizeClass={rank === 1 ? 'w-12 h-12' : 'w-10 h-10'}
                      textClass="text-sm"
                    />
                    <div className="min-w-0 max-w-full">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {entry.nickname}
                        {isMe ? ` (${copy.youTag})` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {entry.academicLevel}
                        {entry.stream && entry.stream !== 'None' ? ` · ${entry.stream}` : ''}
                      </p>
                    </div>
                    <p className="font-display text-2xl font-bold text-amber-700 tabular-nums">
                      {entry.vidyaPoints} <span className="text-xs font-bold">VP</span>
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {entry.examCount} {isBn ? 'পরীক্ষা' : isHi ? 'परीक्षा' : entry.examCount === 1 ? 'exam' : 'exams'} · {entry.avgPercentage}%
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Ranking List */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-slate-900">
                  {copy.allStudentsTitle}
                </h2>
                {syncNote && (
                  <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
                    {syncNote}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    disabled={syncingAll}
                    onClick={() => void runAdminSync(true)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                    title={isBn ? 'সব শিক্ষার্থী সিঙ্ক করো' : isHi ? 'सभी छात्र सिंक करें' : 'Sync all students'}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                    <span>
                      {syncingAll
                        ? isBn
                          ? 'সিঙ্ক হচ্ছে...'
                          : isHi
                            ? 'सिंक...'
                            : 'Syncing...'
                        : isBn
                          ? 'সবার সিঙ্ক'
                          : isHi
                            ? 'सिंक'
                            : 'Sync All'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenMyTrack}
                  className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] cursor-pointer"
                >
                  <span>{isBn ? 'পরীক্ষা দাও (+১০ VP)' : isHi ? 'परीक्षा दें (+10 VP)' : 'Exam (+10 VP)'}</span>
                </button>
              </div>
            </div>

            {boardLoading && mergedLeaderboard.length === 0 ? (
              <div className="py-12 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mx-auto" />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {mergedLeaderboard.map((entry, idx) => {
                  const rank = idx + 1;
                  const isMe = entry.uid === profile.uid;
                  return (
                    <li
                      key={entry.uid}
                      className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isMe ? 'bg-blue-50/75' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl text-xs font-bold tabular-nums flex items-center justify-center shrink-0 ${
                            rank === 1
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : rank === 2
                                ? 'bg-slate-200 text-slate-800'
                                : rank === 3
                                  ? 'bg-orange-100 text-orange-800 border border-orange-200'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          #{rank}
                        </span>

                        <UserAvatar
                          src={isMe ? (avatarUrl || avatarMap[entry.uid] || null) : (avatarMap[entry.uid] || null)}
                          name={entry.nickname}
                          sizeClass="w-9 h-9"
                          textClass="text-xs"
                        />

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {entry.nickname}
                            {isMe && (
                              <span className="ml-1.5 text-[10px] font-bold text-[#1D4ED8] bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                                {copy.youTag}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 truncate tabular-nums">
                            {entry.academicLevel}
                            {entry.stream && entry.stream !== 'None' ? ` · ${entry.stream}` : ''} ·{' '}
                            {entry.examCount} {isBn ? 'পরীক্ষা' : isHi ? 'परीक्षा' : entry.examCount === 1 ? 'exam' : 'exams'} ·{' '}
                            {isBn ? 'গড়' : isHi ? 'औसत' : 'Avg'} {entry.avgPercentage}%
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-display text-lg font-bold text-amber-700 tabular-nums leading-none">
                          {entry.vidyaPoints}
                        </p>
                        <p className="text-[10px] font-bold text-amber-800/80 uppercase tracking-wide mt-0.5">
                          VP
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* MY SCORE TAB */}
      {activeTab === 'my_score' && (
        <div className="space-y-6">
          {/* KPI Summary Grid */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <p className="mt-3 text-xs font-medium text-slate-500">{copy.examsLabel}</p>
              <p className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {totalExams}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <p className="mt-3 text-xs font-medium text-slate-500">{copy.avgLabel}</p>
              <p className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums">
                {avgPercent}%
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <p className="mt-3 text-xs font-medium text-slate-500">{copy.bestLabel}</p>
              <p className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-amber-700 tabular-nums">
                {bestPercent}%
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <BookOpen className="w-4 h-4" />
              </div>
              <p className="mt-3 text-xs font-medium text-slate-500">{copy.doubtsLabel}</p>
              <p className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                {doubts.length}
              </p>
            </div>
          </section>

          {totalExams === 0 ? (
            <section className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
              <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
              <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
                {copy.emptyTitle}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                {copy.emptyDesc}
              </p>
              <button
                type="button"
                onClick={onOpenMyTrack}
                className="mt-5 min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                <span>{copy.startExamCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Subject-wise breakdown */}
              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
                <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
                  {copy.subjectTitle}
                </h2>
                <ul className="space-y-4">
                  {subjectBreakdown.map((item) => (
                    <li key={item.subject} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-slate-900 truncate">
                          {getLocalizedSubjectName(item.subject, language)}
                        </span>
                        <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                          +{item.points} VP
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                        <span>
                          {item.count} {isBn ? 'টি পরীক্ষা' : isHi ? 'परीक्षा' : item.count === 1 ? 'exam' : 'exams'}
                        </span>
                        <span>
                          {isBn ? 'গড়' : isHi ? 'औसत' : 'Avg'} {item.avgPct}% · {isBn ? 'সর্বোচ্চ' : isHi ? 'सर्वश्रेष्ठ' : 'Best'} {item.bestPct}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.avgPct >= 60 ? 'bg-emerald-500' : 'bg-[#1D4ED8]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, item.avgPct))}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Exam Points History */}
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {copy.historyTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenMyTrack}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    <span>{copy.takeMoreCta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <ul className="divide-y divide-slate-100">
                  {exams.map((exam) => (
                    <li
                      key={exam.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {getLocalizedSubjectName(exam.subject, language)}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {exam.academicLevel} · {exam.totalScore}/{exam.maxScore} ({exam.percentage}%) ·{' '}
                            {formatDateTime(exam.createdAtIso)}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg tabular-nums whitespace-nowrap shrink-0">
                        +{VIDYA_POINTS_PER_EXAM} VP
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
