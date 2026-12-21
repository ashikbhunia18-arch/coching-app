import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Eye,
  Lightbulb,
  MapPin,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  checkMapTapCorrect,
  generateRandomExamSet,
  getMapTitleBn,
  getPracticeLocations,
  MAP_CLASSES,
  MapClassLevel,
  MapLocation,
  MapSubject,
  SYMBOL_TOOLBAR_ITEMS,
  SymbolCategory,
} from '../../data/mapPointingData';
import { getAppStrings } from '../../lib/i18n';
import { stopAllSpeech } from '../../lib/speech';
import { AcademicLevel } from '../../types';
import { ExamOutlineMap, MapMarkerItem } from './ExamOutlineMap';
import { SymbolGuide } from './SymbolGuide';

interface MapPointingViewProps {
  defaultLevel?: AcademicLevel;
  defaultSubject?: MapSubject;
  language?: string;
  onBack: () => void;
}

type MapMode = 'select' | 'guide' | 'practice' | 'exam';

interface PracticeAttempt {
  coords: [number, number];
  symbol: SymbolCategory;
  locationCorrect: boolean;
  symbolCorrect: boolean;
  isFullyCorrect: boolean;
}

interface ExamAnswer {
  coords: [number, number];
  symbol: SymbolCategory;
}

function normalizeMapClass(level?: AcademicLevel): MapClassLevel {
  if (level && (MAP_CLASSES as string[]).includes(level)) {
    return level as MapClassLevel;
  }
  return 'Class 10';
}

function getSymbolLabel(category: SymbolCategory, lang: string): string {
  const item = SYMBOL_TOOLBAR_ITEMS.find((s) => s.id === category);
  if (!item) return category;
  return lang === 'en' ? item.labelEn : item.labelBn;
}

