import React from 'react';
import { BrandMark } from './BrandMark';

export function Footer({ onNavigate }) {
  return (
    <footer className="w-full border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low transition-colors duration-theme-switch mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <BrandMark size={34} />
            <div>
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface block leading-tight">
                JEE EXCILENe
              </span>
              <span className="font-mono text-[11px] text-light-secondary dark:text-dark-secondary">
                Strictly JEE Main · NTA Pattern
              </span>
            </div>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
            Minimal, distraction-free JEE Main chapter-wise PYQs, shift archives, formula sheets, and timed CBT mocks.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Quick Sections
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
            {[
              ['chapters', 'Chapter-wise PYQs'],
              ['years', 'Year-wise Shifts'],
              ['mock', 'NTA Mock Tests'],
              ['bookmarks', 'Saved Questions'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
          <p className="font-mono text-[11px] text-light-outline dark:text-dark-outline pt-2">
            2025 NTA Format · 75 Qs · 300 Marks · 180 Mins
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end justify-between gap-3">
          <div className="flex flex-col md:items-end gap-1">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Focused PYQ Practice
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant md:text-right">
              Track your accuracy, bookmark tricky problems, and simulate NTA exam conditions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mock')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors duration-hover-color font-label text-label-lg"
          >
            <span>Start Mock Test</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
