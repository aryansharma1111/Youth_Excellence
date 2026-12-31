import { CHAPTERS } from '../src/data/syllabus.js';
import { PARSED_NOTES } from '../src/data/parsedNotes.js';
import { ALL_QUESTIONS } from '../src/data/questions.js';

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'what', 'when', 'where', 'which', 'who', 'why', 'how',
  'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'for', 'from', 'with', 'by', 'as',
  'find', 'calculate', 'determine', 'solve', 'explain', 'give', 'me', 'this', 'that', 'it',
  'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'can', 'could', 'will',
  'would', 'should', 'may', 'might', 'must', 'if', 'then', 'than', 'its', 'their', 'they',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function scoreOverlap(queryTokens, targetText) {
  if (!queryTokens.length || !targetText) return 0;
  const hay = targetText.toLowerCase();
  let score = 0;
  for (const tok of queryTokens) {
    if (hay.includes(tok)) {
      score += tok.length >= 5 ? 2 : 1;
    }
  }
  return score;
}

/**
 * Retrieves relevant JEE Main chapters, revision notes, and verified PYQ solutions
 * from local data to ground Gemini responses and reduce hallucinations.
 */
export function buildJeeContext(queryText) {
  const tokens = tokenize(queryText);
  if (tokens.length === 0) return '';

  const blocks = [];

  // 1. Match top chapters
  const chapterMatches = CHAPTERS.map((ch) => ({
    ch,
    score: scoreOverlap(tokens, `${ch.name} ${ch.unit} ${(ch.topics || []).join(' ')}`),
  }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  if (chapterMatches.length > 0) {
    blocks.push(
      'Relevant Syllabus Chapters:\n' +
        chapterMatches
          .map(
            ({ ch }) =>
              `- ${ch.name} (${ch.subject.toUpperCase()} · ${ch.unit}): ${(ch.topics || []).join(', ')}`
          )
          .join('\n')
    );
  }

  // 2. Match top revision note pages
  const noteMatches = [];
  for (const [chapterId, docs] of Object.entries(PARSED_NOTES || {})) {
    for (const doc of docs || []) {
      for (const pg of doc.pages || []) {
        const s = scoreOverlap(tokens, `${doc.title} ${pg.text}`);
        if (s >= 3) {
          noteMatches.push({
            chapterId,
            title: doc.title,
            page: pg.page,
            text: pg.text.slice(0, 900),
            score: s,
          });
        }
      }
    }
  }
  noteMatches.sort((a, b) => b.score - a.score);
  if (noteMatches.length > 0) {
    blocks.push(
      'Relevant Revision Notes:\n' +
        noteMatches
          .slice(0, 2)
          .map((n) => `[${n.title} - Page ${n.page}]\n${n.text}`)
          .join('\n\n')
    );
  }

  // 3. Match top verified PYQs (if user asks a known question)
  const qMatches = ALL_QUESTIONS.map((q) => ({
    q,
    score: scoreOverlap(tokens, `${q.topic} ${q.prompt}`),
  }))
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 1);

  if (qMatches.length > 0) {
    const { q } = qMatches[0];
    blocks.push(
      `Closest Verified PYQ Reference (${q.examLabel} · ${q.topic}):\n` +
        `Question: ${q.prompt}\n` +
        `Official Answer: ${q.answer}${q.unit ? ' ' + q.unit : ''}\n` +
        `Verified Solution: ${q.solution}`
    );
  }

  if (blocks.length === 0) return '';
  return `\n\n[JEE MAIN SYLLABUS CONTEXT]\n${blocks.join('\n\n')}`;
}
