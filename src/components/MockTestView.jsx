import React, { useEffect, useMemo, useState } from 'react';
import {
  Timer,
  Flag,
  CheckCircle2,
  XCircle,
  Sparkles,
  Play,
  RotateCcw,
  Award,
  SlidersHorizontal,
  ArrowLeft,
} from 'lucide-react';
import { MathText } from './MathText';
import { checkAnswer, estimatePercentile } from '../data/questions';
import { SUBJECTS } from '../data/syllabus';

function formatTimer(totalSec) {
  const s = Math.max(0, totalSec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
}

export function MockTestView({
  allQuestions,
  activeMock, // { title, questionIds, durationMins } | null
  mockHistory,
  onStartMock,
  onExitMock,
  onCompleteMock,
  onAskGeminiQuestion,
}) {
  // Setup builder state when activeMock is null
  const [selectedSubjects, setSelectedSubjects] = useState(['physics', 'chemistry', 'maths']);
  const [customCount, setCustomCount] = useState(15);
  const [customMins, setCustomMins] = useState(45);

  // Active CBT state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState({});
  const [markedSet, setMarkedSet] = useState(() => new Set());
  const [visitedSet, setVisitedSet] = useState(() => new Set([0]));
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const mockQuestions = useMemo(() => {
    if (!activeMock) return [];
    const byId = new Map(allQuestions.map((q) => [q.id, q]));
    return activeMock.questionIds.map((id) => byId.get(id)).filter(Boolean);
  }, [activeMock, allQuestions]);

  // Reset CBT state whenever a new mock starts
  useEffect(() => {
    if (!activeMock) return;
    setCurrentIdx(0);
    setResponses({});
    setMarkedSet(new Set());
    setVisitedSet(new Set([0]));
    setSecondsLeft(activeMock.durationMins * 60);
    setSubmitted(false);
  }, [activeMock]);

  // Countdown timer
  useEffect(() => {
    if (!activeMock || submitted) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeMock, submitted]);

  const results = useMemo(() => {
    if (!submitted || mockQuestions.length === 0) return null;
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const perSubject = {
      physics: { total: 0, correct: 0, wrong: 0, score: 0 },
      chemistry: { total: 0, correct: 0, wrong: 0, score: 0 },
      maths: { total: 0, correct: 0, wrong: 0, score: 0 },
    };

    for (const q of mockQuestions) {
      perSubject[q.subject].total += 1;
      const ans = responses[q.id];
      if (ans === undefined || String(ans).trim() === '') {
        unattempted += 1;
      } else if (checkAnswer(q, ans)) {
        correct += 1;
        perSubject[q.subject].correct += 1;
        perSubject[q.subject].score += 4;
      } else {
        wrong += 1;
        perSubject[q.subject].wrong += 1;
        perSubject[q.subject].score -= 1;
      }
    }

    const score = correct * 4 - wrong;
    const maxScore = mockQuestions.length * 4;
    const scaled300 = maxScore > 0 ? Math.round((Math.max(0, score) / maxScore) * 300) : 0;
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

    return {
      score,
      maxScore,
      correct,
      wrong,
      unattempted,
      accuracy,
      percentile: estimatePercentile(scaled300),
      perSubject,
    };
  }, [submitted, mockQuestions, responses]);

  // Save result to mockHistory once upon submit
  const savedRef = React.useRef(null);
  useEffect(() => {
    if (submitted && results && activeMock && savedRef.current !== activeMock.title + activeMock.durationMins + mockQuestions.length) {
      savedRef.current = activeMock.title + activeMock.durationMins + mockQuestions.length;
      onCompleteMock({
        id: `mock-${Date.now()}`,
        title: activeMock.title,
        date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        score: results.score,
        maxScore: results.maxScore,
        correct: results.correct,
        wrong: results.wrong,
        accuracy: results.accuracy,
        percentile: results.percentile,
      });
    }
  }, [submitted, results, activeMock, mockQuestions.length, onCompleteMock]);

  const jumpTo = (idx) => {
    setCurrentIdx(idx);
    setVisitedSet((prev) => new Set(prev).add(idx));
  };

  // ---------------- MOCK TEST HUB / BUILDER ----------------
  if (!activeMock) {
    const toggleSubj = (id) => {
      setSelectedSubjects((prev) =>
        prev.includes(id)
          ? prev.length > 1
            ? prev.filter((x) => x !== id)
            : prev
          : [...prev, id]
      );
    };

    const launchCustom = () => {
      const pool = allQuestions.filter((q) => selectedSubjects.includes(q.subject));
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(customCount, pool.length));
      onStartMock({
        title: `Custom JEE Main Mock (${selectedSubjects.map((s) => s[0].toUpperCase()).join('+')} · ${shuffled.length} Qs)`,
        questionIds: shuffled.map((q) => q.id),
        durationMins: customMins,
      });
    };

    return (
      <div className="flex flex-col gap-8 animate-enter">
        <div className="pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <p className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
            NTA JEE MAIN 2025 FORMAT · +4 / −1 MARKING
          </p>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-1">
            Timed CBT Mock Tests
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl mt-1">
            Simulate the real computer-based JEE Main interface with countdown timer, question status palette, Mark for Review, and instant percentile estimation.
          </p>
        </div>

        {/* Preset Mocks */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              tag: 'FULL PAPER',
              title: 'Full JEE Main Mock #01',
              meta: '75 Qs · 180 Mins · 300 Marks',
              desc: '25 Physics + 25 Chemistry + 25 Mathematics (20 MCQ + 5 Numerical each).',
              ids: allQuestions.map((q) => q.id),
              mins: 180,
            },
            {
              tag: 'PHYSICS SPRINT',
              title: 'Physics Full Set',
              meta: '25 Qs · 60 Mins · 100 Marks',
              desc: 'Mechanics, Thermo, Electrodynamics, Optics & Modern Physics.',
              ids: allQuestions.filter((q) => q.subject === 'physics').map((q) => q.id),
              mins: 60,
            },
            {
              tag: 'CHEMISTRY SPRINT',
              title: 'Chemistry Full Set',
              meta: '25 Qs · 45 Mins · 100 Marks',
              desc: 'Physical, Inorganic & Organic JEE Main rapid test.',
              ids: allQuestions.filter((q) => q.subject === 'chemistry').map((q) => q.id),
              mins: 45,
            },
            {
              tag: 'MATHS SPRINT',
              title: 'Mathematics Full Set',
              meta: '25 Qs · 75 Mins · 100 Marks',
              desc: 'Algebra, Calculus, Coordinate, Vectors & 3D + Probability.',
              ids: allQuestions.filter((q) => q.subject === 'maths').map((q) => q.id),
              mins: 75,
            },
          ].map((preset) => (
            <article
              key={preset.title}
              className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-[11px] text-light-secondary dark:text-dark-secondary">
                  {preset.tag}
                </span>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {preset.title}
                </h2>
                <p className="font-mono text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                  {preset.meta}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {preset.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartMock({
                    title: preset.title,
                    questionIds: preset.ids,
                    durationMins: preset.mins,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-md"
              >
                <Play className="w-4 h-4" /> Start CBT
              </button>
            </article>
          ))}
        </div>

        {/* Custom Test Generator (like ExamSIDE personalized mock tests!) */}
        <section className="p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-light-primary dark:text-dark-primary" />
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Build a Custom Mock Test
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select Subjects
              </span>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map((s) => {
                  const active = selectedSubjects.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleSubj(s.id)}
                      className={`px-3 py-1.5 rounded-full font-label text-label-md border transition-colors ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Number of Questions: <strong className="font-mono">{customCount}</strong>
              </span>
              <input
                type="range"
                min={5}
                max={Math.min(75, allQuestions.filter((q) => selectedSubjects.includes(q.subject)).length || 25)}
                step={5}
                value={customCount}
                onChange={(e) => setCustomCount(Number(e.target.value))}
                className="accent-light-primary"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Duration (Minutes): <strong className="font-mono">{customMins} min</strong>
              </span>
              <input
                type="range"
                min={10}
                max={180}
                step={5}
                value={customMins}
                onChange={(e) => setCustomMins(Number(e.target.value))}
                className="accent-light-secondary"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={launchCustom}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-lg"
            >
              <Play className="w-4 h-4" /> Launch Custom CBT
            </button>
          </div>
        </section>

        {/* Recent Attempts */}
        {mockHistory.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Recent Mock History
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {mockHistory.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {m.title}
                    </p>
                    <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {m.date} · {m.accuracy}% acc · Est. {m.percentile} %ile
                    </p>
                  </div>
                  <span className="font-headline text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                    {m.score}/{m.maxScore}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ---------------- RESULTS & REVIEW ----------------
  if (submitted && results) {
    return (
      <div className="flex flex-col gap-7 animate-enter">
        <div className="p-6 rounded-lg border border-light-primary/40 bg-light-primary-container/25 dark:bg-dark-primary-container/20 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                  CBT SCORECARD · {activeMock.title}
                </p>
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {results.score} / {results.maxScore} Marks
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onStartMock(activeMock)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-label text-label-md"
              >
                <RotateCcw className="w-4 h-4" /> Retake
              </button>
              <button
                type="button"
                onClick={onExitMock}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Back to Mocks
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ['Est. Percentile', `${results.percentile}%ile`, 'text-light-secondary dark:text-dark-secondary'],
              ['Accuracy', `${results.accuracy}%`, 'text-light-primary dark:text-dark-primary'],
              ['Correct (+4)', results.correct, 'text-success'],
              ['Wrong (−1)', results.wrong, 'text-light-error dark:text-dark-error'],
            ].map(([lbl, val, cls]) => (
              <div
                key={lbl}
                className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
              >
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lbl}
                </span>
                <p className={`font-headline text-headline-md tabular-nums ${cls}`}>{val}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SUBJECTS.map((s) => {
            const st = results.perSubject[s.id];
            if (st.total === 0) return null;
            return (
              <div
                key={s.id}
                className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-1.5"
              >
                <div className="flex justify-between items-center">
                  <span className="font-title text-title-md">{s.name}</span>
                  <span className="font-mono text-label-md text-light-primary dark:text-dark-primary tabular-nums">
                    {st.score} / {st.total * 4}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {st.correct} correct · {st.wrong} wrong · {st.total - st.correct - st.wrong} skipped
                </p>
              </div>
            );
          })}
        </div>

        {/* Solution Review */}
        <div className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-sm">Question-by-Question Review</h2>
          {mockQuestions.map((q, i) => {
            const ans = responses[q.id];
            const skipped = ans === undefined || String(ans).trim() === '';
            const ok = !skipped && checkAnswer(q, ans);
            return (
              <article
                key={q.id}
                className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-label-md font-semibold">Q{i + 1}</span>
                    <span className="font-mono text-[11px] text-light-secondary dark:text-dark-secondary uppercase">
                      {q.subject}
                    </span>
                    {skipped ? (
                      <span className="px-2 py-0.5 rounded-full bg-light-surface-container font-mono text-[11px]">
                        Skipped (0)
                      </span>
                    ) : ok ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success/15 text-success font-mono text-[11px]">
                        <CheckCircle2 className="w-3 h-3" /> +4
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-mono text-[11px]">
                        <XCircle className="w-3 h-3" /> −1
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onAskGeminiQuestion(q, ans)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Ask Gemini
                  </button>
                </div>
                <div className="font-body text-body-md">
                  <MathText text={q.prompt} />
                </div>
                <div className="p-3 rounded bg-light-primary-container/20 dark:bg-dark-primary-container/15 text-body-md">
                  <p className="font-mono text-[11px] text-light-primary dark:text-dark-primary mb-1">
                    Your Answer: {skipped ? '—' : ans} · Correct: {q.answer}
                  </p>
                  <MathText text={q.solution} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- LIVE CBT INTERFACE ----------------
  const q = mockQuestions[currentIdx];
  const isMarked = markedSet.has(currentIdx);
  const currentAns = q ? responses[q.id] ?? '' : '';

  const answeredCount = mockQuestions.filter((item) => {
    const v = responses[item.id];
    return v !== undefined && String(v).trim() !== '';
  }).length;

  return (
    <div className="flex flex-col gap-5 animate-enter">
      {/* Top Exam Bar */}
      <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitMock}
            className="p-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary"
            title="Exit Mock"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {activeMock.title}
            </h1>
            <p className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Answered: {answeredCount} / {mockQuestions.length} · Marked: {markedSet.size}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-mono text-label-lg tabular-nums ${
              secondsLeft < 300
                ? 'bg-light-error-container text-light-on-error-container'
                : 'bg-light-tertiary-container dark:bg-dark-tertiary-container text-light-on-tertiary-container dark:text-dark-on-tertiary-container'
            }`}
          >
            <Timer className="w-4 h-4" />
            {formatTimer(secondsLeft)}
          </div>
          <button
            type="button"
            onClick={() => setSubmitted(true)}
            className="px-4 py-2 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-90 font-label text-label-md"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* Main Split: Question Area + NTA Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
        {q && (
          <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
            <div className="px-5 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-label-lg font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                  Question {currentIdx + 1} of {mockQuestions.length}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px] uppercase">
                  {q.subject} · {q.type}
                </span>
              </div>
              <span className="font-mono text-[11px] text-success">+4 / −1</span>
            </div>

            <div className="p-6 flex flex-col gap-6 min-h-[280px]">
              <div className="font-body text-[16px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                <MathText text={q.prompt} />
              </div>

              {q.type === 'mcq' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt) => {
                    const selected = currentAns === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setResponses((r) => ({ ...r, [q.id]: opt.id }))}
                        className={`flex items-start gap-3 p-3.5 rounded-md border text-left transition-colors ${
                          selected
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary-container/50 dark:bg-dark-primary-container/35 ring-1 ring-light-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center font-mono text-label-md border ${
                            selected
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                              : 'border-light-outline-variant dark:border-dark-outline-variant'
                          }`}
                        >
                          {opt.id}
                        </span>
                        <div className="pt-0.5 font-body text-body-md">
                          <MathText text={opt.text} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={currentAns}
                    onChange={(e) => setResponses((r) => ({ ...r, [q.id]: e.target.value }))}
                    placeholder="Type numerical answer..."
                    className="w-52 px-3 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono text-body-lg tabular-nums focus:outline-none focus:border-light-primary"
                  />
                  {q.unit && <span className="font-mono text-label-lg">{q.unit}</span>}
                </div>
              )}
            </div>

            {/* NTA Action Buttons */}
            <div className="px-5 py-4 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMarkedSet((prev) => {
                      const next = new Set(prev);
                      if (next.has(currentIdx)) next.delete(currentIdx);
                      else next.add(currentIdx);
                      return next;
                    });
                    if (currentIdx < mockQuestions.length - 1) jumpTo(currentIdx + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-tertiary dark:border-dark-tertiary text-light-tertiary dark:text-dark-tertiary font-label text-label-md"
                >
                  <Flag className="w-3.5 h-3.5" />
                  {isMarked ? 'Unmark & Next' : 'Mark for Review & Next'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setResponses((r) => {
                      const next = { ...r };
                      delete next[q.id];
                      return next;
                    })
                  }
                  className="px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md"
                >
                  Clear Response
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (currentIdx < mockQuestions.length - 1) jumpTo(currentIdx + 1);
                }}
                disabled={currentIdx === mockQuestions.length - 1}
                className="px-5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40 font-label text-label-md"
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* Question Palette */}
        <aside className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-4">
          <h2 className="font-title text-title-md">Question Palette</h2>

          <div className="grid grid-cols-5 gap-2">
            {mockQuestions.map((item, idx) => {
              const hasAns = responses[item.id] !== undefined && String(responses[item.id]).trim() !== '';
              const marked = markedSet.has(idx);
              const visited = visitedSet.has(idx);
              const isCur = idx === currentIdx;

              let cls =
                'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant';
              if (marked && hasAns) cls = 'bg-brand-purple text-white border-brand-purple';
              else if (marked) cls = 'bg-warning text-white border-warning';
              else if (hasAns) cls = 'bg-success text-white border-success';
              else if (visited)
                cls =
                  'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container border-light-secondary/40';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpTo(idx)}
                  className={`h-9 rounded font-mono text-label-sm tabular-nums border transition-transform ${cls} ${
                    isCur ? 'ring-2 ring-offset-1 ring-light-primary dark:ring-dark-primary scale-105' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-success inline-block" /> Answered
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-light-secondary-container border border-light-secondary/40 inline-block" /> Not Answered
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-warning inline-block" /> Marked
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-brand-purple inline-block" /> Ans &amp; Marked
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
