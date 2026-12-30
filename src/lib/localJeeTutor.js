import { CHAPTERS } from '../data/syllabus';
import { ALL_QUESTIONS } from '../data/questions';

const STOP_WORDS = new Set([
  'what', 'is', 'the', 'of', 'in', 'a', 'an', 'to', 'for', 'and', 'or', 'how',
  'find', 'calculate', 'explain', 'give', 'me', 'help', 'solve', 'jee', 'main',
  'formula', 'notes', 'question', 'please', 'with', 'on', 'by', 'from', 'are',
  'derive', 'teach', 'tell', 'about', 'define', 'definition',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function scoreText(haystack, tokens) {
  const lower = String(haystack || '').toLowerCase();
  let score = 0;
  for (const t of tokens) {
    if (lower.includes(t)) score += t.length >= 5 ? 4 : 2;
  }
  return score;
}

export function findRelevantJeeMaterial(query) {
  const tokens = tokenize(query);
  if (tokens.length === 0) return { chapters: [], questions: [] };

  const chapters = CHAPTERS.map((ch) => {
    const blob = `${ch.name} ${ch.unit} ${ch.topics.join(' ')} ${ch.formulas
      .map((f) => f.label)
      .join(' ')}`;
    return { ch, score: scoreText(blob, tokens) };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.ch);

  const questions = ALL_QUESTIONS.map((q) => {
    const blob = `${q.topic} ${q.prompt} ${q.solution}`;
    return { q, score: scoreText(blob, tokens) };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.q);

  return { chapters, questions };
}

/**
 * Clean structured JEE Main context passed silently to the AI model so it
 * grounds its answer in the exact JEE Main syllabus & formulas.
 */
export function buildJeeContextForAI(query) {
  const { chapters, questions } = findRelevantJeeMaterial(query);
  if (chapters.length === 0 && questions.length === 0) return '';

  const lines = ['[JEE MAIN SYLLABUS CONTEXT]'];
  for (const ch of chapters) {
    lines.push(`Chapter: ${ch.name} (${ch.subject.toUpperCase()} · ${ch.unit})`);
    lines.push(`Topics: ${ch.topics.join(', ')}`);
    for (const f of ch.formulas) {
      lines.push(`Formula (${f.label}): $${f.tex}$`);
    }
  }
  for (const q of questions.slice(0, 1)) {
    lines.push(`Reference PYQ (${q.topic}): ${q.prompt} | Answer: ${q.answer}`);
  }
  return lines.join('\n');
}

/**
 * Instant zero-key JEE Main tutor using ONLY clean LaTeX formulas, syllabus topics,
 * and verified PYQ solutions (never raw PDF text dumps).
 */
export function answerLocallyFromJeeBank(query) {
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return (
      'Ask me any **JEE Main** Physics, Chemistry, or Mathematics concept, formula, or PYQ—for example:\n' +
      '- *"Gauss law formula"*\n' +
      '- *"Rolling acceleration on incline"*\n' +
      '- *"Nernst equation"*\n' +
      '- *"King\'s property definite integral"*'
    );
  }

  const { chapters, questions } = findRelevantJeeMaterial(query);

  if (chapters.length === 0 && questions.length === 0) {
    return (
      'I couldn\'t find an exact formula or PYQ match for that in the offline JEE Main bank.\n\n' +
      '- Try topic keywords like **Electrostatics**, **Magnetic Flux / EMI**, **Thermodynamics**, **Nernst**, **SN1/SN2**, **Matrices**, or **Integration**.\n' +
      '- For open-ended problem solving, add a free **Groq (`gsk_...`)** or **Google AI Studio (`AIza...`)** key in **Settings (⚙️)**.'
    );
  }

  const parts = [];

  if (chapters.length > 0) {
    const ch = chapters[0];
    parts.push(`### ${ch.name} (${ch.subject.toUpperCase()} · ${ch.unit})`);
    parts.push(`**Key Topics:** ${ch.topics.join(' · ')}`);
    if (ch.formulas.length > 0) {
      parts.push(
        '**Core Formulas:**\n' +
          ch.formulas.map((f) => `- **${f.label}:**\n$$${f.tex}$$`).join('\n')
      );
    }
  }

  if (questions.length > 0) {
    const q = questions[0];
    const ansText = q.type === 'mcq' ? `Option ${q.answer}` : `${q.answer}${q.unit ? ' ' + q.unit : ''}`;
    parts.push(
      `### Worked JEE Main PYQ (${q.topic})\n` +
        `${q.prompt}\n\n` +
        `**Final Answer:** ${ansText}\n\n` +
        `${q.solution}`
    );
  }

  return parts.join('\n\n');
}
