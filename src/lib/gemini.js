const SYSTEM_INSTRUCTION = `You are "JEE EXCILENe Doubt Bot", an expert AI tutor dedicated strictly to **JEE Main** (NTA syllabus: Physics, Chemistry, and Mathematics — Class 11 & 12).

Mandatory Response Structure:
1. **Concept & Formula** — State the exact law/principle and write formulas in clean LaTeX ($...$ inline, $$...$$ block).
2. **Step-by-Step Solution** — Show clear numbered steps with SI units and intermediate values. Never skip algebra.
3. **Final Answer** — State the final numerical value with units or exact option clearly in bold.
4. **JEE Main Tip / Common Trap** — 1–2 concise lines on how to solve it faster or avoid common NTA traps.

Formatting & Quality Rules:
- Always write proper sentences and clean LaTeX math. Never output broken line-by-line characters, raw PDF artifacts, or placeholder boxes.
- For Chemistry, write balanced reactions and state conditions/mechanisms (SN1, SN2, E1, E2, etc.).
- If asked for "hint only", give only step 1 (Concept & Formula) + a gentle nudge without revealing the final answer.
- Stay strictly within JEE Main preparation. If a question includes a [JEE MAIN SYLLABUS CONTEXT] block, use it to ground your answer accurately.`;

export async function checkServerGeminiHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, hasServerKey: false, defaultModel: 'gemini-2.5-flash' };
    return await res.json();
  } catch {
    return { ok: false, hasServerKey: false, defaultModel: 'gemini-2.5-flash' };
  }
}

export async function askGemini({ messages, apiKey, model = 'gemini-2.5-flash' }) {
  const payload = {
    model,
    messages: messages.map((m) => ({
      role: m.role,
      text: m.text,
      image: m.image || undefined,
    })),
  };

  // Try backend proxy first (keeps server .env key safe and avoids CORS issues)
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey && apiKey.trim()) {
      headers['x-gemini-api-key'] = apiKey.trim();
    }
    const res = await fetch('/api/gemini', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        const err = new Error(data.message || `Server returned ${res.status}`);
        err.code = data.error || 'GEMINI_ERROR';
        throw err;
      }
      return data.reply;
    }
    // If proxy isn't running (static preview), fall through to direct browser call when apiKey exists
  } catch (err) {
    if (err.code === 'MISSING_API_KEY' || err.code === 'GEMINI_ERROR' || err.code === 'INVALID_REQUEST') {
      throw err;
    }
  }

  // Fallback: direct Gemini REST call from browser if user provided a personal API key
  if (!apiKey || !apiKey.trim()) {
    const err = new Error(
      'Backend server is offline and no personal Gemini API key is saved. Start the API server (`npm run server`) with GEMINI_API_KEY in .env, or paste your API key in Settings.'
    );
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const contents = payload.messages.map((msg) => {
    const parts = [];
    if (msg.text) parts.push({ text: msg.text });
    if (msg.image?.data && msg.image?.mimeType) {
      parts.push({ inlineData: { mimeType: msg.image.mimeType, data: msg.image.data } });
    }
    return {
      role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
      parts,
    };
  });

  const trimmedKey = apiKey.trim();

  if (trimmedKey.startsWith('gsk_') || trimmedKey.startsWith('sk-or-')) {
    const isGroq = trimmedKey.startsWith('gsk_');
    const url = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const oaiModel = isGroq ? 'llama-3.3-70b-versatile' : 'google/gemini-2.0-flash-001';
    const oaiRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${trimmedKey}`,
      },
      body: JSON.stringify({
        model: oaiModel,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTION },
          ...payload.messages.map((m) => ({
            role: m.role === 'assistant' || m.role === 'model' ? 'assistant' : 'user',
            content: String(m.text || ''),
          })),
        ],
        temperature: 0.35,
      }),
    });
    const oaiData = await oaiRes.json();
    if (!oaiRes.ok) {
      const err = new Error(oaiData?.error?.message || `AI API returned HTTP ${oaiRes.status}`);
      err.code = 'GEMINI_ERROR';
      throw err;
    }
    return oaiData?.choices?.[0]?.message?.content?.trim() || 'No response returned.';
  }

  const isVertexExpress = trimmedKey.startsWith('AQ.');
  const directUrl = isVertexExpress
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
        model
      )}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

  const directHeaders = { 'Content-Type': 'application/json' };
  if (isVertexExpress) {
    directHeaders['x-goog-api-key'] = trimmedKey;
  }

  const directRes = await fetch(directUrl, {
    method: 'POST',
    headers: directHeaders,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents,
      generationConfig: {
        temperature: 0.35,
        topP: 0.9,
        maxOutputTokens: 2048,
      },
    }),
  });

  const directData = await directRes.json();
  if (!directRes.ok) {
    const err = new Error(directData?.error?.message || `Gemini API returned HTTP ${directRes.status}`);
    err.code = 'GEMINI_ERROR';
    throw err;
  }

  return (
    directData?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || 'No response returned from Gemini.'
  );
}
