import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import { ExamResult, StudyHistoryEntry, UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';

export const VIDYA_POINTS_PER_EXAM = 10;

interface ScoreViewProps {
  profile: UserProfile;
  avatarUrl?: string | null;
  exams: ExamResult[];
  doubts: StudyHistoryEntry[];
  loading?: boolean;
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
  language = 'en',
  onBack,
  onOpenMyTrack,
}) => {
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
    title: isBn ? 'আমার স্কোর ও বিদ্যা পয়েন্ট' : isHi ? 'मेरा स्कोर और विद्या पॉइंट्स' : 'Score & Vidya Points',
    subtitle: isBn
      ? 'প্রতিটি পরীক্ষা শেষ করলেই তুমি পাবে ১০ বিদ্যা পয়েন্ট। বেশি পরীক্ষা দাও ও ভালো পড়াশোনা করে এগিয়ে যাও!'
      : isHi
        ? 'हर परीक्षा पूरी करने पर आपको 10 विद्या पॉइंट्स मिलते हैं। ज़्यादा परीक्षा दें और आगे बढ़ें!'
        : 'Earn 10 Vidya Points for every exam you complete. Take more exams and study consistently to level up.',
    ruleTag: isBn
      ? `১ পরীক্ষা = ${VIDYA_POINTS_PER_EXAM} বিদ্যা পয়েন্ট`
      : isHi
        ? `1 परीक्षा = ${VIDYA_POINTS_PER_EXAM} विद्या पॉइंट्स`
        : `1 Exam = ${VIDYA_POINTS_PER_EXAM} Vidya Points`,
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
                <p className="text-xs font-medium text-blue-100">{copy.levelPrefix}</p>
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

          <div className="bg-white/15 border border-white/25 backdrop-blur-xs rounded-2xl px-6 py-5 sm:min-w-[200px] text-center shrink-0">
            <Trophy className="w-7 h-7 text-amber-300 mx-auto" aria-hidden="true" />
            <p className="mt-1.5 text-xs font-medium text-blue-100">{copy.totalVp}</p>
            <p className="mt-0.5 font-display text-4xl sm:text-5xl font-bold tabular-nums tracking-tight">
              {loading ? '—' : totalPoints}
            </p>
            <p className="mt-1 text-xs font-semibold text-amber-200 tabular-nums">
              {totalExams} × {VIDYA_POINTS_PER_EXAM} VP
            </p>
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
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {copy.subjectTitle}
              </h2>
            </div>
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
  );
};
