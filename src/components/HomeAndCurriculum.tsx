import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, FileCheck2, Lock, Unlock } from 'lucide-react';
import {
  getDefaultCombinationForStream,
  getSubjectsFor,
  SCHOOL_CLASS_5_10,
  STREAMS,
  TRACK_IMAGES,
} from '../data/curriculum';
import { getDefaultSemesterForLevel, getSemestersForLevel } from '../data/syllabus';
import { AcademicLevel, StreamType, UserProfile } from '../types';

interface HomeViewProps {
  profile: UserProfile;
  onSelectLevel: (level: AcademicLevel) => void;
  onOpenMyTrack: () => void;
  onOpenHistory: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  profile,
  onSelectLevel,
  onOpenMyTrack,
  onOpenHistory,
}) => {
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
            <p className="text-sm font-medium text-slate-500">
              {trackLabel} · {profile.schoolName}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Welcome back, {profile.nickname}
            </h1>
            <p className="mt-3 text-base text-slate-600 leading-relaxed max-w-xl">
              Pick a subject to ask any question with step-by-step voice explanation, or start a fresh practice exam to test your understanding.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenMyTrack}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Open {profile.academicLevel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View study history</span>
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

      {/* Curriculum Tracks */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Browse by class &amp; exam
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Switch freely between school classes, higher secondary streams with custom subject combinations, JEE, and NEET.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Class 1 to 10 */}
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
                <p className="text-xs font-medium text-slate-500">WBBSE Syllabus · Text &amp; Grammar</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                  Class 5 to 10 (Madhyamik)
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  বাংলা, English, Mathematics, Physical Science, Life Science, History, and Geography.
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
                  Explore
                </button>
              </div>
            </div>
          </article>

          {/* Class 11 & 12 Streams */}
          <article className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">WBCHSE Semester 1–4 · One-time combination</p>
              <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                Class 11 &amp; 12
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Select Pure Science, Bio Science, Commerce, or Arts, then lock your subject combination including বাংলা &amp; English.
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
                    <div className="text-xs text-slate-500">Arts · Pure Science · Bio Science · Commerce</div>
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
                    <div className="text-xs text-slate-500">Board exam preparation with one-time subject combination</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </div>

            <div className="mt-5 text-xs text-slate-500">
              Includes step-by-step derivations and fresh 7-question mock tests.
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
                <p className="text-xs font-medium text-slate-500">Engineering Entrance · 3 subjects</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">JEE Preparation</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Physics, Chemistry, and Mathematics problem solving with conceptual step narration and practice tests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLevel('JEE')}
                className="mt-5 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Open JEE subjects</span>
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
                <p className="text-xs font-medium text-slate-500">Medical Entrance · 3 subjects</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">NEET Preparation</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Physics, Chemistry, and Biology doubt solving built for conceptual clarity and rapid revision.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectLevel('NEET')}
                className="mt-5 min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Open NEET subjects</span>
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
  onBack: () => void;
  onSelectStream: (stream: Exclude<StreamType, 'None'>) => void;
}

export const StreamSelectView: React.FC<StreamSelectViewProps> = ({
  level,
  onBack,
  onSelectStream,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      </div>

      <div>
        <p className="text-sm font-medium text-[#1D4ED8]">{level}</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Choose your category
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-xl">
          First pick your stream category, then choose your exact subject combination once. After saving, your combination is locked.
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
              <span>Select subjects</span>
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
  initialSelected: string[] | null;
  onBack: () => void;
  onConfirm: (selectedNames: string[]) => void;
}

export const SubjectCombinationView: React.FC<SubjectCombinationViewProps> = ({
  level,
  stream,
  initialSelected,
  onBack,
  onConfirm,
}) => {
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
          <span>Back</span>
        </button>

        <span className="text-sm font-medium text-slate-600 tabular-nums">
          {selected.length} selected
        </span>
      </div>

      <div>
        <p className="text-sm font-medium text-[#1D4ED8]">
          {level} · {stream}
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">
          Choose your subject combination
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Tick only the subjects you are studying. Your combination is saved and locked for quick access — and you can unlock and change it anytime.
        </p>
      </div>

      {languages.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Languages</h2>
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
                    <div className="font-semibold text-base text-slate-900">{subject.name}</div>
                    <div className="mt-0.5 text-xs text-slate-600 leading-snug">{subject.subtitle}</div>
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
        <h2 className="font-display text-lg font-bold text-slate-900">Core &amp; Elective Subjects</h2>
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
                  <div className="font-semibold text-base text-slate-900">{subject.name}</div>
                  <div className="mt-0.5 text-xs text-slate-600 leading-snug">{subject.subtitle}</div>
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
          Select all subjects
        </button>

        <button
          type="button"
          disabled={selected.length === 0}
          onClick={handleConfirm}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-45 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>Confirm &amp; lock subjects ({selected.length})</span>
        </button>
      </div>
    </div>
  );
};

interface SubjectListViewProps {
  level: AcademicLevel;
  stream: StreamType;
  selectedSemester?: string | null;
  selectedSubjectNames?: string[] | null;
  isCombinationLocked?: boolean;
  onBack: () => void;
  onSemesterChange?: (semester: string) => void;
  onChangeCombination?: () => void;
  onSelectSubject: (subjectName: string) => void;
  onTakeExam: (subjectName: string) => void;
}

export const SubjectListView: React.FC<SubjectListViewProps> = ({
  level,
  stream,
  selectedSemester,
  selectedSubjectNames,
  isCombinationLocked,
  onBack,
  onSemesterChange,
  onChangeCombination,
  onSelectSubject,
  onTakeExam,
}) => {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {isHigherSecondary && (isCombinationLocked || onChangeCombination) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {isCombinationLocked && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Combination locked</span>
              </span>
            )}
            {onChangeCombination && !confirmingUnlock && (
              <button
                type="button"
                onClick={() => setConfirmingUnlock(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 hover:text-[#1D4ED8] hover:border-[#1D4ED8]/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Change combination</span>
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
            Unlock your {level} combination to change your stream or selected subjects?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingUnlock(false)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-amber-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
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
              <span>Unlock &amp; change</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#1D4ED8]">
            {subtitle}
            {activeSemester ? ` · ${activeSemester}` : ''}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Your Subjects</h1>
          <p className="mt-2 text-sm text-slate-600">
            Open a subject to view its syllabus and ask doubts with voice explanations, or take a fresh practice exam.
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
                  {sem} · {isMcq ? 'MCQ' : 'Descriptive'}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayedSubjects.map((subject) => (
          <div
            key={subject.id}
            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{subject.category}</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {subject.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{subject.subtitle}</p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectSubject(subject.name)}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ask doubt</span>
              </button>
              <button
                type="button"
                onClick={() => onTakeExam(subject.name)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Take Exam</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
