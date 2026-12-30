import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { DashboardView } from './components/DashboardView';
import { ChapterPractice } from './components/ChapterPractice';
import { MockTestView } from './components/MockTestView';
import { BookmarksView } from './components/BookmarksView';
import { ProfileModal } from './components/ProfileModal';
import { GeminiBotWidget } from './components/GeminiBotWidget';
import { useStore } from './hooks/useStore';
import { CHAPTERS, EXAM_SESSIONS } from './data/syllabus';
import { ALL_QUESTIONS } from './data/questions';
import { checkServerGeminiHealth } from './lib/gemini';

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
    setChatMessages,
    resetProgress,
  } = useStore();

  // Views: 'chapters' | 'years' | 'practice' | 'mock' | 'bookmarks' | 'tutor'
  const [activeView, setActiveView] = useState('chapters');
  const [practiceTarget, setPracticeTarget] = useState(null); // { type: 'chapter'|'session', id }
  const [activeMock, setActiveMock] = useState(null); // { title, questionIds, durationMins }
  const [profileOpen, setProfileOpen] = useState(false);
  const [botOpen, setBotOpen] = useState(false);
  const [serverHasKey, setServerHasKey] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState(null);

  useEffect(() => {
    checkServerGeminiHealth().then((health) => {
      setServerHasKey(Boolean(health?.hasServerKey));
    });
  }, []);

  const geminiConnected = serverHasKey || Boolean(state.gemini.apiKey?.trim());

  const handleNavigate = useCallback((view) => {
    setActiveView(view);
    if (view !== 'practice') setPracticeTarget(null);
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

  const openBotWithPrompt = useCallback(
    (promptText, autoSend = true) => {
      if (promptText) {
        setQueuedPrompt({ text: promptText, autoSend });
      }
      if (activeView !== 'tutor') {
        setBotOpen(true);
      }
    },
    [activeView]
  );

  const handleAskGeminiQuestion = useCallback(
    (question, userAttempt) => {
      const optionsBlock =
        question.type === 'mcq'
          ? '\nOptions:\n' + question.options.map((o) => `- (${o.id}) ${o.text}`).join('\n')
          : '';
      const attemptLine =
        userAttempt !== undefined && userAttempt !== null && String(userAttempt).trim() !== ''
          ? `\nMy attempt: ${userAttempt}`
          : '';
      const prompt = `Help me solve this JEE Main ${question.subject.toUpperCase()} (${question.topic}) question step-by-step and point out any common exam traps.\n\n**Question:** ${question.prompt}${optionsBlock}${attemptLine}\n**Official Answer:** ${question.answer}${question.unit ? ' ' + question.unit : ''}`;
      openBotWithPrompt(prompt, true);
    },
    [openBotWithPrompt]
  );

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

  return (
    <div className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background transition-colors duration-theme-switch">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        theme={state.theme}
        onToggleTheme={toggleTheme}
        onOpenProfile={() => setProfileOpen(true)}
        bookmarkCount={state.bookmarks.length}
        geminiConnected={geminiConnected}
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
            onOpenBot={(prompt) => openBotWithPrompt(prompt, Boolean(prompt))}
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
            onAskGeminiQuestion={handleAskGeminiQuestion}
            onOpenBotWithPrompt={(p) => openBotWithPrompt(p, true)}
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
            onAskGeminiQuestion={handleAskGeminiQuestion}
          />
        )}

        {activeView === 'bookmarks' && (
          <BookmarksView
            allQuestions={ALL_QUESTIONS}
            bookmarks={state.bookmarks}
            notes={state.notes}
            onToggleBookmark={toggleBookmark}
            onOpenChapter={handleOpenChapter}
            onAskGeminiQuestion={handleAskGeminiQuestion}
          />
        )}

        {activeView === 'tutor' && (
          <GeminiBotWidget
            fullPage
            isOpen
            onOpen={() => {}}
            onClose={() => {}}
            onCollapseToWidget={() => {
              handleNavigate('chapters');
              setBotOpen(true);
            }}
            messages={state.chatMessages}
            setMessages={setChatMessages}
            geminiConfig={state.gemini}
            onUpdateGeminiConfig={updateGeminiConfig}
            serverHasKey={serverHasKey}
            queuedPrompt={queuedPrompt}
            onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
          />
        )}
      </main>

      <Footer
        onOpenBot={() => openBotWithPrompt('', false)}
        onNavigate={handleNavigate}
      />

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
      />

      {activeView !== 'tutor' && (
        <GeminiBotWidget
          fullPage={false}
          isOpen={botOpen}
          onOpen={() => setBotOpen(true)}
          onClose={() => setBotOpen(false)}
          onExpandFullPage={() => {
            setBotOpen(false);
            handleNavigate('tutor');
          }}
          messages={state.chatMessages}
          setMessages={setChatMessages}
          geminiConfig={state.gemini}
          onUpdateGeminiConfig={updateGeminiConfig}
          serverHasKey={serverHasKey}
          queuedPrompt={queuedPrompt}
          onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
        />
      )}
    </div>
  );
}
