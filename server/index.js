import 'dotenv/config';
import express from 'express';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { buildJeeContext } from './contextRetriever.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');
const crewScriptPath = path.resolve(__dirname, './crewai_bot.py');

const app = express();
app.use(express.json({ limit: '10mb' }));

const SYSTEM_INSTRUCTION = `You are "JEE EXCILENe Doubt Bot", an expert AI tutor dedicated strictly to **JEE Main** (NTA syllabus: Physics, Chemistry, and Mathematics — Class 11 & 12).

Mandatory Response Structure:
1. **Concept & Formula** — State the exact law/principle and write formulas in clean LaTeX ($...$ inline, $$...$$ block).
2. **Step-by-Step Solution** — Show clear numbered steps with SI units and intermediate values. Never skip algebra.
3. **Verification Check** — Briefly verify dimensional consistency, sign conventions, boundary cases, and arithmetic before concluding.
4. **Final Answer** — State the final numerical value with units or exact option clearly in bold.
5. **JEE Main Tip / Common Trap** — 1–2 concise lines on how to solve it faster or avoid common NTA traps.

Formatting & Quality Rules:
- Always write proper sentences and clean LaTeX math. Never output broken line-by-line characters, raw PDF artifacts, or placeholder boxes.
- For Chemistry, write balanced reactions and state conditions/mechanisms (SN1, SN2, E1, E2, etc.).
- If the student asks for "hint only", give only step 1 (Concept & Formula) + a gentle nudge without revealing the final answer.
- Stay strictly within JEE Main preparation. If a question includes a [JEE MAIN SYLLABUS CONTEXT] block, use it to ground your answer accurately.`;

const GENERAL_QA_INSTRUCTION = `You are a helpful, accurate General Question Assistant for the website.

Scope & Rules:
1. Answer **general knowledge, conceptual, factual, and everyday general questions** clearly, directly, and accurately.
2. **Scope Limit**: Only answer general questions. Politely decline requests that are NOT general questions — such as:
   - Writing, debugging, or generating full software/code projects
   - Medical, legal, or financial advice
   - Generating harmful, NSFW, or deceptive content
   - Solving entire multi-question exam papers at once
   When declining, briefly state that you are limited to answering general questions only.
3. **Accuracy First**:
   - Double-check facts, dates, definitions, units, and arithmetic before answering.
   - Keep answers concise, structured, and easy to read.
   - If you are not sure about a specific fact or recent event, state clearly what you know and what you cannot verify rather than guessing.`;

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasServerKey: Boolean(process.env.GEMINI_API_KEY),
    defaultModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  });
});

function runCrewAiChat(payload) {
  return new Promise((resolve, reject) => {
    const child = spawn('python', [crewScriptPath], {
      env: {
        ...process.env,
        CREWAI_DISABLE_TELEMETRY: 'true',
        OTEL_SDK_DISABLED: 'true',
        PYTHONIOENCODING: 'utf-8',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('CrewAI workflow timed out. Please try again.'));
    }, 60000);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        const msg = stderr.trim() || `CrewAI exited with code ${code}`;
        return reject(new Error(msg));
      }
      try {
        const parsed = JSON.parse(stdout.trim());
        resolve(parsed);
      } catch {
        reject(new Error('Invalid JSON output from CrewAI workflow.'));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

app.post('/api/general-chat', async (req, res) => {
  const userKey = req.headers['x-gemini-api-key'];
  const apiKey = (typeof userKey === 'string' && userKey.trim()) || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(401).json({
      error: 'MISSING_API_KEY',
      message:
        'No Gemini API key configured. Add GEMINI_API_KEY to your .env file or enter your key in the chatbot settings.',
    });
  }

  const { messages = [], model } = req.body || {};
  const allowedModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
  const chosenModel = allowedModels.includes(model)
    ? model
    : process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL
      ? process.env.GEMINI_MODEL
      : 'gemini-2.5-flash';

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'Messages array is required.' });
  }

  try {
    const result = await runCrewAiChat({
      apiKey: apiKey.trim(),
      model: chosenModel,
      messages,
    });
    return res.json(result);
  } catch (err) {
    console.error('CrewAI general chat error:', err);
    return res.status(502).json({
      error: 'CREWAI_ERROR',
      message: err?.message || 'CrewAI workflow failed.',
    });
  }
});