export const MapPointingView: React.FC<MapPointingViewProps> = ({
  defaultLevel,
  defaultSubject = 'Geography',
  language = 'bn',
  onBack,
}) => {
  const uiLang = language === 'hi' ? 'hi' : language === 'en' ? 'en' : 'bn';
  const t = getAppStrings(uiLang);

  const [selectedClass, setSelectedClass] = useState<MapClassLevel>(() =>
    normalizeMapClass(defaultLevel),
  );
  const [subject, setSubject] = useState<MapSubject>(defaultSubject);
  // Start on the Mode Selection screen so the user picks Video Guide, Practice, or 10-Marks Exam first!
  const [activeMode, setActiveMode] = useState<MapMode>('select');

  // Practice mode state
  const practiceList = useMemo(
    () => getPracticeLocations(selectedClass, subject),
    [selectedClass, subject],
  );
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [selectedSymbol, setSelectedSymbol] = useState<SymbolCategory>('point');
  const [showHint, setShowHint] = useState(false);
  const [attempt, setAttempt] = useState<PracticeAttempt | null>(null);
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>({});

  // Exam mode state
  const [examQuestions, setExamQuestions] = useState<MapLocation[]>(() =>
    generateRandomExamSet(normalizeMapClass(defaultLevel), defaultSubject, 10),
  );
  const [examIdx, setExamIdx] = useState(0);
  const [examSymbol, setExamSymbol] = useState<SymbolCategory>('point');
  const [examAnswers, setExamAnswers] = useState<Record<string, ExamAnswer>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);

  const safePracticeIdx = practiceIdx < practiceList.length ? practiceIdx : 0;
  const currentPractice = practiceList[safePracticeIdx];

  const switchMode = (nextMode: MapMode) => {
    stopAllSpeech();
    if (nextMode === 'exam' && !examSubmitted && Object.keys(examAnswers).length === 0) {
      const fresh = generateRandomExamSet(selectedClass, subject, 10);
      setExamQuestions(fresh);
      setExamIdx(0);
      setExamSymbol('point');
    }
    setActiveMode(nextMode);
  };

  const resetPracticeForChange = (nextList: MapLocation[]) => {
    setPracticeIdx(0);
    setAttempt(null);
    setShowHint(false);
    setSelectedSymbol(nextList[0]?.symbolCategory ?? 'point');
  };

  const handleClassChange = (cls: MapClassLevel) => {
    stopAllSpeech();
    setSelectedClass(cls);
    const nextPractice = getPracticeLocations(cls, subject);
    resetPracticeForChange(nextPractice);
    const freshExam = generateRandomExamSet(cls, subject, 10);
    setExamQuestions(freshExam);
    setExamIdx(0);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamSymbol(freshExam[0]?.symbolCategory ?? 'point');
  };

  const handleSubjectChange = (nextSubject: MapSubject) => {
    stopAllSpeech();
    setSubject(nextSubject);
    const nextPractice = getPracticeLocations(selectedClass, nextSubject);
    resetPracticeForChange(nextPractice);
    const freshExam = generateRandomExamSet(selectedClass, nextSubject, 10);
    setExamQuestions(freshExam);
    setExamIdx(0);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamSymbol(freshExam[0]?.symbolCategory ?? 'point');
  };

  const handlePracticeTap = (coords: [number, number]) => {
    if (!currentPractice) return;
    const locationCorrect = checkMapTapCorrect(coords, currentPractice);
    const symbolCorrect = selectedSymbol === currentPractice.symbolCategory;
    const isFullyCorrect = locationCorrect && symbolCorrect;

    setAttempt({
      coords,
      symbol: selectedSymbol,
      locationCorrect,
      symbolCorrect,
      isFullyCorrect,
    });

    if (isFullyCorrect) {
      setMasteredIds((prev) => ({ ...prev, [currentPractice.id]: true }));
    }
  };

  const jumpToPractice = (idx: number) => {
    const safeIdx = ((idx % practiceList.length) + practiceList.length) % practiceList.length;
    setPracticeIdx(safeIdx);
    setAttempt(null);
    setShowHint(false);
  };

  const handleStartNewExam = () => {
    stopAllSpeech();
    const fresh = generateRandomExamSet(selectedClass, subject, 10);
    setExamQuestions(fresh);
    setExamIdx(0);
    setExamAnswers({});
    setExamSubmitted(false);
    setExamSymbol('point');
    setActiveMode('exam');
  };

  const currentExamQ = examQuestions[examIdx];

  const handleExamTap = (coords: [number, number]) => {
    if (examSubmitted || !currentExamQ) return;
    setExamAnswers((prev) => ({
      ...prev,
      [currentExamQ.id]: { coords, symbol: examSymbol },
    }));
  };

  const handleExamSymbolPick = (cat: SymbolCategory) => {
    setExamSymbol(cat);
    if (!examSubmitted && currentExamQ && examAnswers[currentExamQ.id]) {
      setExamAnswers((prev) => ({
        ...prev,
        [currentExamQ.id]: { ...prev[currentExamQ.id], symbol: cat },
      }));
    }
  };

  const practiceMarkers: MapMarkerItem[] = useMemo(() => {
    if (!currentPractice || !attempt) return [];
    return [
      {
        id: `prac_${currentPractice.id}`,
        location: currentPractice,
        status: attempt.isFullyCorrect ? 'correct' : 'incorrect',
        userCoords: attempt.locationCorrect ? null : attempt.coords,
        showLabel: true,
      },
    ];
  }, [currentPractice, attempt]);

  const examEvaluations = useMemo(() => {
    return examQuestions.map((q, index) => {
      const ans = examAnswers[q.id];
      const locationCorrect = ans ? checkMapTapCorrect(ans.coords, q) : false;
      const symbolCorrect = ans ? ans.symbol === q.symbolCategory : false;
      const isCorrect = locationCorrect && symbolCorrect;
      return {
        index: index + 1,
        question: q,
        answer: ans || null,
        locationCorrect,
        symbolCorrect,
        isCorrect,
      };
    });
  }, [examQuestions, examAnswers]);

  const examScore = useMemo(
    () => examEvaluations.filter((e) => e.isCorrect).length,
    [examEvaluations],
  );

  const answeredCount = Object.keys(examAnswers).length;
  const combinedMapType = examQuestions[0]?.mapType ?? 'india';

  const combinedAnswerMarkers: MapMarkerItem[] = useMemo(() => {
    return examEvaluations.map((ev) => ({
      id: `exam_ans_${ev.question.id}`,
      location: ev.question,
      status: ev.isCorrect ? 'correct' : 'incorrect',
      number: ev.index,
      userCoords: !ev.locationCorrect && ev.answer ? ev.answer.coords : null,
      showLabel: true,
    }));
  }, [examEvaluations]);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            if (activeMode !== 'select') {
              setActiveMode('select');
            } else {
              onBack();
            }
          }}
          className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{activeMode !== 'select' ? t.map.changeMode : t.nav.back}</span>
        </button>

        <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-xl">
          <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
          <span>
            {getMapTitleBn(
              activeMode === 'exam' ? combinedMapType : currentPractice?.mapType ?? 'india',
            )}
          </span>
        </div>
      </div>

      {/* Header with Class & Subject selector */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8] uppercase tracking-wide">
              WBBSE / WBCHSE · Class 5–12
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.map.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.map.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="map-class-select" className="sr-only">
              Select class
            </label>
            <select
              id="map-class-select"
              value={selectedClass}
              onChange={(e) => handleClassChange(e.target.value as MapClassLevel)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] cursor-pointer"
            >
              {MAP_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>

            <div className="inline-grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => handleSubjectChange('Geography')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  subject === 'Geography'
                    ? 'bg-white text-[#1D4ED8] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.map.geoLabel}
              </button>
              <button
                type="button"
                onClick={() => handleSubjectChange('History')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  subject === 'History'
                    ? 'bg-white text-[#1D4ED8] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.map.histLabel}
              </button>
            </div>
          </div>
        </div>

        {/* Mode Switch Tabs when inside a mode */}
        {activeMode !== 'select' && (
          <div
            role="tablist"
            aria-label="Map pointing sections"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-100"
          >
            <button
              role="tab"
              aria-selected={activeMode === 'guide'}
              type="button"
              onClick={() => switchMode('guide')}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeMode === 'guide'
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" />
              <span>{t.map.mode1Title}</span>
            </button>

            <button
              role="tab"
              aria-selected={activeMode === 'practice'}
              type="button"
              onClick={() => switchMode('practice')}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeMode === 'practice'
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{t.map.mode2Title}</span>
            </button>

            <button
              role="tab"
              aria-selected={activeMode === 'exam'}
              type="button"
              onClick={() => switchMode('exam')}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeMode === 'exam'
                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span>{t.map.mode3Title}</span>
            </button>
          </div>
        )}
      </section>

      {/* STEP 0: MODE SELECTION SCREEN (Always shown FIRST so user chooses!) */}
      {activeMode === 'select' && (
        <section className="space-y-4">
          <div className="px-1">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.map.chooseModeTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.map.chooseModeDesc}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Option 1: Voiced Symbol Video */}
            <button
              type="button"
              onClick={() => switchMode('guide')}
              className="bg-white border-2 border-[#BFDBFE] hover:border-[#1D4ED8] rounded-2xl p-6 text-left flex flex-col justify-between transition-all cursor-pointer group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center mb-4">
                  <BookOpenCheck className="w-6 h-6" />
                </div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full mb-2">
                  {uiLang === 'en' ? 'Start Here' : uiLang === 'hi' ? 'यहाँ से शुरू करें' : 'প্রথমে দেখো'}
                </span>
                <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                  {t.map.mode1Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.map.mode1Desc}</p>
              </div>
              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8]">
                <span>{t.map.mode1Cta}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            {/* Option 2: Practice Mode */}
            <button
              type="button"
              onClick={() => switchMode('practice')}
              className="bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl p-6 text-left flex flex-col justify-between transition-all cursor-pointer group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <MapPin className="w-6 h-6" />
                </div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full mb-2">
                  {practiceList.length}{' '}
                  {uiLang === 'en' ? 'Locations' : uiLang === 'hi' ? 'स्थान' : 'টি স্থান'}
                </span>
                <h3 className="font-display text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  {t.map.mode2Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.map.mode2Desc}</p>
              </div>
              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <span>{t.map.mode2Cta}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>

            {/* Option 3: 10-Marks Exam */}
            <button
              type="button"
              onClick={handleStartNewExam}
              className="bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-6 text-left flex flex-col justify-between transition-all cursor-pointer group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center mb-4">
                  <Trophy className="w-6 h-6" />
                </div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full mb-2">
                  {uiLang === 'en' ? '10 Marks · Random' : uiLang === 'hi' ? '10 अंक · रैंडम' : '১০ নম্বর · র‍্যান্ডম'}
                </span>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {t.map.mode3Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t.map.mode3Desc}</p>
              </div>
              <div className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <span>{t.map.mode3Cta}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </section>
      )}

      {/* SECTION 1: VOICED ANIMATED VIDEO & SYMBOL GUIDE */}
      {activeMode === 'guide' && (
        <SymbolGuide
          language={uiLang}
          onGoToPractice={() => switchMode('practice')}
        />
      )}

      {/* SECTION 2: PRACTICE MODE */}
      {activeMode === 'practice' && currentPractice && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {uiLang === 'en' ? 'Locate on map' : uiLang === 'hi' ? 'मानचित्र पर दिखाएं' : 'মানচিত্রে চিহ্নিত করো'}{' '}
                  ({safePracticeIdx + 1} / {practiceList.length}) · {selectedClass} ·{' '}
                  {subject === 'Geography' ? t.map.geoLabel : t.map.histLabel}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {uiLang === 'en' ? currentPractice.nameEn : currentPractice.nameBn}
                </h2>
                {uiLang !== 'en' && (
                  <p className="text-xs font-medium text-slate-500">{currentPractice.nameEn}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>
                    {showHint
                      ? uiLang === 'en' ? 'Hide Hint' : 'ইঙ্গিত লুকাও'
                      : uiLang === 'en' ? 'Show Hint' : 'ইঙ্গিত দেখো'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rand = Math.floor(Math.random() * practiceList.length);
                    jumpToPractice(rand === safePracticeIdx ? (rand + 1) % practiceList.length : rand);
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{uiLang === 'en' ? 'Random' : 'র‍্যান্ডম'}</span>
                </button>
              </div>
            </div>

            {showHint && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900">
                <span className="font-semibold">{uiLang === 'en' ? 'Hint: ' : 'ইঙ্গিত: '}</span>
                {uiLang === 'en' ? currentPractice.hintEn : currentPractice.hintBn}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                {uiLang === 'en'
                  ? '1. Select the correct symbol below, 2. Then tap the exact location on the map:'
                  : '১. আগে নিচের সঠিক প্রতীকটি বেছে নাও, ২. তারপর মানচিত্রে ট্যাপ করো:'}
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {SYMBOL_TOOLBAR_ITEMS.map((item) => {
                  const active = selectedSymbol === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedSymbol(item.id)}
                      aria-pressed={active}
                      className={`min-h-[54px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1E3A8A] ring-1 ring-[#1D4ED8]/20'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${
                          active ? 'bg-[#1D4ED8] text-white' : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {item.glyph}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold leading-tight truncate">
                          {uiLang === 'en' ? item.labelEn : item.labelBn}
                        </div>
                        {uiLang !== 'en' && (
                          <div className="text-[11px] text-slate-500 truncate">{item.labelEn}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <ExamOutlineMap
              mapType={currentPractice.mapType}
              interactive={true}
              onMapTap={handlePracticeTap}
              pendingTap={null}
              markers={practiceMarkers}
              showGuideLines={true}
              showBaseLabels={true}
              ariaLabel={`Blank ${currentPractice.mapType} map to locate ${currentPractice.nameEn}`}
            />

            {attempt && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  attempt.isFullyCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : !attempt.symbolCorrect && attempt.locationCorrect
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  {attempt.isFullyCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        !attempt.symbolCorrect && attempt.locationCorrect
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    />
                  )}
                  <div className="space-y-1 text-sm">
                    {attempt.isFullyCorrect ? (
                      <>
                        <p className="font-bold">
                          {uiLang === 'en' ? 'Excellent! Both location and symbol are right.' : 'চমৎকার! একদম সঠিক অবস্থান ও প্রতীক।'}
                        </p>
                        <p className="text-xs sm:text-sm text-emerald-800">
                          {uiLang === 'en' ? currentPractice.hintEn : currentPractice.hintBn}
                        </p>
                      </>
                    ) : !attempt.symbolCorrect && attempt.locationCorrect ? (
                      <>
                        <p className="font-bold">
                          {uiLang === 'en' ? 'Right spot, wrong symbol!' : 'অবস্থান সঠিক হয়েছে, কিন্তু প্রতীকটি ভুল হয়েছে!'}
                        </p>
                        <p className="text-xs sm:text-sm">
                          {uiLang === 'en'
                            ? `You chose ${getSymbolLabel(attempt.symbol, uiLang)}, but ${currentPractice.nameEn} uses ${getSymbolLabel(currentPractice.symbolCategory, uiLang)}.`
                            : `তুমি বেছে নিয়েছো ${getSymbolLabel(attempt.symbol, uiLang)}, কিন্তু ${currentPractice.nameBn}-এর জন্য সঠিক প্রতীক হলো ${getSymbolLabel(currentPractice.symbolCategory, uiLang)}।`}
                        </p>
                      </>
                    ) : attempt.symbolCorrect && !attempt.locationCorrect ? (
                      <>
                        <p className="font-bold">
                          {uiLang === 'en' ? 'Right symbol, wrong location!' : 'প্রতীক সঠিক, কিন্তু অবস্থানটি ঠিক হয়নি!'}
                        </p>
                        <p className="text-xs sm:text-sm">
                          {uiLang === 'en'
                            ? `Follow the red dashed line to the exact spot. Hint: ${currentPractice.hintEn}`
                            : `লাল ড্যাশ রেখা দেখে সঠিক অবস্থানটি লক্ষ্য করো। ইঙ্গিত: ${currentPractice.hintBn}`}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-bold">
                          {uiLang === 'en' ? 'Both location and symbol need correction.' : 'অবস্থান ও প্রতীক দুটোই ভুল হয়েছে।'}
                        </p>
                        <p className="text-xs sm:text-sm">
                          {uiLang === 'en'
                            ? `Correct symbol: ${getSymbolLabel(currentPractice.symbolCategory, uiLang)}. ${currentPractice.hintEn}`
                            : `সঠিক প্রতীক হলো ${getSymbolLabel(currentPractice.symbolCategory, uiLang)}। ${currentPractice.hintBn}`}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAttempt(null)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{uiLang === 'en' ? 'Try again' : 'আবার চেষ্টা'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToPractice(safePracticeIdx + 1)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    <span>{uiLang === 'en' ? 'Next' : 'পরের স্থান'}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => jumpToPractice(safePracticeIdx - 1)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                ← {uiLang === 'en' ? 'Previous' : 'আগেরটি'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAttempt({
                    coords: currentPractice.coords,
                    symbol: currentPractice.symbolCategory,
                    locationCorrect: true,
                    symbolCorrect: true,
                    isFullyCorrect: true,
                  });
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs sm:text-sm font-medium hover:bg-slate-200 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>{uiLang === 'en' ? 'Reveal Answer' : 'সঠিক স্থান দেখাও'}</span>
              </button>
              <button
                type="button"
                onClick={() => jumpToPractice(safePracticeIdx + 1)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
              >
                {uiLang === 'en' ? 'Next' : 'পরেরটি'} →
              </button>
            </div>
          </div>

          {/* Syllabus Quick Jump List */}
          <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                {selectedClass} · {subject === 'Geography' ? t.map.geoLabel : t.map.histLabel} ({practiceList.length})
              </h3>
              <span className="text-xs font-medium text-emerald-700">
                {uiLang === 'en' ? 'Mastered' : 'সঠিক হয়েছে'}: {practiceList.filter((p) => masteredIds[p.id]).length} / {practiceList.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {practiceList.map((loc, idx) => {
                const isCurrent = idx === safePracticeIdx;
                const isDone = Boolean(masteredIds[loc.id]);
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => jumpToPractice(idx)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : isDone
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isDone && !isCurrent && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    <span>{(uiLang === 'en' ? loc.nameEn : loc.nameBn).split('(')[0].trim()}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: 10-MARKS EXAM MODE */}
      {activeMode === 'exam' && (
        <div className="space-y-5">
          {!examSubmitted && currentExamQ && (
            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs font-semibold text-[#1D4ED8]">
                    {uiLang === 'en' ? '10-Marks Exam (1 mark each) · Random Set' : '১০ নম্বরের পরীক্ষা (প্রতিটি ১ নম্বর) · র‍্যান্ডম সেট'}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                    {uiLang === 'en' ? `Q${examIdx + 1}: ${currentExamQ.nameEn}` : `প্রশ্ন ${examIdx + 1}: ${currentExamQ.nameBn}`}
                  </h2>
                  {uiLang !== 'en' && (
                    <p className="text-xs font-medium text-slate-500">{currentExamQ.nameEn}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg tabular-nums">
                    {uiLang === 'en' ? 'Answered' : 'উত্তর দিয়েছো'}: {answeredCount} / {examQuestions.length}
                  </span>
                  <button
                    type="button"
                    onClick={handleStartNewExam}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{uiLang === 'en' ? 'New Set' : 'নতুন সেট'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {examQuestions.map((q, idx) => {
                  const answered = Boolean(examAnswers[q.id]);
                  const active = idx === examIdx;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setExamIdx(idx);
                        if (examAnswers[q.id]) {
                          setExamSymbol(examAnswers[q.id].symbol);
                        }
                      }}
                      className={`w-9 h-9 rounded-lg border text-xs font-bold transition-all cursor-pointer tabular-nums ${
                        active
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : answered
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                {SYMBOL_TOOLBAR_ITEMS.map((item) => {
                  const active = examSymbol === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleExamSymbolPick(item.id)}
                      aria-pressed={active}
                      className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1E3A8A]'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                          active ? 'bg-[#1D4ED8] text-white' : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {item.glyph}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold leading-tight truncate">
                          {uiLang === 'en' ? item.labelEn : item.labelBn}
                        </div>
                        {uiLang !== 'en' && (
                          <div className="text-[11px] text-slate-500 truncate">{item.labelEn}</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <ExamOutlineMap
                mapType={currentExamQ.mapType}
                interactive={true}
                onMapTap={handleExamTap}
                pendingTap={
                  examAnswers[currentExamQ.id]
                    ? {
                        coords: examAnswers[currentExamQ.id].coords,
                        symbolCategory: examAnswers[currentExamQ.id].symbol,
                      }
                    : null
                }
                showGuideLines={true}
                showBaseLabels={true}
                ariaLabel={`Exam question ${examIdx + 1}: Locate ${currentExamQ.nameEn}`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={examIdx === 0}
                  onClick={() => {
                    const prev = Math.max(0, examIdx - 1);
                    setExamIdx(prev);
                    const ans = examAnswers[examQuestions[prev].id];
                    if (ans) setExamSymbol(ans.symbol);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
                >
                  ← {uiLang === 'en' ? 'Previous' : 'আগের প্রশ্ন'}
                </button>

                <div className="flex items-center gap-2.5">
                  {examIdx < examQuestions.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = examIdx + 1;
                        setExamIdx(next);
                        const ans = examAnswers[examQuestions[next].id];
                        if (ans) setExamSymbol(ans.symbol);
                      }}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      {uiLang === 'en' ? 'Next' : 'পরের প্রশ্ন'} →
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setExamSubmitted(true)}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] cursor-pointer"
                  >
                    {uiLang === 'en' ? 'Submit Exam' : 'জমা দাও ও ফলাফল দেখো'} ({answeredCount}/{examQuestions.length})
                  </button>
                </div>
              </div>
            </div>
          )}

          {examSubmitted && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#1D4ED8] uppercase tracking-wide">
                    {t.exam.examResult} · {selectedClass} · {subject === 'Geography' ? t.map.geoLabel : t.map.histLabel}
                  </p>
                  <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
                    {uiLang === 'en' ? `Score: ${examScore} / ${examQuestions.length}` : `তোমার নম্বর: ${examScore} / ${examQuestions.length}`}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {examScore >= 9
                      ? uiLang === 'en' ? 'Outstanding! Full-marks exam readiness.' : 'অসাধারণ প্রস্তুতি! পরীক্ষায় ১০-এ ১০ পাওয়ার মতো দক্ষতা।'
                      : examScore >= 6
                        ? uiLang === 'en' ? 'Well done! Review the red markers on the combined answer map.' : 'ভালো হয়েছে! লাল রঙের ভুল স্থানগুলো নিচের সম্মিলিত উত্তর-মানচিত্রে দেখে নাও।'
                        : uiLang === 'en' ? 'Keep practicing! Revisit the video guide and practice mode.' : 'আরও একটু অনুশীলন প্রয়োজন। ভিডিও গাইড ও প্র্যাকটিস মোডে ভুল স্থানগুলো ঝালিয়ে নাও।'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleStartNewExam}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{uiLang === 'en' ? 'Start New Random Exam' : 'নতুন র‍্যান্ডম পরীক্ষা (১০ নম্বর)'}</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {uiLang === 'en' ? 'Combined Answer Map (All 10 Locations)' : 'সম্মিলিত উত্তর মানচিত্র (Combined Answer Map)'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600">
                      {uiLang === 'en'
                        ? 'All 10 locations marked together with proper symbols and numbers.'
                        : '১০টি স্থানই সঠিক প্রতীক ও নম্বরসহ একসাথে দেখানো হলো।'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800">
                      <span className="w-3 h-3 rounded-full bg-[#15803D]" />
                      {uiLang === 'en' ? `Green = Correct (${examScore})` : `সবুজ = সঠিক (${examScore})`}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-red-800">
                      <span className="w-3 h-3 rounded-full bg-[#DC2626]" />
                      {uiLang === 'en' ? `Red = Wrong (${examQuestions.length - examScore})` : `লাল = ভুল (${examQuestions.length - examScore})`}
                    </span>
                  </div>
                </div>

                <ExamOutlineMap
                  mapType={combinedMapType}
                  markers={combinedAnswerMarkers}
                  showGuideLines={true}
                  showBaseLabels={true}
                  ariaLabel="Combined 10-marks exam answer map showing all locations color-coded green and red"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">#</th>
                        <th className="py-3 px-4">{uiLang === 'en' ? 'Location' : 'স্থানের নাম'}</th>
                        <th className="py-3 px-4">{uiLang === 'en' ? 'Your Symbol' : 'তোমার প্রতীক'}</th>
                        <th className="py-3 px-4">{uiLang === 'en' ? 'Right Symbol' : 'সঠিক প্রতীক'}</th>
                        <th className="py-3 px-4">{uiLang === 'en' ? 'Result' : 'ফলাফল'}</th>
                        <th className="py-3 px-4 text-right">{uiLang === 'en' ? 'Mark' : 'নম্বর'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {examEvaluations.map((ev) => (
                        <tr key={ev.question.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold tabular-nums text-slate-700">{ev.index}</td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">
                              {uiLang === 'en' ? ev.question.nameEn : ev.question.nameBn}
                            </div>
                            <div className="text-xs text-slate-500">
                              {uiLang === 'en' ? ev.question.hintEn : ev.question.hintBn}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            {ev.answer ? getSymbolLabel(ev.answer.symbol, uiLang) : uiLang === 'en' ? 'Skipped' : 'উত্তর দাওনি'}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium text-slate-900">
                            {getSymbolLabel(ev.question.symbolCategory, uiLang)}
                          </td>
                          <td className="py-3 px-4">
                            {ev.isCorrect ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-4 h-4" /> {uiLang === 'en' ? 'Correct' : 'সঠিক'}
                              </span>
                            ) : !ev.answer ? (
                              <span className="text-xs font-semibold text-red-700">{uiLang === 'en' ? 'Skipped' : 'বাদ গেছে'}</span>
                            ) : !ev.symbolCorrect && ev.locationCorrect ? (
                              <span className="text-xs font-semibold text-amber-700">{uiLang === 'en' ? 'Wrong symbol' : 'প্রতীক ভুল'}</span>
                            ) : !ev.locationCorrect && ev.symbolCorrect ? (
                              <span className="text-xs font-semibold text-red-700">{uiLang === 'en' ? 'Wrong spot' : 'অবস্থান ভুল'}</span>
                            ) : (
                              <span className="text-xs font-semibold text-red-700">{uiLang === 'en' ? 'Both wrong' : 'উভয়ই ভুল'}</span>
                            )}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-mono font-bold tabular-nums ${
                              ev.isCorrect ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {ev.isCorrect ? '1/1' : '0/1'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
