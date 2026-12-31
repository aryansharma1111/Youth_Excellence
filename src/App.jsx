import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { DashboardView } from './components/DashboardView';
import { ChapterPractice } from './components/ChapterPractice';
import { MockTestView } from './components/MockTestView';
import { BookmarksView } from './components/BookmarksView';
import { ProfileModal } from './components/ProfileModal';
import { AuthPage } from './components/AuthPage';
import { GeneralChatBot } from './components/GeneralChatBot';
import { useStore } from './hooks/useStore';
import { CHAPTERS, EXAM_SESSIONS } from './data/syllabus';
import { ALL_QUESTIONS } from './data/questions';

export default function App() {
  const {
    state,
    toggleTheme,
    recordAttempt,
    clearAttempt,
    toggleBookmark,
    saveNote,
    addMockResult,
    updateProfile,
    updateGeminiConfig,
    resetProgress,
    registerUser,
    loginUser,
    logoutUser,
  } = useStore();

  // Views: 'chapters' | 'years' | 'practice' | 'mock' | 'bookmarks' | 'auth'
  const [activeView, setActiveView] = useState('chapters');
  const [authMode, setAuthMode] = useState('login');
  const [practiceTarget, setPracticeTarget] = useState(null); // { type: 'chapter'|'session', id }
  const [activeMock, setActiveMock] = useState(null); // { title, questionIds, durationMins }
  const [profileOpen, setProfileOpen] = useState(false);
  const [serverHasKey, setServerHasKey] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((health) => {
        if (health) setServerHasKey(Boolean(health.hasServerKey));
      })
      .catch(() => {});
  }, []);

  const handleNavigate = useCallback((view) => {
    setActiveView(view);
    if (view !== 'practice') setPracticeTarget(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenAuth = useCallback((mode = 'login') => {
    setAuthMode(mode);
    setActiveView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenChapter = useCallback((chapterId) => {
    setPracticeTarget({ type: 'chapter', id: chapterId });
    setActiveView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenSession = useCallback((sessionId) => {
    setPracticeTarget({ type: 'session', id: sessionId });
    setActiveView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartMock = useCallback((mockSpec) => {
    setActiveMock(mockSpec);
    setActiveView('mock');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const practiceData = useMemo(() => {
    if (!practiceTarget) return null;
    if (practiceTarget.type === 'chapter') {
      const chapter = CHAPTERS.find((c) => c.id === practiceTarget.id);
      if (!chapter) return null;
      return {
        title: chapter.name,
        subtitle: `JEE MAIN · ${chapter.subject.toUpperCase()} · ${chapter.unit.toUpperCase()} · CLASS ${chapter.classLevel}`,
        chapter,
        questions: ALL_QUESTIONS.filter((q) => q.chapterId === chapter.id),
      };
    }
    const sess = EXAM_SESSIONS.find((s) => s.id === practiceTarget.id);
    if (!sess) return null;
    return {
      title: `JEE Main ${sess.label}`,
      subtitle: `YEAR-WISE SHIFT ARCHIVE · ${sess.year} · ${sess.session.toUpperCase()}`,
      chapter: null,
      questions: ALL_QUESTIONS.filter((q) => q.sessionId === sess.id),
    };
  }, [practiceTarget]);

  if (!state.authUser) {
    return (
      <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background transition-colors duration-theme-switch px-4 sm:px-page-margin py-6">
        <AuthPage
          initialMode={authMode}
          onLogin={loginUser}
          onRegister={registerUser}
          onSuccess={() => handleNavigate('chapters')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background transition-colors duration-theme-switch">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        theme={state.theme}
        onToggleTheme={toggleTheme}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={handleOpenAuth}
        authUser={state.authUser}
        bookmarkCount={state.bookmarks.length}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-page-margin py-8 sm:py-10 pb-24">
        {(activeView === 'chapters' || activeView === 'years') && (
          <DashboardView
            mode={activeView}
            onModeChange={(m) => handleNavigate(m)}
            profile={state.profile}
            questions={ALL_QUESTIONS}
            attempts={state.attempts}
            bookmarks={state.bookmarks}
            mockHistory={state.mockHistory}
            onOpenChapter={handleOpenChapter}
            onOpenSession={handleOpenSession}
            onStartMock={handleStartMock}
          />
        )}

        {activeView === 'practice' && practiceData && (
          <ChapterPractice
            title={practiceData.title}
            subtitle={practiceData.subtitle}
            chapter={practiceData.chapter}
            questions={practiceData.questions}
            attempts={state.attempts}
            bookmarks={state.bookmarks}
            notes={state.notes}
            onBack={() => handleNavigate(practiceTarget?.type === 'session' ? 'years' : 'chapters')}
            onRecordAttempt={recordAttempt}
            onClearAttempt={clearAttempt}
            onToggleBookmark={toggleBookmark}
            onSaveNote={saveNote}
          />
        )}

        {activeView === 'mock' && (
          <MockTestView
            allQuestions={ALL_QUESTIONS}
            activeMock={activeMock}
            mockHistory={state.mockHistory}
            onStartMock={handleStartMock}
            onExitMock={() => setActiveMock(null)}
            onCompleteMock={addMockResult}
          />
        )}

        {activeView === 'bookmarks' && (
          <BookmarksView
            allQuestions={ALL_QUESTIONS}
            bookmarks={state.bookmarks}
            notes={state.notes}
            onToggleBookmark={toggleBookmark}
            onOpenChapter={handleOpenChapter}
          />
        )}

        {activeView === 'auth' && (
          <AuthPage
            initialMode={authMode}
            onLogin={loginUser}
            onRegister={registerUser}
            onSuccess={() => handleNavigate('chapters')}
            onBackToPortal={() => handleNavigate('chapters')}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={state.profile}
        onUpdateProfile={updateProfile}
        allQuestions={ALL_QUESTIONS}
        attempts={state.attempts}
        bookmarks={state.bookmarks}
        mockHistory={state.mockHistory}
        onResetProgress={resetProgress}
        authUser={state.authUser}
        onLogout={logoutUser}
        onOpenAuth={handleOpenAuth}
      />

      <GeneralChatBot
        geminiConfig={state.gemini}
        onUpdateGeminiConfig={updateGeminiConfig}
        serverHasKey={serverHasKey}
      />
    </div>
  );
}
