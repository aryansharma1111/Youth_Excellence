import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  X,
  Send,
  Settings,
  Trash2,
  ImagePlus,
  Loader2,
  KeyRound,
  Maximize2,
  Minimize2,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { MathText } from './MathText';
import { askGemini } from '../lib/gemini';
import { answerLocallyFromJeeBank, buildJeeContextForAI } from '../lib/localJeeTutor';

const QUICK_PROMPTS = [
  'Give me a hint only (no answer) for Gauss Law flux through a cube face.',
  'Derive the shortcut formula for rolling acceleration on an incline.',
  'Explain SN1 vs SN2 reactivity order with JEE Main traps.',
  "Teach King's Property in definite integration with 1 example.",
];

export function GeminiBotWidget({
  fullPage = false,
  isOpen,
  onOpen,
  onClose,
  onExpandFullPage,
  onCollapseToWidget,
  messages,
  setMessages,
  geminiConfig,
  onUpdateGeminiConfig,
  serverHasKey,
  queuedPrompt,
  onConsumeQueuedPrompt,
}) {
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState(null); // { data, mimeType, previewUrl, name }
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [draftKey, setDraftKey] = useState(geminiConfig.apiKey || '');
  const bottomRef = useRef(null);
  const fileRef = useRef(null);

  const isReady = serverHasKey || Boolean(geminiConfig.apiKey?.trim());

  useEffect(() => {
    setDraftKey(geminiConfig.apiKey || '');
  }, [geminiConfig.apiKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, isOpen, fullPage]);

  const sendMessage = async (textOverride, imageOverride) => {
    const text = (textOverride !== undefined ? textOverride : input).trim();
    const img = imageOverride !== undefined ? imageOverride : attachedImage;
    if ((!text && !img) || loading) return;

    setErrorMsg('');
    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || 'Please solve the JEE Main problem shown in this image step-by-step.',
      image: img ? { data: img.data, mimeType: img.mimeType, previewUrl: img.previewUrl } : undefined,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setAttachedImage(null);
    setLoading(true);

    // If no external AI key is configured, answer instantly using the built-in JEE Main Formula, Notes & PYQ Tutor
    if (!isReady) {
      const localReply = answerLocallyFromJeeBank(userMsg.text);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: localReply,
          timestamp: Date.now(),
        },
      ]);
      setLoading(false);
      return;
    }

    try {
      // Send last 12 turns to keep tokens clean & fast, and attach clean JEE Main context to the latest turn
      const jeeContext = buildJeeContextForAI(userMsg.text);
      const rawSlice = nextHistory.filter((m) => m.id !== 'welcome-1').slice(-12);
      const contextSlice = rawSlice.map((m, idx) => {
        const isLastUser = idx === rawSlice.length - 1 && m.role === 'user' && jeeContext;
        return {
          role: m.role,
          text: isLastUser ? `${m.text}\n\n${jeeContext}` : m.text,
          image: m.image ? { data: m.image.data, mimeType: m.image.mimeType } : undefined,
        };
      });

      const replyText = await askGemini({
        messages: contextSlice,
        apiKey: geminiConfig.apiKey,
        model: geminiConfig.model,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          timestamp: Date.now(),
        },
      ]);
    } catch (err) {
      const localReply = answerLocallyFromJeeBank(userMsg.text);
      const isBillingErr = /billing/i.test(err.message || '');
      const shortNote = isBillingErr
        ? 'Offline JEE Tutor used — your saved AQ key requires GCP billing (clear key in ⚙️ to hide this).'
        : `Offline JEE Tutor used (${err.message}).`;
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `${localReply}\n\n---\n*${shortNote}*`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-send queued prompts triggered from "Ask Gemini" buttons on PYQs
  useEffect(() => {
    if (queuedPrompt && (isOpen || fullPage)) {
      const { text, autoSend } = queuedPrompt;
      onConsumeQueuedPrompt();
      if (autoSend && isReady) {
        sendMessage(text);
      } else {
        setInput(text);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt, isOpen, fullPage]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please attach a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      setAttachedImage({
        data: base64,
        mimeType: file.type,
        previewUrl: result,
        name: file.name,
      });
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome-1',
        role: 'assistant',
        text: 'Chat cleared! Ready for your next **JEE Main** Physics, Chemistry, or Mathematics doubt.',
        timestamp: Date.now(),
      },
    ]);
    setErrorMsg('');
  };

  const saveSettings = (e) => {
    e.preventDefault();
    const k = draftKey.trim();
    const patch = { apiKey: k };
    if (k.startsWith('AQ.') && geminiConfig.model === 'gemini-2.5-flash') {
      patch.model = 'gemini-2.5-flash-lite';
    }
    onUpdateGeminiConfig(patch);
    setShowSettings(false);
    setErrorMsg('');
  };

  const chatBody = (
    <div
      className={`flex flex-col ${
        fullPage
          ? 'h-[calc(100vh-200px)] min-h-[540px] max-w-4xl mx-auto w-full rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden shadow-sm'
          : 'w-[min(94vw,420px)] h-[min(76vh,580px)] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden shadow-2xl'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-5 h-5 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="font-title text-title-md truncate">Gemini JEE Doubt Bot</p>
            <p className="font-mono text-[10px] opacity-90 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full inline-block ${
                  isReady ? 'bg-green-300' : 'bg-sky-300'
                }`}
              />
              {isReady
                ? `${geminiConfig.model} · Live AI`
                : 'Offline JEE Tutor · Ready (Optional AI Key in ⚙️)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            title="Gemini API Settings"
            className="p-1.5 rounded hover:bg-white/15 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={clearChat}
            title="Clear chat"
            className="p-1.5 rounded hover:bg-white/15 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {fullPage ? (
            onCollapseToWidget && (
              <button
                type="button"
                onClick={onCollapseToWidget}
                title="Minimize to widget"
                className="p-1.5 rounded hover:bg-white/15 transition-colors"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={onExpandFullPage}
                title="Open full-screen Gemini Tutor"
                className="p-1.5 rounded hover:bg-white/15 transition-colors"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close bot"
                className="p-1.5 rounded hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Inline API Key / Model Settings Panel */}
      {showSettings && (
        <form
          onSubmit={saveSettings}
          className="p-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2.5 shrink-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              <KeyRound className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              Gemini API Configuration
            </span>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-light-secondary dark:text-dark-secondary hover:underline"
            >
              Get Free Key <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {serverHasKey ? (
            <p className="font-body text-[12px] text-success">
              Server `.env` GEMINI_API_KEY is active! You can optionally override it below.
            </p>
          ) : (
            <p className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Works offline for JEE formulas, notes &amp; PYQs. For live AI, paste any key: <code>AIza...</code> (AI Studio), <code>gsk_...</code> (Groq free), or <code>AQ...</code> (Vertex with billing).
            </p>
          )}

          <div className="flex gap-2">
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="Paste AIza..., gsk_..., or AQ... key"
              className="flex-1 px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono text-[12px]"
            />
            <select
              aria-label="Gemini model"
              value={geminiConfig.model}
              onChange={(e) => onUpdateGeminiConfig({ model: e.target.value })}
              className="px-2 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low font-mono text-[12px]"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash</option>
              <option value="gemini-2.0-flash-lite">gemini-2.0-flash-lite</option>
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
            >
              Save
            </button>
          </div>
        </form>
      )}

      {/* Setup Banner when no key */}
      {!isReady && !showSettings && (
        <div className="px-3.5 py-2 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-between gap-2 shrink-0">
          <span className="font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Instant JEE Formula &amp; Notes Tutor active (no key needed).
          </span>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="shrink-0 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary font-label text-[11px]"
          >
            + Live AI Key
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-light-surface-container-low/60 dark:bg-dark-surface-container">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col max-w-[90%] rounded-lg px-3.5 py-2.5 text-body-md ${
              m.role === 'user'
                ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'self-start bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            {m.image?.previewUrl && (
              <img
                src={m.image.previewUrl}
                alt="Attached problem"
                className="max-h-44 rounded mb-2 border border-white/20 object-contain"
              />
            )}
            <MathText
              text={m.text}
              className={m.role === 'user' ? 'text-light-on-primary dark:text-dark-on-primary' : ''}
            />
          </div>
        ))}

        {/* Quick prompts when chat only has welcome message */}
        {messages.length <= 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => {
                  if (isReady) sendMessage(qp);
                  else setInput(qp);
                }}
                className="text-left inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-secondary font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors"
              >
                <Sparkles className="w-3 h-3 shrink-0 text-light-secondary dark:text-dark-secondary" />
                {qp}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="self-start inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <Loader2 className="w-4 h-4 animate-spin text-light-primary dark:text-dark-primary" />
            Solving with Gemini...
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-md border border-light-error/40 bg-light-error-container/50 dark:bg-dark-error-container/40 text-light-on-error-container dark:text-dark-on-error-container font-body text-[12.5px]">
            {errorMsg}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Attached image preview */}
      {attachedImage && (
        <div className="px-3 py-2 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={attachedImage.previewUrl}
              alt="Preview"
              className="w-10 h-10 rounded object-cover border border-light-outline-variant"
            />
            <span className="font-mono text-[11px] truncate">{attachedImage.name}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachedImage(null)}
            className="p-1 rounded hover:bg-light-error-container text-light-error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-end gap-2 shrink-0"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Upload photo of a problem (Gemini Vision)"
          className="p-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary hover:border-light-primary transition-colors shrink-0"
        >
          <ImagePlus className="w-[18px] h-[18px]" />
        </button>

        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Ask any Physics, Chemistry, or Maths doubt..."
          className="flex-1 resize-none max-h-28 px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-body text-body-md focus:outline-none focus:border-light-primary"
        />

        <button
          type="submit"
          disabled={loading || (!input.trim() && !attachedImage)}
          aria-label="Send query"
          className="p-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 transition-colors shrink-0"
        >
          <Send className="w-[18px] h-[18px]" />
        </button>
      </form>
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex flex-col gap-5 animate-enter">
        <div className="max-w-4xl mx-auto w-full flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <p className="font-mono text-label-sm text-light-secondary dark:text-dark-secondary">
              POWERED BY GOOGLE GEMINI · STRICTLY JEE MAIN
            </p>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              AI Doubt Solver Tutor
            </h1>
          </div>
          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Supports LaTeX math &amp; problem photos
          </span>
        </div>
        {chatBody}
      </div>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {isOpen && chatBody}

      <button
        type="button"
        onClick={isOpen ? onClose : onOpen}
        aria-label="Toggle Gemini Doubt Bot"
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary shadow-lg transition-colors duration-hover-color font-label text-label-lg"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
        <span>{isOpen ? 'Close' : 'Doubt Bot'}</span>
        {!isOpen && (
          <span
            className={`w-2 h-2 rounded-full ${isReady ? 'bg-green-300' : 'bg-amber-300'}`}
          />
        )}
      </button>
    </div>
  );
}
