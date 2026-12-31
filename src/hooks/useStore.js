import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'jee-excilene-main-store-v1';
const USERS_KEY = 'jee-excilene-users-v1';

async function hashPassword(password) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return password;
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore quota errors gracefully
  }
}

const DEFAULT_STATE = {
  theme: 'light',
  authUser: null,
  profile: {
    name: 'Aarav',
    fullName: 'Aarav Sharma',
    targetYear: '2027',
    targetGoal: 'NIT Trichy / 99.5+ Percentile',
    batch: 'Class 12 · JEE Main',
    streakDays: 14,
  },
  // { [questionId]: { answer, isCorrect, timestamp, timeSec } }
  attempts: {},
  // array of questionId strings
  bookmarks: [],
  // { [questionId]: "personal revision note" }
  notes: {},
  // completed mock tests
  mockHistory: [],
  // gemini settings
  gemini: {
    apiKey: '',
    model: 'gemini-2.5-flash',
  },
  // persisted chat history
  chatMessages: [
    {
      id: 'welcome-1',
      role: 'assistant',
      text: 'Hi! I am your **JEE EXCILENe Gemini Doubt Bot**.\n\nAsk me any **Physics, Chemistry, or Mathematics** question, request a step-by-step derivation, paste a tricky numerical, or upload a photo of your problem!',
      timestamp: Date.now(),
    },
  ],
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
      gemini: { ...DEFAULT_STATE.gemini, ...(parsed.gemini || {}) },
      chatMessages:
        Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
          ? parsed.chatMessages
          : DEFAULT_STATE.chatMessages,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useStore() {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const recordAttempt = useCallback((questionId, answer, isCorrect) => {
    setState((prev) => ({
      ...prev,
      attempts: {
        ...prev.attempts,
        [questionId]: {
          answer,
          isCorrect,
          timestamp: Date.now(),
        },
      },
    }));
  }, []);

  const clearAttempt = useCallback((questionId) => {
    setState((prev) => {
      const nextAttempts = { ...prev.attempts };
      delete nextAttempts[questionId];
      return { ...prev, attempts: nextAttempts };
    });
  }, []);

  const toggleBookmark = useCallback((questionId) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [...prev.bookmarks, questionId],
      };
    });
  }, []);

  const saveNote = useCallback((questionId, text) => {
    setState((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [questionId]: text,
      },
    }));
  }, []);

  const addMockResult = useCallback((result) => {
    setState((prev) => ({
      ...prev,
      mockHistory: [result, ...prev.mockHistory].slice(0, 20),
    }));
  }, []);

  const updateProfile = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const updateGeminiConfig = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      gemini: { ...prev.gemini, ...patch },
    }));
  }, []);

  const setChatMessages = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      chatMessages: typeof updater === 'function' ? updater(prev.chatMessages) : updater,
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      attempts: {},
      bookmarks: [],
      notes: {},
      mockHistory: [],
    }));
  }, []);

  const registerUser = useCallback(async ({ fullName, email, password, targetYear, batch }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();
    const users = loadUsers();

    if (users.some((u) => u.email === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const firstName = trimmedName.split(/\s+/)[0] || trimmedName;
    const newUser = {
      id: `user-${Date.now()}`,
      email: normalizedEmail,
      fullName: trimmedName,
      name: firstName,
      targetYear: targetYear || '2027',
      batch: batch || 'Class 12 · JEE Main',
      passwordHash,
      createdAt: Date.now(),
    };

    saveUsers([...users, newUser]);

    const { passwordHash: _ignored, ...safeUser } = newUser;
    setState((prev) => ({
      ...prev,
      authUser: safeUser,
      profile: {
        ...prev.profile,
        name: firstName,
        fullName: trimmedName,
        targetYear: newUser.targetYear,
        batch: newUser.batch,
      },
    }));
    return safeUser;
  }, []);

  const loginUser = useCallback(async ({ email, password }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const users = loadUsers();
    const found = users.find((u) => u.email === normalizedEmail);
    if (!found) {
      throw new Error('No account found with this email. Please register first.');
    }

    const passwordHash = await hashPassword(password);
    if (found.passwordHash !== passwordHash) {
      throw new Error('Incorrect password. Please try again.');
    }

    const { passwordHash: _ignored, ...safeUser } = found;
    setState((prev) => ({
      ...prev,
      authUser: safeUser,
      profile: {
        ...prev.profile,
        name: safeUser.name,
        fullName: safeUser.fullName,
        targetYear: safeUser.targetYear || prev.profile.targetYear,
        batch: safeUser.batch || prev.profile.batch,
      },
    }));
    return safeUser;
  }, []);

  const logoutUser = useCallback(() => {
    setState((prev) => ({
      ...prev,
      authUser: null,
    }));
  }, []);

  return {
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
    registerUser,
    loginUser,
    logoutUser,
  };
}
