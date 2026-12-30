import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  List,
  Maximize2,
  NotebookPen,
  Download,
  ExternalLink,
  Search,
} from 'lucide-react';
import { MathText } from './MathText';
import { checkAnswer } from '../data/questions';
import { PARSED_NOTES } from '../data/parsedNotes';

export function ChapterPractice({
  title,
  subtitle,
  chapter, // optional chapter object for formula sheet
  questions,
  attempts,
  bookmarks,
  notes,
  onBack,
  onRecordAttempt,
  onClearAttempt,
  onToggleBookmark,
  onSaveNote,
  onAskGeminiQuestion,
  onOpenBotWithPrompt,
}) {
  const [tab, setTab] = useState(questions.length > 0 ? 'pyqs' : 'formulas');
  const [viewLayout, setViewLayout] = useState('list'); // 'list' | 'focus'
  const [focusIdx, setFocusIdx] = useState(0);

  // PDF & Parsed Notes state
  const chapterPdfDocs = useMemo(
    () => (chapter ? PARSED_NOTES[chapter.id] || [] : []),
    [chapter]
  );
  const [activeDocIdx, setActiveDocIdx] = useState(0);
  const [notesMode, setNotesMode] = useState('pdf'); // 'pdf' | 'text'
  const [notesSearch, setNotesSearch] = useState('');

  useEffect(() => {
    setActiveDocIdx(0);
    setNotesSearch('');
  }, [chapter?.id]);

  // Filters
  const [topicFilter, setTopicFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Local transient input states per question
  const [selectedMap, setSelectedMap] = useState({});
  const [showSolutionMap, setShowSolutionMap] = useState({});
  const [openNoteMap, setOpenNoteMap] = useState({});

  const availableTopics = useMemo(() => {
    const s = new Set(questions.map((q) => q.topic).filter(Boolean));
    return ['All', ...Array.from(s)];
  }, [questions]);

  const availableYears = useMemo(() => {
    const s = new Set(questions.map((q) => q.year).filter(Boolean));
    return ['All', ...Array.from(s).sort((a, b) => Number(b) - Number(a))];
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (topicFilter !== 'All' && q.topic !== topicFilter) return false;
      if (yearFilter !== 'All' && q.year !== yearFilter) return false;
      if (typeFilter !== 'All' && q.type !== typeFilter) return false;
      if (diffFilter !== 'All' && q.difficulty !== diffFilter) return false;
      const att = attempts[q.id];
      const isBm = bookmarks.includes(q.id);
      if (statusFilter === 'Unsolved' && att) return false;
      if (statusFilter === 'Solved' && !att) return false;
      if (statusFilter === 'Correct' && (!att || !att.isCorrect)) return false;
      if (statusFilter === 'Wrong' && (!att || att.isCorrect)) return false;
      if (statusFilter === 'Bookmarked' && !isBm) return false;
      return true;
    });
  }, [questions, topicFilter, yearFilter, typeFilter, diffFilter, statusFilter, attempts, bookmarks]);

  useEffect(() => {
    if (focusIdx >= filteredQuestions.length) {
      setFocusIdx(0);
    }
  }, [filteredQuestions.length, focusIdx]);

  // Keyboard shortcuts in focus mode
  useEffect(() => {
    if (tab !== 'pyqs' || viewLayout !== 'focus' || filteredQuestions.length === 0) return;
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const q = filteredQuestions[focusIdx];
      if (!q) return;
      if (e.key === 'ArrowRight') {
        setFocusIdx((i) => Math.min(filteredQuestions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setFocusIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 's') {
        setShowSolutionMap((m) => ({ ...m, [q.id]: !m[q.id] }));
      } else if (e.key.toLowerCase() === 'b') {
        onToggleBookmark(q.id);
      } else if (q.type === 'mcq' && ['a', 'b', 'c', 'd'].includes(e.key.toLowerCase())) {
        setSelectedMap((m) => ({ ...m, [q.id]: e.key.toUpperCase() }));
      } else if (e.key === 'Enter' && selectedMap[q.id]) {
        const ans = selectedMap[q.id];
        onRecordAttempt(q.id, ans, checkAnswer(q, ans));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, viewLayout, filteredQuestions, focusIdx, selectedMap, onToggleBookmark, onRecordAttempt]);

  const handleSubmit = (q) => {
    const val = selectedMap[q.id];
    if (val === undefined || val === null || String(val).trim() === '') return;
    const correct = checkAnswer(q, val);
    onRecordAttempt(q.id, String(val).trim(), correct);
    setShowSolutionMap((m) => ({ ...m, [q.id]: true }));
  };

  const handleRetry = (q) => {
    onClearAttempt(q.id);
    setSelectedMap((m) => ({ ...m, [q.id]: '' }));
    setShowSolutionMap((m) => ({ ...m, [q.id]: false }));
  };

  const solvedInSet = questions.filter((q) => attempts[q.id]).length;
  const correctInSet = questions.filter((q) => attempts[q.id]?.isCorrect).length;

  const renderQuestionCard = (q, index) => {
    const attempt = attempts[q.id];
    const isBookmarked = bookmarks.includes(q.id);
    const localVal = selectedMap[q.id] ?? (attempt ? attempt.answer : '');
    const showSol = Boolean(showSolutionMap[q.id]);
    const showNote = Boolean(openNoteMap[q.id]);

    return (
      <article
        key={q.id}
        className={`rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-low transition-colors overflow-hidden ${
          attempt
            ? attempt.isCorrect
              ? 'border-success/50'
              : 'border-light-error/50 dark:border-dark-error/50'
            : 'border-light-outline-variant dark:border-dark-outline-variant'
        }`}
      >
        {/* Question Header (ExamSIDE style metadata bar) */}
        <div className="px-4 sm:px-5 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-label-md font-semibold text-light-primary dark:text-dark-primary tabular-nums">
              Q{index + 1}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-light-primary-container/70 dark:bg-dark-primary-container/60 text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px]">
              {q.examLabel}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-[11px] uppercase">
              {q.type === 'mcq' ? 'MCQ · +4/−1' : 'Numerical · +4/−1'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-mono text-[11px] ${
                q.difficulty === 'Easy'
                  ? 'bg-success/15 text-success'
                  : q.difficulty === 'Hard'
                    ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                    : 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
              }`}
            >
              {q.difficulty}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-light-outline dark:text-dark-outline">
              {q.topic}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {attempt && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[11px] ${
                  attempt.isCorrect
                    ? 'bg-success/15 text-success'
                    : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                }`}
              >
                {attempt.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> +4 Correct
                  </>
                ) : (
                  <>
                    <XCircle className="w-3.5 h-3.5" /> −1 Incorrect
                  </>
                )}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpenNoteMap((m) => ({ ...m, [q.id]: !m[q.id] }))}
              title="Add revision note"
              className={`p-1.5 rounded-full border transition-colors ${
                notes[q.id]
                  ? 'border-light-tertiary dark:border-dark-tertiary text-light-tertiary dark:text-dark-tertiary bg-light-tertiary-container/40 dark:bg-dark-tertiary-container/30'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
              }`}
            >
              <NotebookPen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(q.id)}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
              className={`p-1.5 rounded-full border transition-colors ${
                isBookmarked
                  ? 'border-light-secondary dark:border-dark-secondary text-light-secondary dark:text-dark-secondary bg-light-secondary-container/50 dark:bg-dark-secondary-container/40'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-secondary'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Question Body */}
        <div className="p-4 sm:p-6 flex flex-col gap-5">
          <div className="font-body text-[15.5px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            <MathText text={q.prompt} />
          </div>

          {/* Options or Numerical Input */}
          {q.type === 'mcq' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {q.options.map((opt) => {
                const isSelected = String(localVal).toUpperCase() === opt.id;
                const isRightOption = opt.id === q.answer;
                let style =
                  'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary';

                if (attempt) {
                  if (isRightOption) {
                    style = 'border-success bg-success/10 text-light-on-surface dark:text-dark-on-surface';
                  } else if (isSelected && !attempt.isCorrect) {
                    style =
                      'border-light-error dark:border-dark-error bg-light-error-container/50 dark:bg-dark-error-container/40';
                  }
                } else if (isSelected) {
                  style =
                    'border-light-primary dark:border-dark-primary bg-light-primary-container/50 dark:bg-dark-primary-container/35 ring-1 ring-light-primary dark:ring-dark-primary';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(attempt)}
                    onClick={() => setSelectedMap((m) => ({ ...m, [q.id]: opt.id }))}
                    className={`flex items-start gap-3 p-3.5 rounded-md border text-left transition-colors ${style} ${
                      attempt ? 'cursor-default' : 'cursor-pointer'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center font-mono text-label-md border ${
                        attempt && isRightOption
                          ? 'bg-success text-white border-success'
                          : isSelected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <div className="pt-0.5 text-light-on-surface dark:text-dark-on-surface font-body text-body-md">
                      <MathText text={opt.text} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Your Answer:
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={Boolean(attempt)}
                  value={localVal}
                  onChange={(e) => setSelectedMap((m) => ({ ...m, [q.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !attempt) handleSubmit(q);
                  }}
                  placeholder="Enter value..."
                  className="w-40 px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-mono text-body-md focus:outline-none focus:border-light-primary tabular-nums"
                />
                {q.unit && (
                  <span className="font-mono text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {q.unit}
                  </span>
                )}
              </label>
              {attempt && (
                <span className="font-mono text-label-md text-success tabular-nums">
                  Correct: {q.answer} {q.unit || ''}
                </span>
              )}
            </div>
          )}

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-wrap items-center gap-2">
              {!attempt ? (
                <button
                  type="button"
                  disabled={String(localVal).trim() === ''}
                  onClick={() => handleSubmit(q)}
                  className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-label text-label-md"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRetry(q)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors font-label text-label-md"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSolutionMap((m) => ({ ...m, [q.id]: !m[q.id] }))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary transition-colors font-label text-label-md"
              >
                {showSol ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showSol ? 'Hide Solution' : 'View Solution'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onAskGeminiQuestion(q, attempt?.answer || localVal)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container hover:bg-light-secondary hover:text-light-on-secondary dark:hover:bg-dark-secondary dark:hover:text-dark-on-secondary transition-colors font-label text-label-md"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Ask Gemini
            </button>
          </div>

          {/* Personal Note Drawer */}
          {showNote && (
            <div className="p-3 rounded-md border border-light-tertiary/40 bg-light-tertiary-container/25 dark:bg-dark-tertiary-container/20 flex flex-col gap-1.5">
              <span className="font-mono text-[11px] text-light-tertiary dark:text-dark-tertiary">
                Personal Revision Note (auto-saved)
              </span>
              <textarea
                rows={2}
                value={notes[q.id] || ''}
                onChange={(e) => onSaveNote(q.id, e.target.value)}
                placeholder="Write a trap to avoid, shortcut, or formula reminder..."
                className="w-full px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-tertiary"
              />
            </div>
          )}

          {/* Step-by-step Solution */}
          {showSol && (
            <div className="p-4 rounded-md border border-light-primary/30 dark:border-dark-primary/30 bg-light-primary-container/20 dark:bg-dark-primary-container/15 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-label-sm font-semibold text-light-primary dark:text-dark-primary">
                  Verified Answer: {q.type === 'mcq' ? `Option ${q.answer}` : `${q.answer}${q.unit ? ' ' + q.unit : ''}`}
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Step-by-step Solution
                </span>
              </div>
              <div className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <MathText text={q.solution} />
              </div>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="flex flex-col gap-6 animate-enter">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-3 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 self-start font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to JEE Main Hub
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
              {subtitle}
            </p>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {questions.length > 0 && (
              <span className="px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {solvedInSet}/{questions.length} Solved · {correctInSet} Correct
              </span>
            )}
            {chapter && (
              <button
                type="button"
                onClick={() =>
                  onOpenBotWithPrompt(
                    `Give me a concise JEE Main rapid revision summary and 3 most important exam tips for "${chapter.name}" (${chapter.unit}).`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Revise with Gemini
              </button>
            )}
          </div>
        </div>

        {/* Practice / Formula Notes Tabs */}
        {chapter && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <button
                type="button"
                onClick={() => setTab('pyqs')}
                className={`px-3.5 py-1.5 rounded font-label text-label-md transition-colors ${
                  tab === 'pyqs'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                PYQs ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('formulas')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded font-label text-label-md transition-colors ${
                  tab === 'formulas'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {chapterPdfDocs.length > 0
                  ? `Notes & PDF (${chapterPdfDocs.reduce((s, d) => s + d.pageCount, 0)}p)`
                  : `Formula Notes (${chapter.formulas.length})`}
              </button>
            </div>

            {tab === 'pyqs' && filteredQuestions.length > 0 && (
              <div className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setViewLayout('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-label text-label-sm ${
                    viewLayout === 'list'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <List className="w-3.5 h-3.5" /> List
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('focus')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-label text-label-sm ${
                    viewLayout === 'focus'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-sm'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Focus
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Formula Sheet & Integrated PDF Notes View */}
      {tab === 'formulas' && chapter && (
        <div className="flex flex-col gap-6">
          {/* Quick Formula Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chapter.formulas.map((f, i) => (
              <div
                key={i}
                className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-2"
              >
                <span className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                  Formula {String(i + 1).padStart(2, '0')} · {f.label}
                </span>
                <div className="py-2 overflow-x-auto text-light-on-surface dark:text-dark-on-surface">
                  <MathText text={`$$${f.tex}$$`} />
                </div>
              </div>
            ))}
          </div>

          {/* Integrated Revision Notes from User's PDFs */}
          {chapterPdfDocs.length > 0 && (() => {
            const activeDoc = chapterPdfDocs[activeDocIdx] || chapterPdfDocs[0];
            const nq = notesSearch.trim().toLowerCase();
            const filteredPages = nq
              ? activeDoc.pages.filter((p) => p.text.toLowerCase().includes(nq))
              : activeDoc.pages;

            return (
              <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden flex flex-col">
                <div className="p-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px]">
                        INTEGRATED PDF NOTES · {activeDoc.pageCount} PAGES
                      </span>
                      {chapterPdfDocs.length > 1 && (
                        <div className="flex flex-wrap gap-1">
                          {chapterPdfDocs.map((d, i) => (
                            <button
                              key={d.pdfUrl}
                              type="button"
                              onClick={() => setActiveDocIdx(i)}
                              className={`px-2.5 py-0.5 rounded font-label text-label-sm border ${
                                i === activeDocIdx
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                                  : 'border-light-outline-variant dark:border-dark-outline-variant'
                              }`}
                            >
                              {d.title.replace(/ Revision Notes| Study Notes| Notes/gi, '')}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {activeDoc.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex p-0.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
                      <button
                        type="button"
                        onClick={() => setNotesMode('pdf')}
                        className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                          notesMode === 'pdf'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        Original PDF (Diagrams)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotesMode('text')}
                        className={`px-3 py-1 rounded font-label text-label-sm transition-colors ${
                          notesMode === 'text'
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        Extracted Text ({activeDoc.pages.length}p)
                      </button>
                    </div>

                    <a
                      href={activeDoc.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary font-label text-label-sm"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open
                    </a>
                    <a
                      href={activeDoc.pdfUrl}
                      download
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary font-label text-label-sm"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </a>
                  </div>
                </div>

                {notesMode === 'pdf' ? (
                  <div className="w-full bg-light-surface-container dark:bg-dark-surface-dim">
                    <iframe
                      title={activeDoc.title}
                      src={activeDoc.pdfUrl}
                      className="w-full h-[680px] border-0"
                    />
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 flex flex-col gap-4">
                    <div className="relative flex items-center max-w-md">
                      <Search className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                      <input
                        type="search"
                        value={notesSearch}
                        onChange={(e) => setNotesSearch(e.target.value)}
                        placeholder="Search inside these chapter notes..."
                        className="w-full pl-9 pr-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md focus:outline-none focus:border-light-primary"
                      />
                    </div>

                    {filteredPages.length === 0 ? (
                      <p className="font-body text-body-md text-light-on-surface-variant py-6 text-center">
                        No matching lines found in this PDF.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-4 max-h-[640px] overflow-y-auto pr-1">
                        {filteredPages.map((pg) => (
                          <div
                            key={pg.page}
                            className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant dark:border-dark-outline-variant">
                              <span className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                                Page {pg.page} of {activeDoc.pageCount}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenBotWithPrompt(
                                    `Explain and summarize the key JEE Main concepts & formulas from these ${chapter.name} notes (Page ${pg.page}):\n\n${pg.text.slice(0, 2200)}`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-[11px]"
                              >
                                <Sparkles className="w-3 h-3" /> Explain Page with Gemini
                              </button>
                            </div>
                            <pre className="whitespace-pre-wrap font-body text-body-md leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                              {pg.text}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })()}

          <div className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Key Syllabus Topics Covered
              </h3>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {chapter.topics.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenBotWithPrompt(
                  `Generate 3 fresh JEE Main practice questions (2 MCQ + 1 Numerical) with hidden-until-I-ask hints for "${chapter.name}".`
                )
              }
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-md"
            >
              <Sparkles className="w-4 h-4" />
              Generate More Qs with Gemini
            </button>
          </div>
        </div>
      )}

      {/* PYQ List / Focus View */}
      {tab === 'pyqs' && (
        <div className="flex flex-col gap-5">
          {questions.length === 0 ? (
            <div className="p-8 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-3">
              <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Formula sheet is ready — ask Gemini for instant practice questions on this chapter!
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenBotWithPrompt(
                    `Create 3 realistic JEE Main questions with step-by-step solutions for "${title}".`
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                <Sparkles className="w-4 h-4" />
                Practice with Gemini AI
              </button>
            </div>
          ) : (
            <>
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                {availableTopics.length > 2 && (
                  <select
                    aria-label="Filter by topic"
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                  >
                    {availableTopics.map((t) => (
                      <option key={t} value={t}>
                        {t === 'All' ? 'All Topics' : t}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Filter by year"
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y === 'All' ? 'All Years' : y}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by question type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                >
                  <option value="All">All Types</option>
                  <option value="mcq">MCQ Only</option>
                  <option value="numerical">Numerical Only</option>
                </select>

                <select
                  aria-label="Filter by difficulty"
                  value={diffFilter}
                  onChange={(e) => setDiffFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                >
                  <option value="All">All Difficulty</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>

                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
                >
                  <option value="All">All Status</option>
                  <option value="Unsolved">Unsolved</option>
                  <option value="Solved">Solved</option>
                  <option value="Correct">Correct</option>
                  <option value="Wrong">Wrong</option>
                  <option value="Bookmarked">Bookmarked</option>
                </select>

                <span className="ml-auto font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Showing {filteredQuestions.length} of {questions.length}
                </span>
              </div>

              {filteredQuestions.length === 0 ? (
                <div className="p-8 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No questions match your current filters.
                  </p>
                </div>
              ) : viewLayout === 'list' ? (
                <div className="flex flex-col gap-5">
                  {filteredQuestions.map((q, idx) => renderQuestionCard(q, idx))}
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Question navigator dots */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {filteredQuestions.map((q, idx) => {
                      const att = attempts[q.id];
                      const active = idx === focusIdx;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setFocusIdx(idx)}
                          className={`w-8 h-8 rounded font-mono text-label-sm tabular-nums border transition-colors ${
                            active
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                              : att
                                ? att.isCorrect
                                  ? 'bg-success/15 text-success border-success/40'
                                  : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container border-transparent'
                                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {renderQuestionCard(filteredQuestions[focusIdx], focusIdx)}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={focusIdx === 0}
                      onClick={() => setFocusIdx((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant disabled:opacity-40 font-label text-label-md"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <span className="hidden sm:inline font-mono text-[11px] text-light-outline dark:text-dark-outline">
                      Shortcuts: A–D select · Enter check · S solution · B bookmark · ←/→ nav
                    </span>
                    <button
                      type="button"
                      disabled={focusIdx === filteredQuestions.length - 1}
                      onClick={() => setFocusIdx((i) => Math.min(filteredQuestions.length - 1, i + 1))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 font-label text-label-md"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
