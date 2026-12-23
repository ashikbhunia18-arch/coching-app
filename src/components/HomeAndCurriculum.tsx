import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, FileCheck2, Lock, Map, Trophy, Unlock } from 'lucide-react';
import {
  getDefaultCombinationForStream,
  getSubjectsFor,
  isGeographySubject,
  isHistorySubject,
  SCHOOL_CLASS_5_10,
  STREAMS,
  TRACK_IMAGES,
} from '../data/curriculum';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import { getDefaultSemesterForLevel, getSemestersForLevel } from '../data/syllabus';
import {
  getAppStrings,
  getLocalizedCategory,
  getLocalizedSubjectSubtitle,
} from '../lib/i18n';
import { AcademicLevel, StreamType, UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';

interface HomeViewProps {
  profile: UserProfile;
  avatarUrl?: string | null;
  language?: string;
  vidyaPoints?: number;
  examCount?: number;
  onSelectLevel: (level: AcademicLevel) => void;
  onOpenMyTrack: () => void;
  onOpenHistory: () => void;
  onOpenScore?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  avatarUrl,
  language = 'en',
  vidyaPoints = 0,
  examCount = 0,
  onSelectLevel,
  onOpenMyTrack,
  onOpenHistory,
  onOpenScore,
}) => {
  const isBn = language === 'bn';
  const isHi = language === 'hi';
  const t = getAppStrings(language);
  const [schoolClass, setSchoolClass] = useState<AcademicLevel>(
    SCHOOL_CLASS_5_10.includes(profile.academicLevel) ? profile.academicLevel : 'Class 10',
  );

  const trackLabel =
    profile.stream && profile.stream !== 'None'
      ? `${profile.academicLevel} · ${profile.stream}`
      : profile.academicLevel;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5">
              <UserAvatar
                src={avatarUrl}
                name={profile.nickname}
                email={profile.email}
                sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                textClass="text-lg"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500 truncate">
                  {trackLabel} · {profile.schoolName}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
                  {t.home.welcome(profile.nickname)}
                </h1>
              </div>
            </div>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              {t.home.heroDesc}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenMyTrack}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t.home.openTrack(profile.academicLevel)}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {onOpenScore && (
              <button
                type="button"
                onClick={onOpenScore}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer tabular-nums"
              >
                <Trophy className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>{isBn ? 'স্কোর' : isHi ? 'स्कोर' : 'Score'}</span>
                <span className="text-xs font-bold text-amber-800 bg-white/80 px-2 py-0.5 rounded-md border border-amber-200">
                  {vidyaPoints} VP
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t.home.viewHistory}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-52 sm:h-64 lg:h-auto">
          <img
            src={TRACK_IMAGES.hero}
            alt="Student desk prepared for focused study"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Vidya Points Score Option Card */}
      {onOpenScore && (
        <section>
          <button
            type="button"
            onClick={onOpenScore}
            className="w-full text-left bg-white border border-amber-200 hover:border-amber-300 hover:bg-amber-50/40 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer"
          >
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-700">
                  {isBn
                    ? 'প্রতি পরীক্ষায় +১০ বিদ্যা পয়েন্ট'
                    : isHi
                      ? 'हर परीक्षा पर +10 विद्या पॉइंट्स'
                      : '+10 Vidya Points per completed exam'}
                </p>
                <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-slate-900">
                  {isBn ? 'স্কোর ও বিদ্যা পয়েন্ট' : isHi ? 'स्कोर और विद्या पॉइंट्स' : 'Score & Vidya Points'}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {isBn
                    ? `তুমি মোট ${examCount}টি পরীক্ষা দিয়েছ এবং ${vidyaPoints} বিদ্যা পয়েন্ট অর্জন করেছ।`
                    : isHi
                      ? `आपने ${examCount} परीक्षाएँ पूरी की हैं और ${vidyaPoints} विद्या पॉइंट्स अर्जित किए हैं।`
                      : `You have completed ${examCount} exam${examCount === 1 ? '' : 's'} and earned ${vidyaPoints} Vidya Points.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
              <div className="sm:text-right tabular-nums">
                <span className="font-display text-2xl sm:text-3xl font-bold text-amber-700">
                  {vidyaPoints}
                </span>
                <span className="ml-1 text-xs font-bold text-amber-800">VP</span>
              </div>
              <span className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold">
                <span>{isBn ? 'দেখো' : isHi ? 'देखें' : 'View Score'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
          </button>
        </section>
      )}

      {/* Curriculum Tracks */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {t.home.browseHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {t.home.browseDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Class 5 to 10 */}
          <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100 overflow-hidden">
              <img
                src={TRACK_IMAGES.school}
                alt="School textbooks and geometry compass"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{t.home.class5to10Sub}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                  {t.home.class5to10Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {t.home.class5to10Desc}
                </p>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <label htmlFor="class-picker" className="sr-only">
                  Select Class 5 to 10
                </label>
                <select
                  id="class-picker"
                  value={schoolClass}
                  onChange={(e) => setSchoolClass(e.target.value as AcademicLevel)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
                >
                  {SCHOOL_CLASS_5_10.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onSelectLevel(schoolClass)}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.home.explore}
                </button>
              </div>
            </div>
          </article>

          {/* Class 11 & 12 Streams */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">{t.home.class1112Sub}</p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                {t.home.class1112Title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {t.home.class1112Desc}
              </p>

              <div className="mt-6 divide-y divide-slate-100 border-t border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectLevel('Class 11')}
                  className="w-full min-h-[56px] py-3 px-2 -mx-2 rounded-lg flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      Class 11
                    </div>
                    <div className="text-xs text-slate-500">{t.home.class11Sub}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectLevel('Class 12')}
                  className="w-full min-h-[56px] py-3 px-2 -mx-2 rounded-lg flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-base font-semibold text-slate-900">
                      Class 12
                    </div>
                    <div className="text-xs text-slate-500">{t.home.class12Sub}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </div>

            <div className="mt-5 text-xs text-slate-500">
              {t.home.class1112Footer}
            </div>
          </article>

          {/* JEE */}
          <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100 overflow-hidden">
              <img
                src={TRACK_IMAGES.jee}
                alt="Optical glass prism refracting light on graph paper"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{t.home.jeeSub}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">{t.home.jeeTitle}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {t.home.jeeDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLevel('JEE')}
                className="mt-5 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>{t.home.openJee}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* NEET */}
          <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="h-44 bg-slate-100 overflow-hidden">
              <img
                src={TRACK_IMAGES.neet}
                alt="Laboratory microscope beside botanical specimen slide"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{t.home.neetSub}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">{t.home.neetTitle}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {t.home.neetDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLevel('NEET')}
                className="mt-5 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>{t.home.openNeet}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};

interface StreamSelectViewProps {
  level: AcademicLevel;
  language?: string;
  onBack: () => void;
  onSelectStream: (stream: Exclude<StreamType, 'None'>) => void;
}

export const StreamSelectView: React.FC<StreamSelectViewProps> = ({
  level,
  language = 'en',
  onBack,
  onSelectStream,
}) => {
  const t = getAppStrings(language);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.nav.back}</span>
        </button>
      </div>

      <div>
        <p className="text-sm font-medium text-[#1D4ED8]">{level}</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          {t.subjects.chooseCategory}
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-xl">
          {t.subjects.chooseCategoryDesc}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {STREAMS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelectStream(s.id)}
            className="bg-white border border-slate-200 rounded-2xl p-6 text-left hover:border-[#1D4ED8] transition-colors flex flex-col justify-between min-h-[150px] cursor-pointer group"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{s.subjectCount}</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                {s.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.description}</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8]">
              <span>{t.subjects.selectSubjects}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

interface SubjectCombinationViewProps {
  level: AcademicLevel;
  stream: StreamType;
  language?: string;
  initialSelected: string[] | null;
  onBack: () => void;
  onConfirm: (selectedNames: string[]) => void;
}

export const SubjectCombinationView: React.FC<SubjectCombinationViewProps> = ({
  level,
  stream,
  language = 'en',
  initialSelected,
  onBack,
  onConfirm,
}) => {
  const t = getAppStrings(language);
  const pool = getSubjectsFor(level, stream);
  const validPoolNames = new Set(pool.map((s) => s.name));

  const getInitial = () => {
    if (initialSelected && initialSelected.length > 0) {
      const cleaned = initialSelected.filter((name) => validPoolNames.has(name));
      if (cleaned.length > 0) return cleaned;
    }
    return getDefaultCombinationForStream(stream).filter((name) => validPoolNames.has(name));
  };

  const [selected, setSelected] = useState<string[]>(getInitial);

  useEffect(() => {
    setSelected(getInitial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, stream]);

  const toggleSubject = (name: string) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );
  };

  const languages = pool.filter((s) => s.category === 'Language');
  const coreAndElectives = pool.filter((s) => s.category !== 'Language');

  const handleConfirm = () => {
    if (selected.length === 0) return;
    // Preserve pool display order
    const ordered = pool.map((s) => s.name).filter((name) => selected.includes(name));
    onConfirm(ordered);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.nav.back}</span>
        </button>

        <span className="text-sm font-medium text-slate-600 tabular-nums">
          {t.subjects.selectedCount(selected.length)}
        </span>
      </div>

      <div>
        <p className="text-sm font-medium text-[#1D4ED8]">
          {level} · {stream}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          {t.subjects.chooseCombo}
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          {t.subjects.chooseComboDesc}
        </p>
      </div>

      {languages.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">{t.subjects.languages}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {languages.map((subject) => {
              const isSelected = selected.includes(subject.name);
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => toggleSubject(subject.name)}
                  aria-pressed={isSelected}
                  className={`min-h-[72px] p-4 rounded-2xl border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-slate-900'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-base text-slate-900">
                      {getLocalizedSubjectName(subject.name, language)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600 leading-snug">
                      {getLocalizedSubjectSubtitle(subject.name, subject.subtitle, language)}
                    </div>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white border-slate-300 text-transparent'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">{t.subjects.coreElectives}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {coreAndElectives.map((subject) => {
            const isSelected = selected.includes(subject.name);
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => toggleSubject(subject.name)}
                aria-pressed={isSelected}
                className={`min-h-[72px] p-4 rounded-2xl border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-[#EFF6FF] border-[#1D4ED8] text-slate-900'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold text-base text-slate-900">
                    {getLocalizedSubjectName(subject.name, language)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600 leading-snug">
                    {getLocalizedSubjectSubtitle(subject.name, subject.subtitle, language)}
                  </div>
                </div>
                <span
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setSelected(pool.map((s) => s.name))}
          className="text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
        >
          {t.subjects.selectAll}
        </button>

        <button
          type="button"
          disabled={selected.length === 0}
          onClick={handleConfirm}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-45 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>{t.subjects.confirmLock(selected.length)}</span>
        </button>
      </div>
    </div>
  );
};

interface SubjectListViewProps {
  level: AcademicLevel;
  stream: StreamType;
  language?: string;
  selectedSemester?: string | null;
  selectedSubjectNames?: string[] | null;
  isCombinationLocked?: boolean;
  onBack: () => void;
  onSemesterChange?: (semester: string) => void;
  onChangeCombination?: () => void;
  onSelectSubject: (subjectName: string) => void;
  onTakeExam: (subjectName: string) => void;
  onOpenMapPointing?: (mapSubject: 'Geography' | 'History') => void;
}

export const SubjectListView: React.FC<SubjectListViewProps> = ({
  level,
  stream,
  language = 'en',
  selectedSemester,
  selectedSubjectNames,
  isCombinationLocked,
  onBack,
  onSemesterChange,
  onChangeCombination,
  onSelectSubject,
  onTakeExam,
  onOpenMapPointing,
}) => {
  const t = getAppStrings(language);
  const [confirmingUnlock, setConfirmingUnlock] = useState(false);
  const fullPool = getSubjectsFor(level, stream);
  const subjects =
    selectedSubjectNames && selectedSubjectNames.length > 0
      ? fullPool.filter((s) => selectedSubjectNames.includes(s.name))
      : fullPool;

  const displayedSubjects = subjects.length > 0 ? subjects : fullPool;
  const semesters = getSemestersForLevel(level);
  const activeSemester =
    selectedSemester && semesters.includes(selectedSemester as typeof semesters[number])
      ? selectedSemester
      : getDefaultSemesterForLevel(level);
  const subtitle = stream && stream !== 'None' ? `${level} · ${stream}` : level;
  const isHigherSecondary = level === 'Class 11' || level === 'Class 12';
  const showMapIntegration = level !== 'JEE' && level !== 'NEET' && Boolean(onOpenMapPointing);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.nav.back}</span>
        </button>

        {isHigherSecondary && (isCombinationLocked || onChangeCombination) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {isCombinationLocked && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.subjects.locked}</span>
              </span>
            )}
            {onChangeCombination && !confirmingUnlock && (
              <button
                type="button"
                onClick={() => setConfirmingUnlock(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 hover:text-[#1D4ED8] hover:border-[#1D4ED8]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.subjects.changeCombo}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {confirmingUnlock && onChangeCombination && (
        <div
          role="region"
          aria-label="Confirm unlock combination"
          className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-sm text-amber-900">
            {t.subjects.unlockPrompt(level)}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingUnlock(false)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-amber-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              {t.subjects.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingUnlock(false);
                onChangeCombination();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>{t.subjects.unlockChange}</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#1D4ED8]">
            {subtitle}
            {activeSemester ? ` · ${t.subjects.semester} ${activeSemester.replace(/\D+/g, '')}` : ''}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
            {t.subjects.yourSubjects}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {t.subjects.subtitle}
          </p>
        </div>

        {semesters.length > 0 && onSemesterChange && (
          <div
            role="tablist"
            aria-label="Select semester"
            className="inline-grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl shrink-0 w-full sm:w-auto"
          >
            {semesters.map((sem) => {
              const isSelected = activeSemester === sem;
              const isMcq = sem === 'Semester 1' || sem === 'Semester 3';
              const semNum = sem.replace(/\D+/g, '');
              return (
                <button
                  key={sem}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => onSemesterChange(sem)}
                  className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-white text-[#1D4ED8] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.subjects.semester} {semNum} · {isMcq ? t.subjects.mcq : t.subjects.descriptive}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedSubjects.map((subject) => {
          const isGeo = isGeographySubject(subject.name);
          const isHist = isHistorySubject(subject.name);
          const hasMap = showMapIntegration && (isGeo || isHist);
          const mapSubject: 'Geography' | 'History' = isHist ? 'History' : 'Geography';
          const displayName = getLocalizedSubjectName(subject.name, language);
          const displaySubtitle = getLocalizedSubjectSubtitle(subject.name, subject.subtitle, language);
          const displayCategory = getLocalizedCategory(subject.category, language);

          return (
            <div
              key={subject.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{displayCategory}</p>
                <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                  {displayName}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{displaySubtitle}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(subject.name)}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{t.subjects.askDoubt}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTakeExam(subject.name)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>{t.subjects.takeExam}</span>
                  </button>
                </div>

                {hasMap && onOpenMapPointing && (
                  <button
                    type="button"
                    onClick={() => onOpenMapPointing(mapSubject)}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-xs sm:text-sm font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Map className="w-4 h-4 shrink-0" />
                    <span>{t.subjects.mapPointing}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
