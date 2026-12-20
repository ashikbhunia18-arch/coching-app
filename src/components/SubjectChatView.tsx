import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, FileCheck2, Search, Send, Volume2 } from 'lucide-react';
import {
  getEffectiveLanguageCode,
  getLanguageByCode,
  getSubjectSamplePrompts,
  isBengaliSubject,
} from '../data/curriculum';
import {
  getDefaultSemesterForLevel,
  getSemestersForLevel,
  getSubjectSyllabus,
} from '../data/syllabus';
import { AcademicLevel, StreamType, StudyHistoryEntry } from '../types';

interface SubjectChatViewProps {
  level: AcademicLevel;
  stream: StreamType;
  semester?: string | null;
  subject: string;
  language: string;
  recentEntries: StudyHistoryEntry[];
  onBack: () => void;
  onSemesterChange?: (semester: string) => void;
  onTakeExam: () => void;
  onSendQuestion: (question: string) => void;
  onOpenHistoryEntry: (entry: StudyHistoryEntry) => void;
}

export const SubjectChatView: React.FC<SubjectChatViewProps> = ({
  level,
  stream,
  semester,
  subject,
  language,
  recentEntries,
  onBack,
  onSemesterChange,
  onTakeExam,
  onSendQuestion,
  onOpenHistoryEntry,
}) => {
  const [question, setQuestion] = useState('');
  const [chapterFilter, setChapterFilter] = useState('');
  const effectiveLangCode = getEffectiveLanguageCode(subject, language);
  const langInfo = getLanguageByCode(effectiveLangCode);
  const bengaliLocked = isBengaliSubject(subject);
  const useBengaliPrompt = bengaliLocked || effectiveLangCode === 'bn';
  const samples = getSubjectSamplePrompts(subject, level);

  const semesters = getSemestersForLevel(level);
  const activeSemester =
    semester && semesters.includes(semester as typeof semesters[number])
      ? semester
      : getDefaultSemesterForLevel(level);
  const syllabus = getSubjectSyllabus(level, subject, activeSemester);

  const totalChapters = useMemo(
    () => (syllabus ? syllabus.sections.reduce((acc, s) => acc + s.items.length, 0) : 0),
    [syllabus],
  );

  const filteredSections = useMemo(() => {
    if (!syllabus) return [];
    const q = chapterFilter.trim().toLowerCase();
    if (!q) return syllabus.sections;
    return syllabus.sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) => item.toLowerCase().includes(q)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [syllabus, chapterFilter]);

  const contextLabel = [
    level,
    stream && stream !== 'None' ? stream : '',
    activeSemester || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const subjectHistory = recentEntries
    .filter(
      (entry) =>
        entry.subject.toLowerCase() === subject.toLowerCase() &&
        entry.academicLevel === level &&
        (entry.stream || 'None') === (stream || 'None'),
    )
    .slice(0, 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    onSendQuestion(trimmed);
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
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onTakeExam}
          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          <FileCheck2 className="w-4 h-4" />
          <span>Take Exam</span>
        </button>
      </div>

      {/* Semester Selector for Class 11 & 12 */}
      {semesters.length > 0 && onSemesterChange && (
        <div
          role="tablist"
          aria-label="Select semester"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl"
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
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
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

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <p className="text-sm font-medium text-[#1D4ED8]">
          {contextLabel} · {langInfo.nativeLabel} ({langInfo.label})
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">{subject}</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {bengaliLocked
            ? 'যেকোনো প্রশ্ন লিখুন বা নিচের সিলেবাসের অধ্যায় বেছে নিন। উত্তর ও ভয়েস সবসময় বাংলাতেই পাবেন।'
            : `Type any question or pick a chapter from the syllabus below. Answers and voice narration play in ${langInfo.label}.`}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label htmlFor="doubt-input" className="block text-sm font-medium text-slate-800">
            {bengaliLocked ? 'আপনার প্রশ্ন' : 'Your question'}
          </label>
          <textarea
            id="doubt-input"
            rows={4}
            dir={langInfo.dir || 'ltr'}
            maxLength={2000}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              bengaliLocked
                ? 'বাংলা সিলেবাসের যেকোনো গল্প, কবিতা, নাটক বা ব্যাকরণ নিয়ে প্রশ্ন লিখুন...'
                : `Ask anything about ${subject} in ${langInfo.label} or English...`
            }
            className="w-full p-4 rounded-xl border border-slate-300 bg-slate-50/60 text-slate-900 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] focus:bg-white resize-none"
          />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {bengaliLocked
                  ? 'বাংলা বিষয়ের উত্তর ও ভয়েস সবসময় বাংলাতেই হবে।'
                  : `Voice explanation plays automatically in ${langInfo.label}`}
              </span>
            </span>

            <button
              type="submit"
              disabled={!question.trim()}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-45 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{bengaliLocked ? 'পাঠান' : 'Send'}</span>
            </button>
          </div>
        </form>

        {/* Sample Prompts when no prescribed syllabus card is shown */}
        {!syllabus && (
          <div className="mt-7 pt-6 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-3">Try a sample question</p>
            <div className="flex flex-col gap-2">
              {samples.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setQuestion(sample)}
                  className="min-h-[44px] text-left px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-sm text-slate-800 transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Prescribed Syllabus Card (WBBSE / WBCHSE / JEE / NEET) */}
      {syllabus && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-[#1D4ED8] inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{syllabus.formatLabel}</span>
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                {syllabus.heading}
              </h2>
            </div>

            {totalChapters >= 12 && (
              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(e.target.value)}
                  placeholder={useBengaliPrompt ? 'অধ্যায় খুঁজুন...' : 'Filter chapters...'}
                  aria-label="Filter chapters"
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8] focus:bg-white"
                />
              </div>
            )}
          </div>

          {filteredSections.length === 0 ? (
            <p className="text-sm text-slate-500 py-2">
              {useBengaliPrompt ? 'কোনো অধ্যায় পাওয়া যায়নি।' : 'No matching chapters found.'}
            </p>
          ) : (
            <div className="space-y-5">
              {filteredSections.map((section) => (
                <div key={section.title} className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{section.title}</h3>
                    {section.marks && (
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {section.marks}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {section.items.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setQuestion(
                            useBengaliPrompt
                              ? `‘${item}’ — এই অধ্যায়/পাঠের মূল ধারণা ও গুরুত্বপূর্ণ প্রশ্নোত্তর সহজ বাংলায় বুঝিয়ে দাও।`
                              : `Explain "${item}" — key concepts, important points, and likely exam questions.`,
                          );
                          document.getElementById('doubt-input')?.focus();
                        }}
                        className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-[#EFF6FF] hover:border-[#1D4ED8]/40 text-left text-sm text-slate-800 transition-colors cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subjectHistory.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
            Recent {subject} doubts
          </h2>
          <div className="divide-y divide-slate-100">
            {subjectHistory.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onOpenHistoryEntry(entry)}
                className="w-full py-3.5 text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                <div className="text-sm font-medium text-slate-900 line-clamp-1">
                  {entry.question}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                  {entry.onlySolution}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
