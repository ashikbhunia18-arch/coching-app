import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { getEffectiveLanguageCode, getLanguageByCode } from '../data/curriculum';
import {
  fetchTtsAudioUrl,
  pauseActiveSpeech,
  playAudioUrl,
  prefetchTtsLine,
  resumeActiveSpeech,
  speakLineFallback,
  stopAllSpeech,
} from '../lib/speech';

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
}

export const SolutionView: React.FC<SolutionViewProps> = ({
  solution,
  loading,
  error,
  savedNotice,
  onBack,
  onRetry,
  onTakeExam,
}) => {
  const [activeTab, setActiveTab] = useState<'only' | 'steps'>('only');
  const [visibleCount, setVisibleCount] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const runTokenRef = useRef(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const currentIdxRef = useRef(0);

  const effectiveLangCode = solution
    ? getEffectiveLanguageCode(solution.subject, solution.language)
    : 'en';
  const langInfo = getLanguageByCode(effectiveLangCode);

  const clearTimer = () => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  };

  const stopNarration = useCallback(() => {
    runTokenRef.current += 1;
    clearTimer();
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopAllSpeech();
    setIsPlaying(false);
    setIsPaused(false);
    setIsLoadingAudio(false);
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
    currentIdxRef.current = 0;
  }, [solution?.question, solution?.onlySolution, stopNarration]);

  const playFromLine = useCallback(
    (startIndex: number) => {
      if (!solution || solution.steps.length === 0) return;
      stopNarration();

      const token = runTokenRef.current;
      const steps = solution.steps;
      setIsPlaying(true);
      setIsPaused(false);
      setHasFinished(false);
      setAudioNotice(null);

      const advance = async (idx: number) => {
        if (runTokenRef.current !== token) return;
        if (idx >= steps.length) {
          setIsPlaying(false);
          setIsPaused(false);
          setIsLoadingAudio(false);
          setHasFinished(true);
          setActiveLineIdx(-1);
          setVisibleCount(steps.length);
          return;
        }

        currentIdxRef.current = idx;
        setActiveLineIdx(idx);
        setVisibleCount((prev) => Math.max(prev, idx + 1));

        const line = steps[idx];
        const nextLine = steps[idx + 1];
        const fallbackDelay = Math.max(2400, Math.min(6000, line.length * 65));

        let moved = false;
        const nextOnce = () => {
          if (moved || runTokenRef.current !== token) return;
          moved = true;
          clearTimer();
          fallbackTimerRef.current = window.setTimeout(() => {
            advance(idx + 1);
          }, 260);
        };

        // Start fetching next line in parallel so playback flows smoothly
        if (nextLine) {
          prefetchTtsLine(nextLine, langInfo.speechLang, solution.subject);
        }

        setIsLoadingAudio(true);
        const controller = new AbortController();
        abortRef.current = controller;

        try {
          const url = await fetchTtsAudioUrl(
            line,
            langInfo.speechLang,
            solution.subject,
            controller.signal,
          );
          if (runTokenRef.current !== token) return;
          setIsLoadingAudio(false);
          setAudioNotice(null);

          playAudioUrl(url, nextOnce, () => {
            if (runTokenRef.current !== token) return;
            // Audio element failed (rare autoplay block): fallback to browser TTS or timed advance
            const started = speakLineFallback(line, langInfo.speechLang, nextOnce, () => {
              if (runTokenRef.current !== token) return;
              setAudioNotice('Tap Play to enable audio playback.');
              fallbackTimerRef.current = window.setTimeout(nextOnce, fallbackDelay);
            });
            if (!started) {
              fallbackTimerRef.current = window.setTimeout(nextOnce, fallbackDelay);
            }
          });
        } catch {
          if (runTokenRef.current !== token) return;
          setIsLoadingAudio(false);
          // Fallback to browser SpeechSynthesis if server TTS is unreachable
          const started = speakLineFallback(line, langInfo.speechLang, nextOnce, () => {
            if (runTokenRef.current !== token) return;
            setAudioNotice('Timed reading mode (audio unavailable right now).');
            fallbackTimerRef.current = window.setTimeout(nextOnce, fallbackDelay);
          });
          if (!started) {
            setAudioNotice('Timed reading mode (audio unavailable right now).');
            fallbackTimerRef.current = window.setTimeout(nextOnce, fallbackDelay);
          }
        }
      };

      advance(startIndex);
    },
    [solution, langInfo.speechLang, stopNarration],
  );

  const handlePause = () => {
    clearTimer();
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    pauseActiveSpeech();
    setIsLoadingAudio(false);
    setIsPaused(true);
    setIsPlaying(false);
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
          <span>Back</span>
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
            <span>Take Exam</span>
          </button>
        )}
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8] mx-auto" />
          <h1 className="mt-4 font-display text-xl font-bold text-slate-900">
            Preparing your solution
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Writing the direct answer and line-by-line voice walkthrough...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">Could not solve question</h1>
          <p className="mt-2 text-sm text-red-700 max-w-md mx-auto">{error}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={handleBackClick}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Go back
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
                {solution.subject} · {contextLabel} · {langInfo.nativeLabel}
              </span>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Saved to Study History</span>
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
              Only Solution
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
              Step-by-Step
            </button>
          </div>

          {/* Part 1: Only Solution */}
          {activeTab === 'only' && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
              <p className="text-xs font-medium text-[#1D4ED8]">Final Answer</p>
              <p
                dir={langInfo.dir || 'ltr'}
                className="mt-3 text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap"
              >
                {solution.onlySolution}
              </p>

              <div className="mt-7 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm text-slate-600">
                  Want to hear how to solve it line by line?
                </span>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('steps')}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Play explanation</span>
                </button>
              </div>
            </section>
          )}

          {/* Part 2: Step-by-Step Voice Explanation */}
          {activeTab === 'steps' && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-[#1D4ED8]">
                    Step-by-Step Voice Explanation ({langInfo.nativeLabel})
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {isLoadingAudio
                      ? `Loading voice for line ${Math.min(Math.max(1, visibleCount), solution.steps.length)}...`
                      : hasFinished
                        ? `Completed · ${solution.steps.length} lines`
                        : `Line ${Math.min(Math.max(1, visibleCount), solution.steps.length)} of ${solution.steps.length}`}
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
                      {isLoadingAudio ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                      <span>Pause</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePlayOrResume}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" />
                      <span>{isPaused ? 'Resume' : 'Play'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleReplay}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Replay</span>
                  </button>
                </div>
              </div>

              <ol dir={langInfo.dir || 'ltr'} className="space-y-3">
                {solution.steps.slice(0, Math.max(visibleCount, 1)).map((line, idx) => {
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

              {visibleCount < solution.steps.length && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      stopNarration();
                      setVisibleCount(solution.steps.length);
                      setHasFinished(true);
                    }}
                    className="text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    Show all lines at once
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
