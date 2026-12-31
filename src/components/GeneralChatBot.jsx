import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  Send,
  Settings2,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { MathText } from './MathText';

const SAMPLE_QUESTIONS = [
  'Why is the sky blue?',
  'What is the difference between speed and velocity?',
  'How does photosynthesis work?',
  'What is Newton’s third law?',
];

const INITIAL_MESSAGE = {
  id: 'welcome-general',
  role: 'assistant',
  text: 'Hi! I am your **General Q&A Assistant**.\n\nAsk me any general knowledge, science, or conceptual question and I will give you a clear, accurate answer.',
};

export function GeneralChatBot({ geminiConfig, onUpdateGeminiConfig, serverHasKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draftKey, setDraftKey] = useState(geminiConfig?.apiKey || '');
  const [draftModel, setDraftModel] = useState(
    geminiConfig?.model && geminiConfig.model !== 'gemini-2.5-pro'
      ? geminiConfig.model
      : 'gemini-2.5-flash'
  );
  const bottomRef = useRef(null);

  useEffect(() => {
    setDraftKey(geminiConfig?.apiKey || '');
    setDraftModel(
      geminiConfig?.model && geminiConfig.model !== 'gemini-2.5-pro'
        ? geminiConfig.model
        : 'gemini-2.5-flash'
    );
  }, [geminiConfig?.apiKey, geminiConfig?.model]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const isConnected = serverHasKey || Boolean(geminiConfig?.apiKey?.trim());

  const handleSaveSettings = (e) => {
    e.preventDefault();
    onUpdateGeminiConfig({
      apiKey: draftKey.trim(),
      model: draftModel,
    });
    setShowSettings(false);
    setError('');
  };

  const sendQuestion = async (questionText) => {
    const trimmed = String(questionText || '').trim();
    if (!trimmed || loading) return;

    setError('');
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (geminiConfig?.apiKey?.trim()) {
        headers['x-gemini-api-key'] = geminiConfig.apiKey.trim();
      }

      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome-general')
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const selectedModel =
        geminiConfig?.model && geminiConfig.model !== 'gemini-2.5-pro'
          ? geminiConfig.model
          : 'gemini-2.5-flash';

      const res = await fetch('/api/general-chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: selectedModel,
          messages: historyPayload,
        }),
      });

      const raw = await res.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          res.ok
            ? 'Received invalid response from chatbot server.'
            : `Chatbot server error (HTTP ${res.status}). Make sure the backend server is restarted.`
        );
      }

      if (!res.ok) {
        throw new Error(data?.message || `Request failed (${res.status})`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'No answer returned.',
        },
      ]);
    } catch (err) {
      const msg = err?.message || 'Unable to reach the chatbot server.';
      setError(msg);
      if (msg.toLowerCase().includes('api key')) {
        setShowSettings(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setError('');
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open General Q&A Chatbot"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors font-label text-label-lg"
      >
        <MessageSquare className="w-5 h-5" />
        <span>Ask a Question</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="General Q&A Chatbot"
      className="fixed bottom-5 right-5 z-40 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[82vh] flex flex-col rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
              General Q&amp;A Bot
            </h2>
            <p className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1">
              {isConnected ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-success" />
                  <span>General Questions Only · Ready</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3 text-warning" />
                  <span>API key required in Settings</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            aria-label="Chatbot settings"
            title="API & Model Settings"
            className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors"
          >
            <Settings2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Clear chat"
            title="Clear chat"
            className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close chatbot"
            className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional Settings Drawer */}
      {showSettings && (
        <form
          onSubmit={handleSaveSettings}
          className="p-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2.5"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              API Key (optional if set in .env)
            </span>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza... or gsk_..."
              className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono text-label-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Model
            </span>
            <select
              value={draftModel}
              onChange={(e) => setDraftModel(e.target.value)}
              className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono text-label-sm"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (Recommended)</option>
              <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite (Lite)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="px-3 py-1 rounded font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-body-sm leading-relaxed ${
              m.role === 'user'
                ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'self-start bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60'
            }`}
          >
            {m.role === 'user' ? (
              <p className="whitespace-pre-wrap">{m.text}</p>
            ) : (
              <MathText text={m.text} />
            )}
          </div>
        ))}

        {messages.length === 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendQuestion(q)}
                className="text-left px-2.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary font-body text-[12px] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="self-start px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-label-sm">
            Answering...
          </div>
        )}

        {error && (
          <div className="px-3 py-2 rounded-md border border-light-error/40 bg-light-error-container/50 text-light-on-error-container font-body text-[12px]">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a general question..."
          className="flex-1 px-3 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-body text-body-sm focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          aria-label="Send question"
          className="w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center disabled:opacity-50 hover:opacity-95 transition-opacity shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
