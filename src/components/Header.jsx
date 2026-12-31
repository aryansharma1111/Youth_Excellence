import React from 'react';
import {
  BookOpen,
  CalendarDays,
  Bookmark,
  Timer,
  Moon,
  Sun,
  UserCircle2,
  LogIn,
  Menu,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

const NAV_ITEMS = [
  { id: 'chapters', label: 'Chapter-wise', icon: BookOpen },
  { id: 'years', label: 'Year-wise', icon: CalendarDays },
  { id: 'mock', label: 'Mock Tests', icon: Timer },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
];

export function Header({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenProfile,
  onOpenAuth,
  authUser,
  bookmarkCount,
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-low/95 backdrop-blur-sm transition-colors duration-theme-switch">
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin py-3 flex items-center justify-between gap-4">
        {/* Brand Lockup */}
        <button
          type="button"
          onClick={() => handleNav('chapters')}
          className="flex items-center gap-2.5 group text-left shrink-0"
        >
          <BrandMark size={40} />
          <div className="flex flex-col leading-tight">
            <span className="font-headline text-[17px] font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary dark:group-hover:text-dark-primary transition-colors duration-hover-color">
              JEE EXCILENe
            </span>
            <span className="font-mono text-[11px] font-medium text-light-secondary dark:text-dark-secondary">
              JEE Main PYQ Portal
            </span>
          </div>
        </button>

        {/* Primary Desktop Navigation */}
        <nav aria-label="Primary sections" className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id || (id === 'chapters' && activeView === 'practice');
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full font-label text-label-lg transition-colors duration-hover-color ${
                  isActive
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-secondary dark:hover:text-dark-secondary hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {id === 'bookmarks' && bookmarkCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary tabular-nums leading-none">
                    {bookmarkCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark and light mode"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-secondary dark:hover:border-dark-secondary hover:text-light-secondary dark:hover:text-dark-secondary transition-colors duration-hover-color"
          >
            {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          {authUser ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container hover:text-light-on-primary-container dark:hover:text-dark-on-primary-container transition-colors duration-hover-color font-label text-label-lg"
            >
              <UserCircle2 className="w-[18px] h-[18px]" />
              <span>{authUser.name || 'Profile'}</span>
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Open profile and analytics"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-hover-color"
              >
                <UserCircle2 className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 transition-opacity font-label text-label-lg"
              >
                <LogIn className="w-[16px] h-[16px]" />
                <span>Sign In</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
          >
            {mobileOpen ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-4 py-3 flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id || (id === 'chapters' && activeView === 'practice');
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-md font-label text-label-lg ${
                  isActive
                    ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {label}
                </span>
                {id === 'bookmarks' && bookmarkCount > 0 && (
                  <span className="font-mono text-label-sm tabular-nums">{bookmarkCount}</span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenProfile();
            }}
            className="sm:hidden flex items-center gap-2 px-3 py-2.5 rounded-md font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
          >
            <UserCircle2 className="w-4 h-4" />
            Profile &amp; Analytics
          </button>
          {!authUser && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth('login');
              }}
              className="sm:hidden flex items-center gap-2 px-3 py-2.5 rounded-md font-label text-label-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
            >
              <LogIn className="w-4 h-4" />
              Sign In / Register
            </button>
          )}
        </div>
      )}
    </header>
  );
}
