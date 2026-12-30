import React, { useState } from 'react';
import { Bookmark, Trash2, Sparkles, ArrowRight } from 'lucide-react';
import { MathText } from './MathText';
import { CHAPTERS } from '../data/syllabus';

export function BookmarksView({
  allQuestions,
  bookmarks,
  notes,
  onToggleBookmark,
  onOpenChapter,
  onAskGeminiQuestion,
}) {
  const [subjFilter, setSubjFilter] = useState('all');

  const savedQuestions = allQuestions.filter(
    (q) => bookmarks.includes(q.id) && (subjFilter === 'all' || q.subject === subjFilter)
  );

  const chapterById = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <p className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
            REVISION NOTEBOOK
          </p>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-0.5">
            Bookmarked JEE Main Questions
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Flag tough PYQs while practicing so you can revise them rapidly before exam day.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['all', 'All'],
            ['physics', 'Physics'],
            ['chemistry', 'Chemistry'],
            ['maths', 'Maths'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubjFilter(id)}
              className={`px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${
                subjFilter === id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {savedQuestions.length === 0 ? (
        <div className="p-12 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            No saved questions yet
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            Tap the bookmark icon on any Physics, Chemistry, or Mathematics PYQ to build your personal revision sheet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {savedQuestions.map((q) => {
            const ch = chapterById[q.chapterId];
            return (
              <article
                key={q.id}
                className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-[11px] uppercase">
                      {q.subject}
                    </span>
                    <span className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
                      {ch?.name || q.topic}
                    </span>
                    <span className="font-mono text-[11px] text-light-outline dark:text-dark-outline">
                      {q.examLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAskGeminiQuestion(q)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Ask Gemini
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      title="Remove bookmark"
                      className="p-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  <MathText text={q.prompt} />
                </div>

                {notes[q.id] && (
                  <div className="p-3 rounded bg-light-tertiary-container/30 dark:bg-dark-tertiary-container/25 border border-light-tertiary/30 text-body-md">
                    <span className="font-mono text-[11px] text-light-tertiary dark:text-dark-tertiary block mb-0.5">
                      Your Note:
                    </span>
                    {notes[q.id]}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-mono text-label-sm text-success">
                    Answer: {q.type === 'mcq' ? `Option ${q.answer}` : q.answer}
                  </span>
                  {ch && (
                    <button
                      type="button"
                      onClick={() => onOpenChapter(ch.id)}
                      className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary hover:text-light-secondary"
                    >
                      Open Chapter <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
