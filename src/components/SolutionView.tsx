import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Video,
  Volume2,
} from 'lucide-react';
import {
  detectLanguageCodeFromText,
  getLanguageByCode,
  isBengaliSubject,
  isEnglishSubject,
  isVideoPlayerEligibleSubject,
} from '../data/curriculum';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import { getAppStrings } from '../lib/i18n';
import {
  pauseActiveSpeech,
  resumeActiveSpeech,
  speakStepsQueued,
  stopAllSpeech,
} from '../lib/speech';
import { SolutionVideoPlayer } from './SolutionVideoPlayer';

interface SolutionPayload {
  question: string;
  subject: string;
  academicLevel: string;
  stream: string;
  language: string;
  onlySolution: string;
  steps: string[];
}

interface SolutionViewProps {
  solution: SolutionPayload | null;
  loading: boolean;
  error: string | null;
  savedNotice: boolean;
  onBack: () => void;
  onRetry: () => void;
  onTakeExam?: () => void;
  onActivity?: (action: 'play_video' | 'play_voice', details?: string) => void;
}

export const SolutionView: React.FC<SolutionViewProps> = ({
  solution,
  loading,
  error,
  savedNotice,
  onBack,
  onRetry,
  onTakeExam,
  onActivity,
}) => {
  const [activeTab, setActiveTab] = useState<'only' | 'steps'>('only');
  const [visibleCount, setVisibleCount] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [activeStepProgress, setActiveStepProgress] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [listShowAll, setListShowAll] = useState(false);

  const runTokenRef = useRef(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const currentIdxRef = useRef(0);

  const effectiveLangCode = solution
    ? isBengaliSubject(solution.subject)
      ? 'bn'
      : isEnglishSubject(solution.subject)
        ? 'en'
        : detectLanguageCodeFromText(
            `${solution.onlySolution} ${solution.steps[0] || ''}`,
            solution.language,
          )
    : 'en';
  const langInfo = getLanguageByCode(effectiveLangCode);
  const t = getAppStrings(effectiveLangCode).solution;
  const displaySubject = solution ? getLocalizedSubjectName(solution.subject, effectiveLangCode) : '';
  const showVideoEligible = Boolean(
    solution && solution.steps.length > 0 && isVideoPlayerEligibleSubject(solution.subject),
  );
  const showVideoButtonLabel =
    effectiveLangCode === 'bn'
      ? 'ভিডিও ব্যাখ্যা চালু করুন'
      : effectiveLangCode === 'hi'
        ? 'वीडियो व्याख्या चालू करें'
        : 'Show Video Explanation';

  const clearTimer = () => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const stopNarration = useCallback(() => {
    runTokenRef.current += 1;
    clearTimer();
    stopAllSpeech();
    setIsPlaying(false);
    setIsPaused(false);
    setIsBuffering(false);
    setActiveStepProgress(null);
  }, []);

  useEffect(() => {
    return () => {
      stopNarration();
    };
  }, [stopNarration]);

  useEffect(() => {
    stopNarration();
    setVisibleCount(0);
    setActiveLineIdx(-1);
    setHasFinished(false);
    setAudioNotice(null);
    setVideoEnabled(true);
    setListShowAll(false);
    currentIdxRef.current = 0;
  }, [solution?.question, solution?.onlySolution, solution?.subject, langInfo.speechLang, stopNarration]);

  const startTimedReadingFallback = useCallback(
    (startIndex: number, token: number) => {
      if (!solution) return;
      const steps = solution.steps;
      setAudioNotice('Timed reading mode (voice unavailable on this device).');

      const stepForward = (idx: number) => {
        if (runTokenRef.current !== token) return;
        if (idx >= steps.length) {
          setIsPlaying(false);
          setIsPaused(false);
          setHasFinished(true);
          setActiveLineIdx(-1);
          setVisibleCount(steps.length);
          return;
        }
        currentIdxRef.current = idx;
        setActiveLineIdx(idx);
        setVisibleCount((prev) => Math.max(prev, idx + 1));
        const delay = Math.max(2200, Math.min(5500, steps[idx].length * 55));
        fallbackTimerRef.current = window.setTimeout(() => stepForward(idx + 1), delay);
      };

      stepForward(startIndex);
    },
    [solution],
  );

  const playFromLine = useCallback(
    (startIndex: number) => {
      if (!solution || solution.steps.length === 0) return;
      clearTimer();
      runTokenRef.current += 1;
      const token = runTokenRef.current;

      setIsPlaying(true);
      setIsPaused(false);
      setHasFinished(false);
      setAudioNotice(null);
      currentIdxRef.current = startIndex;
      setActiveLineIdx(startIndex);
      setVisibleCount((prev) => Math.max(prev, startIndex + 1));

      // Plays the entire answer seamlessly with sweet, realistic human-like neural voice (Zephyr)
      const started = speakStepsQueued(solution.steps, startIndex, langInfo.speechLang, solution.subject, {
        onStepStart: (stepIdx) => {
          if (runTokenRef.current !== token) return;
          currentIdxRef.current = stepIdx;
          setActiveLineIdx(stepIdx);
          setActiveStepProgress(0);
          setVisibleCount((prev) => Math.max(prev, stepIdx + 1));
        },
        onStepProgress: (stepIdx, progress) => {
          if (runTokenRef.current !== token) return;
          if (stepIdx === currentIdxRef.current) {
            setActiveStepProgress(progress);
          }
        },
        onBufferingChange: (buffering) => {
          if (runTokenRef.current !== token) return;
          setIsBuffering(buffering);
        },
        onNotice: (message) => {
          if (runTokenRef.current !== token) return;
          setAudioNotice(message);
        },
        onComplete: () => {
          if (runTokenRef.current !== token) return;
          setIsPlaying(false);
          setIsPaused(false);
          setIsBuffering(false);
          setHasFinished(true);
          setActiveLineIdx(-1);
          setActiveStepProgress(null);
          setVisibleCount(solution.steps.length);
        },
        onError: () => {
          if (runTokenRef.current !== token) return;
          setIsBuffering(false);
          startTimedReadingFallback(currentIdxRef.current, token);
        },
      });

      if (!started) {
        startTimedReadingFallback(startIndex, token);
      }
    },
    [solution, langInfo.speechLang, startTimedReadingFallback],
  );

  const handlePause = () => {
    clearTimer();
    const paused = pauseActiveSpeech();
    if (!paused) {
      stopAllSpeech();
    }
    setIsPaused(true);
    setIsPlaying(false);
    setIsBuffering(false);
  };

  const handlePlayOrResume = () => {
    if (!solution) return;
    if (activeTab !== 'steps') {
      setActiveTab('steps');
    }

    if (isPaused && resumeActiveSpeech()) {
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    if (isPaused) {
      playFromLine(currentIdxRef.current);
      return;
    }

    if (hasFinished || visibleCount >= solution.steps.length) {
      playFromLine(0);
      return;
    }

    playFromLine(visibleCount > 0 ? currentIdxRef.current : 0);
  };

  const handleReplay = () => {
    if (!solution) return;
    setVisibleCount(0);
    setActiveLineIdx(-1);
    setHasFinished(false);
    setListShowAll(false);
    currentIdxRef.current = 0;
    setActiveTab('steps');
    playFromLine(0);
  };

  const handleTabSwitch = (nextTab: 'only' | 'steps') => {
    setActiveTab(nextTab);
    if (nextTab === 'only') {
      stopNarration();
    } else if (solution && visibleCount === 0 && !isPlaying) {
      playFromLine(0);
    }
  };

  const handleBackClick = () => {
    stopNarration();
    onBack();
  };

  const contextLabel =
    solution && solution.stream && solution.stream !== 'None'
      ? `${solution.academicLevel} · ${solution.stream}`
      : solution?.academicLevel || '';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBackClick}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.back}</span>
        </button>

        {onTakeExam && solution && !loading && (
          <button
            type="button"
            onClick={() => {
              stopNarration();
              onTakeExam();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>{t.takeExam}</span>
          </button>
        )}
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8] mx-auto" />
          <h1 className="mt-4 font-display text-xl font-bold text-slate-900">
            {t.preparingTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {t.preparingDesc}
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">{t.errorTitle}</h1>
          <p className="mt-2 text-sm text-red-700 max-w-md mx-auto">{error}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              {t.tryAgain}
            </button>
            <button
              type="button"
              onClick={handleBackClick}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {t.goBack}
            </button>
          </div>
        </div>
      )}

      {!loading && !error && solution && (
        <div className="space-y-5">
          {/* Question Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <span>
                {displaySubject} · {contextLabel} · {langInfo.nativeLabel}
              </span>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.savedNotice}</span>
                </span>
              )}
            </div>
            <h1
              dir={langInfo.dir || 'ltr'}
              className="mt-2 font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
            >
              {solution.question}
            </h1>
          </section>

          {/* Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Solution sections"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl"
          >
            <button
              role="tab"
              aria-selected={activeTab === 'only'}
              type="button"
              onClick={() => handleTabSwitch('only')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                activeTab === 'only'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.onlySolution}
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'steps'}
              type="button"
              onClick={() => handleTabSwitch('steps')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                activeTab === 'steps'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.stepByStep}
            </button>
          </div>

          {/* Part 1: Only Solution */}
          {activeTab === 'only' && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
              <p className="text-xs font-medium text-[#1D4ED8]">{t.finalAnswer}</p>
              <p
                dir={langInfo.dir || 'ltr'}
                className="mt-3 text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap"
              >
                {solution.onlySolution}
              </p>

              <div className="mt-7 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm text-slate-600">
                  {t.wantToHear}
                </span>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('steps')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{t.playExplanation}</span>
                </button>
              </div>
            </section>
          )}

          {/* Part 2: Video Lesson (practical subjects only) + Step-by-Step Voice Explanation */}
          {activeTab === 'steps' && (
            <div className="space-y-5">
              {showVideoEligible && videoEnabled && (
                <SolutionVideoPlayer
                  question={solution.question}
                  subject={solution.subject}
                  steps={solution.steps}
                  languageCode={effectiveLangCode}
                  languageNativeLabel={langInfo.nativeLabel}
                  dir={langInfo.dir || 'ltr'}
                  activeLineIdx={activeLineIdx}
                  stepProgressOverride={activeStepProgress}
                  visibleCount={visibleCount}
                  isPlaying={isPlaying}
                  isPaused={isPaused}
                  isBuffering={isBuffering}
                  hasFinished={hasFinished}
                  audioNotice={audioNotice}
                  onPlay={() => {
                    onActivity?.('play_video', solution.question.slice(0, 140));
                    handlePlayOrResume();
                  }}
                  onPause={handlePause}
                  onReplay={() => {
                    onActivity?.('play_video', `Replay: ${solution.question.slice(0, 130)}`);
                    handleReplay();
                  }}
                  onJumpToLine={(idx) => playFromLine(idx)}
                  onCloseVideo={() => setVideoEnabled(false)}
                />
              )}

              {showVideoEligible && !videoEnabled && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setVideoEnabled(true)}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Video className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{showVideoButtonLabel}</span>
                  </button>
                </div>
              )}

              <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-[#1D4ED8]">
                      {t.voiceHeading(langInfo.nativeLabel)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {isBuffering
                        ? t.buffering
                        : hasFinished
                          ? t.completed(solution.steps.length)
                          : t.lineOf(Math.min(Math.max(1, visibleCount), solution.steps.length), solution.steps.length)}
                      {audioNotice ? ` · ${audioNotice}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isPlaying ? (
                      <button
                        type="button"
                        onClick={handlePause}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isBuffering ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Pause className="w-4 h-4" />
                        )}
                        <span>{t.pause}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onActivity?.('play_voice', solution.question.slice(0, 140));
                          handlePlayOrResume();
                        }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-4 h-4" />
                        <span>{isPaused ? t.resume : t.play}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleReplay}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{t.replay}</span>
                    </button>
                  </div>
                </div>

                <ol dir={langInfo.dir || 'ltr'} className="space-y-3">
                  {solution.steps
                    .slice(0, listShowAll ? solution.steps.length : Math.max(visibleCount, 1))
                    .map((line, idx) => {
                      const isCurrent = idx === activeLineIdx && isPlaying;
                      return (
                        <li
                          key={idx}
                          className={`animate-line-reveal flex items-start gap-3.5 p-4 rounded-xl border transition-colors ${
                            isCurrent
                              ? 'bg-[#EFF6FF] border-[#1D4ED8]/40 text-slate-900'
                              : 'bg-slate-50/70 border-slate-200/80 text-slate-800'
                          }`}
                        >
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums mt-0.5 shrink-0 ${
                              isCurrent ? 'text-[#1D4ED8]' : 'text-slate-400'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <p className="text-[15px] leading-relaxed flex-1">{line}</p>
                        </li>
                      );
                    })}
                </ol>

                {!listShowAll && visibleCount < solution.steps.length && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        // Only expand the reading list below — never dump all lines onto the video screen
                        setListShowAll(true);
                      }}
                      className="text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                    >
                      {t.showAllLines}
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
