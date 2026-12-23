import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PointsRewardModal } from './PointsRewardModal';
import { getEffectiveLanguageCode, getLanguageByCode } from '../data/curriculum';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import {
  getDefaultSemesterForLevel,
  getSemestersForLevel,
  getSubjectSyllabus,
  serializeSyllabusContext,
} from '../data/syllabus';
import { apiUrl } from '../lib/api';
import { getAppStrings } from '../lib/i18n';
import {
  AcademicLevel,
  ExamItemReview,
  ExamResult,
  McqQuestion,
  SaqQuestion,
  StreamType,
  UserProfile,
} from '../types';

interface ExamViewProps {
  profile: UserProfile;
  level: AcademicLevel;
  stream: StreamType;
  semester?: string | null;
  subject: string;
  language: string;
  onBack: () => void;
  onSemesterChange?: (semester: string) => void;
  onOpenScore?: () => void;
  onSaveResult: (result: Omit<ExamResult, 'id' | 'createdAt' | 'createdAtIso'>) => Promise<void>;
}

export const ExamView: React.FC<ExamViewProps> = ({
  profile,
  level,
  stream,
  semester,
  subject,
  language,
  onBack,
  onSemesterChange,
  onOpenScore,
  onSaveResult,
}) => {
  const effectiveLangCode = getEffectiveLanguageCode(subject, language);
  const langInfo = getLanguageByCode(effectiveLangCode);
  const appT = getAppStrings(effectiveLangCode);
  const t = appT.exam;
  const displaySubject = getLocalizedSubjectName(subject, effectiveLangCode);
  const semesters = getSemestersForLevel(level);
  const activeSemester =
    semester && semesters.includes(semester as typeof semesters[number])
      ? semester
      : getDefaultSemesterForLevel(level);
  const syllabus = getSubjectSyllabus(level, subject, activeSemester);
  const syllabusContext = serializeSyllabusContext(syllabus);
  const contextLabel = [
    level,
    stream && stream !== 'None' ? stream : '',
    activeSemester || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mcqs, setMcqs] = useState<McqQuestion[]>([]);
  const [saqs, setSaqs] = useState<SaqQuestion[]>([]);
  const [mcqChoices, setMcqChoices] = useState<Record<string, number>>({});
  const [saqAnswers, setSaqAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    mcqScore: number;
    saqScore: number;
    totalScore: number;
    maxScore: number;
    percentage: number;
    items: ExamItemReview[];
  } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const generateExam = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setSubmittedResult(null);
    setSaveSuccess(false);
    setShowRewardModal(false);
    setMcqChoices({});
    setSaqAnswers({});

    try {
      const response = await fetch(apiUrl('/api/exam/generate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          subject,
          academicLevel: level,
          stream,
          semester: activeSemester || '',
          syllabusContext,
          languageName: langInfo.label,
          nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      });
      const rawText = await response.text();
      let data: { error?: string; mcqs?: McqQuestion[]; saqs?: SaqQuestion[] } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error(
          response.status === 404
            ? 'API route /api/exam/generate was not found (404). Please redeploy with the /api folder and vercel.json included.'
            : `Server returned an unexpected response (${response.status}). Please try again.`,
        );
      }
      if (!response.ok) {
        throw new Error(data?.error || 'Could not generate exam questions.');
      }
      if (!controller.signal.aborted) {
        setMcqs(Array.isArray(data.mcqs) ? data.mcqs : []);
        setSaqs(Array.isArray(data.saqs) ? data.saqs : []);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to generate exam right now.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [subject, level, stream, activeSemester, syllabusContext, langInfo.label]);

  useEffect(() => {
    generateExam();
    return () => {
      abortRef.current?.abort();
    };
  }, [generateExam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submittedResult) return;
    setSubmitting(true);
    setError(null);

    try {
      // Grade 5 MCQs (1 mark each)
      let mcqScore = 0;
      const mcqReviews: ExamItemReview[] = mcqs.map((q) => {
        const chosenIdx = mcqChoices[q.id];
        const isCorrect = chosenIdx === q.correctIndex;
        if (isCorrect) mcqScore += 1;
        return {
          id: q.id,
          type: 'MCQ',
          question: q.question,
          userAnswer: chosenIdx !== undefined ? q.options[chosenIdx] || t.notAnswered : t.notAnswered,
          correctAnswer: q.options[q.correctIndex] || '',
          isCorrect,
          marksEarned: isCorrect ? 1 : 0,
          marksMax: 1,
          explanation: q.explanation,
        };
      });

      // Grade 2 SAQs (skip API round-trip if student left all SAQs blank)
      const answeredSaqs = saqs.filter((q) => (saqAnswers[q.id] || '').trim().length > 0);
      let saqGrades: Array<{ id: string; score: number; feedback: string }> = [];
      if (answeredSaqs.length > 0) {
        try {
          const gradeRes = await fetch(apiUrl('/api/exam/grade-saq'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              subject,
              languageName: langInfo.label,
              submissions: answeredSaqs.map((q) => ({
                id: q.id,
                question: q.question,
                expectedAnswer: q.expectedAnswer,
                studentAnswer: (saqAnswers[q.id] || '').trim(),
              })),
            }),
          });
          if (gradeRes.ok) {
            const gradeData = await gradeRes.json();
            saqGrades = Array.isArray(gradeData.results) ? gradeData.results : [];
          }
        } catch {
          saqGrades = [];
        }
      }

      let saqScore = 0;
      const saqReviews: ExamItemReview[] = saqs.map((q) => {
        const ans = (saqAnswers[q.id] || '').trim();
        const graded = saqGrades.find((g) => g.id === q.id);
        const earned =
          ans.length === 0
            ? 0
            : graded
              ? Math.max(0, Math.min(2, Number(graded.score)))
              : 1;
        saqScore += earned;
        return {
          id: q.id,
          type: 'SAQ',
          question: q.question,
          userAnswer: ans || t.notAnswered,
          correctAnswer: q.expectedAnswer,
          isCorrect: earned >= 1.5,
          marksEarned: earned,
          marksMax: 2,
          explanation: graded?.feedback ? `${graded.feedback} ${q.explanation}` : q.explanation,
        };
      });

      const mcqTotal = mcqs.length;
      const saqTotal = saqs.length * 2;
      const maxScore = mcqTotal + saqTotal;
      const totalScore = Math.round((mcqScore + saqScore) * 10) / 10;
      const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
      const items = [...mcqReviews, ...saqReviews];

      // Show score & review immediately without waiting for database write
      setSubmittedResult({
        mcqScore,
        saqScore,
        totalScore,
        maxScore,
        percentage,
        items,
      });
      setShowRewardModal(true);
      setSubmitting(false);

      // Persist exam result in the background
      onSaveResult({
        userId: profile.uid,
        userEmail: profile.email,
        userNickname: profile.nickname,
        academicLevel: level,
        stream: stream || 'None',
        subject,
        language: effectiveLangCode,
        mcqScore,
        mcqTotal: mcqs.length,
        saqScore,
        saqTotal: saqs.length,
        totalScore,
        maxScore,
        percentage,
        items,
      })
        .then(() => setSaveSuccess(true))
        .catch(() => {
          // Non-blocking save notice
        });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade exam right now.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.back}</span>
        </button>

        {!loading && (
          <button
            type="button"
            onClick={generateExam}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.newExamSet}</span>
          </button>
        )}
      </div>

      {semesters.length > 0 && onSemesterChange && (
        <div
          role="tablist"
          aria-label="Select exam semester"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl"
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
                {appT.subjects.semester} {semNum} · {isMcq ? appT.subjects.mcq : appT.subjects.descriptive}
              </button>
            );
          })}
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <p className="text-sm font-medium text-[#1D4ED8]">
          {contextLabel} · {langInfo.nativeLabel}
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {displaySubject} {t.examSuffix}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {t.examDesc}
        </p>
        {syllabus && (
          <p className="mt-1 text-xs font-medium text-slate-500">
            {t.syllabusLabel}: {syllabus.heading} ({syllabus.formatLabel})
          </p>
        )}
      </section>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8] mx-auto" />
          <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
            {t.generatingTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {t.generatingDesc(langInfo.nativeLabel)}
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={generateExam}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            {t.retryExam}
          </button>
        </div>
      )}

      {!loading && !error && !submittedResult && mcqs.length > 0 && (
        <form onSubmit={handleSubmit} dir={langInfo.dir || 'ltr'} className="space-y-6">
          {/* MCQs */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.sectionA}
            </h2>
            {mcqs.map((q, qIdx) => (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  <span className="font-mono text-sm text-[#1D4ED8] mr-2 tabular-nums">
                    Q{qIdx + 1}.
                  </span>
                  {q.question}
                </p>

                <div className="space-y-2.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = mcqChoices[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setMcqChoices((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        className={`w-full min-h-[46px] px-4 py-3 rounded-xl border text-left text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                          selected
                            ? 'bg-[#EFF6FF] border-[#1D4ED8] text-slate-900 font-medium'
                            : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`font-mono text-xs font-semibold mt-0.5 shrink-0 ${
                            selected ? 'text-[#1D4ED8]' : 'text-slate-500'
                          }`}
                        >
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* SAQs */}
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.sectionB}
            </h2>
            {saqs.map((q, sIdx) => (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3"
              >
                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  <span className="font-mono text-sm text-[#1D4ED8] mr-2 tabular-nums">
                    Q{mcqs.length + sIdx + 1}.
                  </span>
                  {q.question}
                </p>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={saqAnswers[q.id] || ''}
                  onChange={(e) =>
                    setSaqAnswers((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder={t.saqPlaceholder(langInfo.nativeLabel)}
                  className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-50/60 text-slate-900 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] focus:bg-white resize-none"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? t.checking : t.submitExam}</span>
            </button>
          </div>
        </form>
      )}

      {/* Results Summary */}
      {submittedResult && (
        <div className="space-y-6" dir={langInfo.dir || 'ltr'}>
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#1D4ED8]">{t.examResult}</p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
                  {submittedResult.totalScore} / {submittedResult.maxScore} ({submittedResult.percentage}%)
                </h2>
                <p className="mt-2 text-sm text-slate-600 tabular-nums">
                  MCQ: {submittedResult.mcqScore}/{mcqs.length} · SAQ: {submittedResult.saqScore}/{saqs.length * 2}
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 tabular-nums">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>
                    {effectiveLangCode === 'bn'
                      ? '+১০ বিদ্যা পয়েন্ট যোগ হয়েছে!'
                      : effectiveLangCode === 'hi'
                        ? '+10 विद्या पॉइंट्स जुड़े!'
                        : '+10 Vidya Points earned!'}
                  </span>
                </div>
              </div>
              {saveSuccess && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t.savedNotice}</span>
                </span>
              )}
            </div>
          </section>

          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900">{t.answerReview}</h3>
            {submittedResult.items.map((item, idx) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-base font-semibold text-slate-900 leading-snug">
                    <span className="font-mono text-xs text-slate-500 mr-2 tabular-nums">
                      Q{idx + 1} · {item.type}
                    </span>
                    {item.question}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums shrink-0 ${
                      item.isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {item.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>
                      {item.marksEarned}/{item.marksMax}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-xs font-medium text-slate-500">{t.yourAnswer}</p>
                    <p className="mt-1 text-slate-900">{item.userAnswer}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                    <p className="text-xs font-medium text-emerald-800">{t.correctAnswer}</p>
                    <p className="mt-1 text-slate-900">{item.correctAnswer}</p>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed pt-1">
                  <span className="font-medium text-slate-800">{t.explanation}: </span>
                  {item.explanation}
                </p>
              </article>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={generateExam}
              className="min-h-[46px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t.takeAnother}</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {t.backToSubject}
            </button>
          </div>
        </div>
      )}

      <PointsRewardModal
        open={showRewardModal && Boolean(submittedResult)}
        pointsEarned={10}
        examScoreLabel={
          submittedResult
            ? `${displaySubject} · ${submittedResult.totalScore}/${submittedResult.maxScore} (${submittedResult.percentage}%)`
            : ''
        }
        language={effectiveLangCode}
        onClose={() => setShowRewardModal(false)}
        onOpenScore={onOpenScore}
      />
    </div>
  );
};
