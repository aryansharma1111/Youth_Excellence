import React, { useMemo, useState } from 'react';
import {
  Flame,
  Search,
  Zap,
  FlaskConical,
  Sigma,
  ArrowRight,
  CalendarDays,
  Timer,
  CheckCircle2,
  Bookmark,
  Target,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { SUBJECTS, CHAPTERS, EXAM_SESSIONS } from '../data/syllabus';
import { PARSED_NOTES } from '../data/parsedNotes';

const SUBJECT_ICONS = {
  zap: Zap,
  flask: FlaskConical,
  sigma: Sigma,
};

export function DashboardView({
  mode, // 'chapters' | 'years'
  onModeChange,
  profile,
  questions,
  attempts,
  bookmarks,
  mockHistory,
  onOpenChapter,
  onOpenSession,
  onStartMock,
  onOpenBot,
}) {
  const [activeSubject, setActiveSubject] = useState('physics');
  const [activeUnit, setActiveUnit] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [weightageFilter, setWeightageFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeYear, setActiveYear] = useState('All');

  // Precompute stats per subject and per chapter
  const stats = useMemo(() => {
    const byChapter = {};
    const bySubject = {
      physics: { total: 0, solved: 0, correct: 0, chapters: 0, completedCh: 0 },
      chemistry: { total: 0, solved: 0, correct: 0, chapters: 0, completedCh: 0 },
      maths: { total: 0, solved: 0, correct: 0, chapters: 0, completedCh: 0 },
    };

    for (const ch of CHAPTERS) {
      byChapter[ch.id] = { total: 0, solved: 0, correct: 0 };
      bySubject[ch.subject].chapters += 1;
    }

    for (const q of questions) {
      if (!byChapter[q.chapterId]) continue;
      byChapter[q.chapterId].total += 1;
      bySubject[q.subject].total += 1;
      const att = attempts[q.id];
      if (att) {
        byChapter[q.chapterId].solved += 1;
        bySubject[q.subject].solved += 1;
        if (att.isCorrect) {
          byChapter[q.chapterId].correct += 1;
          bySubject[q.subject].correct += 1;
        }
      }
    }

    for (const ch of CHAPTERS) {
      const c = byChapter[ch.id];
      if (c.total > 0 && c.solved >= c.total) {
        bySubject[ch.subject].completedCh += 1;
      }
    }

    const totalSolved = Object.keys(attempts).length;
    const totalCorrect = Object.values(attempts).filter((a) => a.isCorrect).length;
    const accuracy = totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;

    return {
      byChapter,
      bySubject,
      totalQuestions: questions.length,
      totalSolved,
      accuracy,
    };
  }, [questions, attempts]);

  const subjectObj = SUBJECTS.find((s) => s.id === activeSubject) || SUBJECTS[0];

  const handleSelectSubject = (subId) => {
    setActiveSubject(subId);
    setActiveUnit('All');
  };

  // Global search matches across ALL subjects if query is non-empty
  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CHAPTERS.filter((ch) => {
      if (!q && ch.subject !== activeSubject) return false;
      if (!q && activeUnit !== 'All' && ch.unit !== activeUnit) return false;
      if (classFilter !== 'All' && !ch.classLevel.includes(classFilter)) return false;
      if (weightageFilter !== 'All' && ch.weightage !== weightageFilter) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.unit.toLowerCase().includes(q) ||
        ch.subject.toLowerCase().includes(q) ||
        ch.topics.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeSubject, activeUnit, classFilter, weightageFilter, searchQuery]);

  // Group filtered chapters by unit for ExamSIDE-style structured display
  const groupedChapters = useMemo(() => {
    const groups = new Map();
    for (const ch of filteredChapters) {
      const key = searchQuery.trim() ? `${ch.subject.toUpperCase()} · ${ch.unit}` : ch.unit;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(ch);
    }
    return Array.from(groups.entries());
  }, [filteredChapters, searchQuery]);

  // Year-wise sessions
  const years = ['All', '2025', '2024', '2023', '2022', '2021'];
  const sessionsWithStats = useMemo(() => {
    return EXAM_SESSIONS.filter((s) => activeYear === 'All' || s.year === activeYear).map((sess) => {
      const qs = questions.filter((q) => q.sessionId === sess.id);
      const solved = qs.filter((q) => attempts[q.id]).length;
      const phy = qs.filter((q) => q.subject === 'physics').length;
      const chem = qs.filter((q) => q.subject === 'chemistry').length;
      const math = qs.filter((q) => q.subject === 'maths').length;
      return {
        ...sess,
        total: qs.length,
        solved,
        pct: qs.length > 0 ? Math.round((solved / qs.length) * 100) : 0,
        phy,
        chem,
        math,
      };
    });
  }, [activeYear, questions, attempts]);

  const lastMock = mockHistory[0];

  return (
    <div className="flex flex-col gap-10 animate-enter">
      {/* Top Welcome & Search Strip (matches Stitch hero exactly) */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-7 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-2">
          <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container">
            <Flame className="w-3.5 h-3.5" />
            <span className="font-mono text-label-sm tabular-nums">
              {profile.streakDays}-Day Study Streak · JEE Main {profile.targetYear}
            </span>
          </div>
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Welcome back, {profile.name}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl">
            ExamSIDE-style JEE Main PYQ portal with chapter-wise practice, shift archives, formula sheets, timed NTA mocks, and your Gemini AI doubt solver.
          </p>
        </div>

        {/* Quick Search Input */}
        <label className="flex flex-col gap-1.5 w-full lg:w-80 shrink-0">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Filter Chapters &amp; Topics
          </span>
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Electrostatics, Bonding, Limits..."
              className="w-full pl-9 pr-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline font-body text-body-md focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary transition-colors"
            />
          </div>
        </label>
      </section>

      {/* Compact Live KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              JEE Main Bank
            </p>
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.totalQuestions} Qs · {CHAPTERS.length} Ch
            </p>
          </div>
        </div>

        <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Solved PYQs
            </p>
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.totalSolved} / {stats.totalQuestions}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Live Accuracy
            </p>
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {stats.totalSolved > 0 ? `${stats.accuracy}%` : '—'}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
            <Bookmark className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Bookmarked
            </p>
            <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {bookmarks.length} Saved
            </p>
          </div>
        </div>
      </section>

      {/* Primary View Switcher (Chapter-wise vs Year-wise) */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {mode === 'chapters' ? 'Chapter-wise JEE Main PYQs' : 'Year-wise & Shift-wise Archive'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {mode === 'chapters'
                ? 'Strictly NTA JEE Main syllabus — click any chapter to practice PYQs and review concise formula sheets.'
                : 'Practice curated 2021–2025 JEE Main shifts question-by-question or launch a timed CBT simulation.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Practice organization mode"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start"
          >
            <button
              role="tab"
              type="button"
              aria-selected={mode === 'chapters'}
              onClick={() => onModeChange('chapters')}
              className={`px-4 py-2 rounded font-label text-label-lg transition-colors duration-hover-color ${
                mode === 'chapters'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary dark:hover:text-dark-secondary'
              }`}
            >
              Chapter-wise
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={mode === 'years'}
              onClick={() => onModeChange('years')}
              className={`px-4 py-2 rounded font-label text-label-lg transition-colors duration-hover-color ${
                mode === 'years'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary dark:hover:text-dark-secondary'
              }`}
            >
              Year-wise
            </button>
          </div>
        </div>

        {/* 3-Column Subject Cards (Physics, Chemistry, Mathematics — JEE Main ONLY) */}
        {mode === 'chapters' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {SUBJECTS.map((subj) => {
                const Icon = SUBJECT_ICONS[subj.icon];
                const sStat = stats.bySubject[subj.id];
                const isSelected = activeSubject === subj.id && !searchQuery.trim();
                const pct = sStat.total > 0 ? Math.round((sStat.solved / sStat.total) * 100) : 0;

                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleSelectSubject(subj.id);
                    }}
                    className={`group text-left p-5 rounded-md border transition-colors duration-hover-color flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/35 dark:bg-dark-primary-container/25'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-secondary dark:hover:border-dark-secondary hover:bg-light-secondary-container/25 dark:hover:bg-dark-secondary-container/15'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary group-hover:text-light-secondary dark:group-hover:text-dark-secondary'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {sStat.chapters} Ch · {sStat.solved}/{sStat.total} Qs
                      </span>
                    </div>

                    <div>
                      <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-secondary dark:group-hover:text-dark-secondary transition-colors">
                        {subj.name}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {subj.description}
                      </p>
                    </div>

                    <div className="w-full flex flex-col gap-1">
                      <div className="flex justify-between font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        <span>{pct}% solved</span>
                        <span>{subj.totalInExam} Qs in exam</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* ExamSIDE-style Filter Bar: Unit Chips + Class + Weightage */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', ...subjectObj.units].map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setActiveUnit(unit)}
                    className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${
                      activeUnit === unit
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-secondary dark:hover:border-dark-secondary'
                    }`}
                  >
                    {unit === 'All' ? 'All Units' : unit}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label="Filter by class"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md focus:outline-none focus:border-light-primary"
                >
                  <option value="All">Class 11 &amp; 12</option>
                  <option value="11">Class 11</option>
                  <option value="12">Class 12</option>
                </select>
                <select
                  aria-label="Filter by weightage"
                  value={weightageFilter}
                  onChange={(e) => setWeightageFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-label text-label-md focus:outline-none focus:border-light-primary"
                >
                  <option value="All">All Weightage</option>
                  <option value="High">High Yield</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            {/* Grouped Chapter Directory */}
            {groupedChapters.length === 0 ? (
              <div className="p-10 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center">
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  No chapters match your filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveUnit('All');
                    setClassFilter('All');
                    setWeightageFilter('All');
                  }}
                  className="mt-3 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-7">
                {groupedChapters.map(([unitTitle, unitChapters]) => (
                  <div key={unitTitle} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
                      <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                        {unitTitle}
                      </h3>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {unitChapters.length} chapters
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {unitChapters.map((ch) => {
                        const cStat = stats.byChapter[ch.id] || { total: 0, solved: 0, correct: 0 };
                        const pct = cStat.total > 0 ? Math.round((cStat.solved / cStat.total) * 100) : 0;
                        const pdfDocs = PARSED_NOTES[ch.id] || [];
                        const totalPdfPages = pdfDocs.reduce((sum, d) => sum + (d.pageCount || 0), 0);
                        const statusLabel =
                          cStat.total > 0 && cStat.solved >= cStat.total
                            ? 'Completed'
                            : cStat.solved > 0
                              ? 'In Progress'
                              : cStat.total > 0
                                ? `${cStat.total} PYQs`
                                : 'Notes Ready';

                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => onOpenChapter(ch.id)}
                            className="group text-left h-full p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary-container/25 dark:hover:bg-dark-primary-container/20 hover:-translate-y-0.5 transition-all duration-hover-color flex flex-col justify-between gap-4"
                          >
                            <div className="flex flex-col gap-2 w-full">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                                  Chapter {ch.number} · Cl. {ch.classLevel}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full font-mono text-[11px] ${
                                    statusLabel === 'Completed'
                                      ? 'bg-success/15 text-success'
                                      : ch.weightage === 'High'
                                        ? 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
                                        : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                  }`}
                                >
                                  {statusLabel === 'Completed' ? 'Completed' : ch.weightage === 'High' ? 'High Yield' : ch.weightage}
                                </span>
                              </div>

                              <h4 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors">
                                {ch.name}
                              </h4>

                              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                {totalPdfPages > 0 ? `${totalPdfPages} Pages PDF · ` : ''}
                                {ch.formulas.length} Formulas · {ch.avgQuestions} / paper
                              </p>

                              {/* Topic chips preview */}
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {ch.topics.slice(0, 3).map((t) => (
                                  <span
                                    key={t}
                                    className="px-2 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container text-[11px] font-body text-light-on-surface-variant dark:text-dark-on-surface-variant"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="w-full flex flex-col gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                              {cStat.total > 0 && (
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 h-1.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        pct === 100
                                          ? 'bg-success'
                                          : 'bg-light-primary dark:bg-dark-primary'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                                    {cStat.solved}/{cStat.total}
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center justify-between text-light-primary dark:text-dark-primary group-hover:text-light-secondary dark:group-hover:text-dark-secondary transition-colors">
                                <span className="font-label text-label-md">
                                  {cStat.total > 0
                                    ? totalPdfPages > 0
                                      ? 'Solve PYQs & PDF Notes'
                                      : 'Solve PYQs & Notes'
                                    : 'Open PDF & Formula Notes'}
                                </span>
                                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Year-wise / Shift-wise Archive View */}
        {mode === 'years' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              {years.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setActiveYear(yr)}
                  className={`px-4 py-1.5 rounded-full font-mono text-label-md transition-colors ${
                    activeYear === yr
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-secondary dark:hover:border-dark-secondary'
                  }`}
                >
                  {yr === 'All' ? 'All Years (2021–2025)' : yr}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sessionsWithStats.map((sess) => (
                <article
                  key={sess.id}
                  className="group p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary-container/20 dark:hover:bg-dark-primary-container/15 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {sess.year} · {sess.session}
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {sess.total} Qs
                      </span>
                    </div>
                    <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                      JEE Main {sess.label}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2 py-0.5 rounded bg-light-primary-container/60 dark:bg-dark-primary-container/50 text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px]">
                        P: {sess.phy}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-light-secondary-container/70 dark:bg-dark-secondary-container/50 text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-[11px]">
                        C: {sess.chem}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-light-tertiary-container/80 dark:bg-dark-tertiary-container/50 text-light-on-tertiary-container dark:text-dark-on-tertiary-container font-mono text-[11px]">
                        M: {sess.math}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      <span>{sess.pct}% Solved</span>
                      <span>
                        {sess.solved} / {sess.total}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSession(sess.id)}
                        className="flex-1 px-3 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-md"
                      >
                        Practice Shift
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onStartMock({
                            title: `JEE Main ${sess.label}`,
                            questionIds: questions.filter((q) => q.sessionId === sess.id).map((q) => q.id),
                            durationMins: Math.max(15, sess.total * 2),
                          })
                        }
                        className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors font-label text-label-md"
                      >
                        Timed
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Timed Mock Tests Strip (Stitch 2-column action cards) */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Timed Mock Tests
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              NTA JEE Main 2025 CBT simulations with question palette, +4/−1 marking, and instant percentile estimator.
            </p>
          </div>
          {lastMock && (
            <span className="font-mono text-label-md text-light-secondary dark:text-dark-secondary tabular-nums">
              Last Mock: {lastMock.score} / {lastMock.maxScore}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <article className="group p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-secondary dark:hover:border-dark-secondary hover:bg-light-secondary-container/20 dark:hover:bg-dark-secondary-container/15 transition-colors flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                  FULL SYLLABUS · 2025 NTA PATTERN
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  180 Mins · 75 Qs
                </span>
              </div>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-secondary dark:group-hover:text-dark-secondary transition-colors">
                Full JEE Main CBT Mock #01
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                25 Physics + 25 Chemistry + 25 Mathematics (20 MCQ + 5 Numerical each). Exact 300-mark NTA evaluation.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <Timer className="w-4 h-4" />
                Live timer &amp; palette
              </span>
              <button
                type="button"
                onClick={() =>
                  onStartMock({
                    title: 'Full JEE Main CBT Mock #01',
                    questionIds: questions.map((q) => q.id),
                    durationMins: 180,
                  })
                }
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-lg"
              >
                Start Mock
              </button>
            </div>
          </article>

          <article className="group p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-secondary dark:hover:border-dark-secondary hover:bg-light-secondary-container/20 dark:hover:bg-dark-secondary-container/15 transition-colors flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-sm text-light-primary dark:text-dark-primary">
                  HIGH-YIELD SPRINT · MIXED PCM
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  45 Mins · 15 Qs
                </span>
              </div>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface group-hover:text-light-secondary dark:group-hover:text-dark-secondary transition-colors">
                High-Weightage Speed Drill
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                5 rapid-fire JEE Main questions each from Physics, Chemistry &amp; Maths to build exam-day accuracy.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onOpenBot('Give me a 10-minute rapid revision strategy for JEE Main Physics, Chemistry, and Maths high-weightage chapters.')}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary dark:text-dark-primary hover:text-light-secondary dark:hover:text-dark-secondary transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Ask Gemini Strategy
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = questions.filter((q) => q.subject === 'physics').slice(0, 5);
                  const c = questions.filter((q) => q.subject === 'chemistry').slice(0, 5);
                  const m = questions.filter((q) => q.subject === 'maths').slice(0, 5);
                  onStartMock({
                    title: 'High-Weightage Speed Drill (PCM)',
                    questionIds: [...p, ...c, ...m].map((q) => q.id),
                    durationMins: 45,
                  });
                }}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-lg"
              >
                Start Sprint
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