app.post('/api/gemini', async (req, res) => {
  const userKey = req.headers['x-gemini-api-key'];
  const apiKey = (typeof userKey === 'string' && userKey.trim()) || process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(401).json({
      error: 'MISSING_API_KEY',
      message:
        'No Gemini API key configured. Add GEMINI_API_KEY to your .env file or paste your personal key in the bot Settings panel.',
    });
  }

  const { messages = [], model } = req.body || {};
  const allowedModels = [
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.5-pro',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
  ];
  const chosenModel = allowedModels.includes(model)
    ? model
    : process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL
      ? process.env.GEMINI_MODEL
      : 'gemini-2.5-pro';

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'Messages array is required.' });
  }

  // Ground the latest user message with matching JEE syllabus, notes, and verified PYQs
  const enrichedMessages = messages.map((msg, idx) => {
    const isLatestUser =
      idx === messages.length - 1 && msg.role !== 'assistant' && msg.role !== 'model';
    if (!isLatestUser || !msg.text) return msg;
    const rawText = String(msg.text);
    if (rawText.includes('[JEE MAIN SYLLABUS CONTEXT]')) return msg;
    const contextBlock = buildJeeContext(rawText);
    return contextBlock ? { ...msg, text: `${rawText}${contextBlock}` } : msg;
  });

  const contents = enrichedMessages.map((msg) => {
    const parts = [];
    if (msg.text) {
      parts.push({ text: String(msg.text) });
    }
    if (msg.image && msg.image.data && msg.image.mimeType) {
      parts.push({
        inlineData: {
          mimeType: msg.image.mimeType,
          data: msg.image.data,
        },
      });
    }
    return {
      role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
      parts,
    };
  });

  const trimmedKey = apiKey.trim();

  // Support Groq (gsk_...) and OpenRouter (sk-or-...) OpenAI-compatible keys too
  if (trimmedKey.startsWith('gsk_') || trimmedKey.startsWith('sk-or-')) {
    const isGroq = trimmedKey.startsWith('gsk_');
    const url = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const oaiModel = isGroq
      ? 'llama-3.3-70b-versatile'
      : 'google/gemini-2.0-flash-001';

    try {
      const oaiMessages = [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        ...enrichedMessages.map((m) => ({
          role: m.role === 'assistant' || m.role === 'model' ? 'assistant' : 'user',
          content: String(m.text || ''),
        })),
      ];
      const r = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trimmedKey}`,
        },
        body: JSON.stringify({ model: oaiModel, messages: oaiMessages, temperature: 0.15 }),
      });
      const d = await r.json();
      if (!r.ok) {
        return res.status(r.status).json({
          error: 'GEMINI_ERROR',
          message: d?.error?.message || `AI API returned HTTP ${r.status}`,
        });
      }
      const reply = d?.choices?.[0]?.message?.content?.trim() || 'No response returned.';
      return res.json({ reply, model: oaiModel });
    } catch {
      return res.status(502).json({ error: 'NETWORK_ERROR', message: 'Failed to reach AI API.' });
    }
  }

  try {
    const isVertexExpress = trimmedKey.startsWith('AQ.');
    const endpoint = isVertexExpress
      ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
          chosenModel
        )}:generateContent`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          chosenModel
        )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

    const headers = { 'Content-Type': 'application/json' };
    if (isVertexExpress) {
      headers['x-goog-api-key'] = apiKey.trim();
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents,
        generationConfig: {
          temperature: 0.15,
          topP: 0.9,
          maxOutputTokens: 4096,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const msg = data?.error?.message || `Gemini API returned HTTP ${response.status}`;
      return res.status(response.status).json({ error: 'GEMINI_ERROR', message: msg });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || 'I could not generate a response for that prompt. Please try rephrasing.';

    return res.json({ reply, model: chosenModel });
  } catch (err) {
    console.error('Gemini proxy error:', err);
    return res.status(502).json({
      error: 'NETWORK_ERROR',
      message: 'Failed to reach the Gemini API. Check your internet connection and API key.',
    });
  }
});

// Return JSON 404 for unknown API routes instead of HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: 'API endpoint not found.' });
});

// Serve built frontend in production
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) next();
  });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => {
  console.log(`JEE EXCILENe API server running on http://localhost:${port}`);
});
