import React, { useState } from 'react';
import { X, RotateCcw, Download, LogOut, LogIn } from 'lucide-react';
import { estimatePercentile } from '../data/questions';

export function ProfileModal({
  open,
  onClose,
  profile,
  onUpdateProfile,
  allQuestions,
  attempts,
  bookmarks,
  mockHistory,
  onResetProgress,
  authUser,
  onLogout,
  onOpenAuth,
}) {
  const [tab, setTab] = useState('details');
  if (!open) return null;

  const initials = (profile.fullName || profile.name || 'JS')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalSolved = Object.keys(attempts).length;
  const totalCorrect = Object.values(attempts).filter((a) => a.isCorrect).length;
  const accuracy = totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;
  const scoreEst = totalSolved > 0 ? Math.round((accuracy / 100) * 260) : 0;

  const subjStats = ['physics', 'chemistry', 'maths'].map((id) => {
    const qs = allQuestions.filter((q) => q.subject === id);
    const solved = qs.filter((q) => attempts[q.id]).length;
    const correct = qs.filter((q) => attempts[q.id]?.isCorrect).length;
    const acc = solved > 0 ? Math.round((correct / solved) * 100) : 0;
    return {
      id,
      name: id === 'maths' ? 'Mathematics' : id[0].toUpperCase() + id.slice(1),
      total: qs.length,
      solved,
      acc,
      color:
        id === 'physics'
          ? 'bg-light-primary dark:bg-dark-primary'
          : id === 'chemistry'
            ? 'bg-light-secondary dark:bg-dark-secondary'
            : 'bg-light-tertiary dark:bg-dark-tertiary',
    };
  });

  const handleExport = () => {
    const blob = new Blob(
      [JSON.stringify({ profile, attempts, bookmarks, mockHistory }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jee-excilene-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-surface-dim/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center font-headline text-title-lg">
              {initials}
            </div>
            <div>
              <h2 id="profile-modal-title" className="font-headline text-headline-sm">
                {profile.fullName}
              </h2>
              <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {authUser?.email ? `${authUser.email} · ` : ''}JEE Main {profile.targetYear} · {profile.targetGoal}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-9 h-9 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:border-light-secondary hover:text-light-secondary transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant self-start">
          {[
            ['details', 'Personal Details'],
            ['analytics', 'Performance Analytics'],
            ['pyqs', 'PYQ Progress'],
            ['mocks', 'Mock Tests'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-1.5 rounded font-label text-label-md transition-colors ${
                tab === id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'details' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                First Name (Dashboard greeting)
              </span>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Full Name
              </span>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target Exam Year
              </span>
              <input
                type="text"
                value={profile.targetYear}
                onChange={(e) => onUpdateProfile({ targetYear: e.target.value })}
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Target Institute / Percentile
              </span>
              <input
                type="text"
                value={profile.targetGoal}
                onChange={(e) => onUpdateProfile({ targetGoal: e.target.value })}
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-body text-body-md"
              />
            </label>
          </div>
        )}

        {tab === 'analytics' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Accuracy
                </span>
                <p className="font-headline text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
                  {totalSolved > 0 ? `${accuracy}%` : '—'}
                </p>
              </div>
              <div className="p-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Projected %ile
                </span>
                <p className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
                  {totalSolved > 0 ? estimatePercentile(scoreEst) : '—'}
                </p>
              </div>
              <div className="p-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bookmarks
                </span>
                <p className="font-headline text-headline-md text-light-tertiary dark:text-dark-tertiary tabular-nums">
                  {bookmarks.length}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {subjStats.map((s) => (
                <div key={s.id} className="flex flex-col gap-1">
                  <div className="flex justify-between font-label text-label-md">
                    <span>{s.name}</span>
                    <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {s.solved}/{s.total} solved · {s.solved > 0 ? `${s.acc}% acc` : '0%'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className={`h-full rounded-full ${s.color} transition-all`}
                      style={{ width: `${s.acc}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'pyqs' && (
          <div className="flex flex-col gap-2.5">
            {subjStats.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between"
              >
                <div>
                  <p className="font-title text-title-md">{s.name} PYQs (2021–2025)</p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {s.solved} / {s.total} attempted
                  </p>
                </div>
                <span className="font-mono text-label-md text-success tabular-nums">
                  {s.solved > 0 ? `${s.acc}% Acc.` : 'Start'}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'mocks' && (
          <div className="flex flex-col gap-2.5">
            {mockHistory.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant py-4 text-center">
                No completed mocks yet. Launch one from the Mock Tests tab!
              </p>
            ) : (
              mockHistory.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between"
                >
                  <div>
                    <p className="font-title text-title-md">{m.title}</p>
                    <p className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {m.date} · {m.accuracy}% acc · Est. {m.percentile}%ile
                    </p>
                  </div>
                  <span className="font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                    {m.score} / {m.maxScore}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-light-primary"
            >
              <Download className="w-3.5 h-3.5" /> Export Progress JSON
            </button>
            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:border-light-secondary hover:text-light-secondary"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm hover:opacity-95"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In / Register
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Clear all solved PYQ history, bookmarks, notes, and mock results?')) {
                onResetProgress();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-error/40 text-light-error dark:text-dark-error font-label text-label-sm hover:bg-light-error-container/30"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Progress
          </button>
        </div>
      </div>
    </div>
  );
}
