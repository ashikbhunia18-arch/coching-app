import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, Trash2, Volume2 } from 'lucide-react';
import { getLanguageByCode } from '../data/curriculum';
import { getLocalizedSubjectName } from '../data/subjectUiText';
import { getAppStrings } from '../lib/i18n';
import { ExamResult, StudyHistoryEntry } from '../types';

interface HistoryViewProps {
  doubts: StudyHistoryEntry[];
  exams: ExamResult[];
  loading: boolean;
  language?: string;
  onOpenDoubt: (entry: StudyHistoryEntry) => void;
  onDeleteDoubt: (id: string) => Promise<void>;
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  doubts,
  exams,
  loading,
  language = 'en',
  onOpenDoubt,
  onDeleteDoubt,
}) => {
  const t = getAppStrings(language).history;
  const [tab, setTab] = useState<'doubts' | 'exams'>('doubts');
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {t.subtitle}
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Study history sections"
        className="inline-grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto sm:min-w-[320px]"
      >
        <button
          role="tab"
          aria-selected={tab === 'doubts'}
          type="button"
          onClick={() => setTab('doubts')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'doubts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.solvedDoubts(doubts.length)}
        </button>
        <button
          role="tab"
          aria-selected={tab === 'exams'}
          type="button"
          onClick={() => setTab('exams')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
            tab === 'exams' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.examResults(exams.length)}
        </button>
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8] mx-auto" />
          <p className="mt-3 text-sm text-slate-600">{t.loading}</p>
        </div>
      )}

      {!loading && tab === 'doubts' && (
        <div className="space-y-3">
          {doubts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <h2 className="font-display text-lg font-bold text-slate-900">{t.noDoubtsTitle}</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {t.noDoubtsDesc}
              </p>
            </div>
          ) : (
            doubts.map((entry) => {
              const langInfo = getLanguageByCode(entry.language);
              return (
                <article
                  key={entry.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500">
                      {getLocalizedSubjectName(entry.subject, language)} · {entry.academicLevel}
                      {entry.stream && entry.stream !== 'None' ? ` (${entry.stream})` : ''} · {langInfo.nativeLabel}
                      {entry.createdAtIso ? ` · ${formatDate(entry.createdAtIso)}` : ''}
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-900 line-clamp-2">
                      {entry.question}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 line-clamp-1">
                      {entry.onlySolution}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenDoubt(entry)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{t.open}</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete doubt"
                      onClick={() => onDeleteDoubt(entry.id)}
                      className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {!loading && tab === 'exams' && (
        <div className="space-y-3">
          {exams.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <h2 className="font-display text-lg font-bold text-slate-900">{t.noExamsTitle}</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                {t.noExamsDesc}
              </p>
            </div>
          ) : (
            exams.map((exam) => {
              const isExpanded = expandedExamId === exam.id;
              return (
                <article
                  key={exam.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedExamId(isExpanded ? null : exam.id)}
                    className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500">
                        {exam.academicLevel}
                        {exam.stream && exam.stream !== 'None' ? ` (${exam.stream})` : ''} · {formatDate(exam.createdAtIso)}
                      </p>
                      <h2 className="mt-1 text-base font-bold text-slate-900">
                        {getLocalizedSubjectName(exam.subject, language)}
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
                        MCQ {exam.mcqScore}/{exam.mcqTotal} · SAQ {exam.saqScore}/{exam.saqTotal * 2}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right tabular-nums">
                        <div className="text-lg font-bold text-slate-900">
                          {exam.totalScore}/{exam.maxScore}
                        </div>
                        <div
                          className={`text-xs font-semibold ${
                            exam.percentage >= 60 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {exam.percentage}%
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && exam.items.length > 0 && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-3">
                      {exam.items.map((item, idx) => (
                        <div
                          key={item.id || idx}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-sm space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-slate-900">
                              Q{idx + 1} ({item.type}): {item.question}
                            </p>
                            <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                              {item.marksEarned}/{item.marksMax}
                            </span>
                          </div>
                          <p className="text-slate-600">
                            <span className="font-medium text-slate-800">{t.answerLabel}: </span>
                            {item.correctAnswer}
                          </p>
                          <p className="text-xs text-slate-500">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
