import katex from 'katex';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLatex(tex, displayMode) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return escapeHtml(tex);
  }
}

/**
 * Safely renders lightweight Markdown + KaTeX ($...$ inline, $$...$$ block).
 * Avoids any XSS by escaping non-math text before transforming inline markdown tags.
 */
export function renderMarkdownWithMath(input = '') {
  const source = String(input);
  const placeholders = [];

  const stash = (html) => {
    const idx = placeholders.length;
    placeholders.push(html);
    return `@@MATH_${idx}@@`;
  };

  // 1. Stash fenced code blocks
  let text = source.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (_m, _lang, code) =>
    stash(
      `<pre class="bg-light-surface-container dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant"><code>${escapeHtml(
        code.trimEnd()
      )}</code></pre>`
    )
  );

  // 2. Stash display math $$...$$ and \[...\]
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, tex) => stash(renderLatex(tex, true)));
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_m, tex) => stash(renderLatex(tex, true)));

  // 3. Stash inline math $...$ and \(...\)
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_m, tex) => stash(renderLatex(tex, false)));
  text = text.replace(/(?<!\\)\$([^\n$]+?)(?<!\\)\$/g, (_m, tex) => stash(renderLatex(tex, false)));

  // 4. Escape remaining HTML
  text = escapeHtml(text);

  // 5. Transform block-level markdown lines
  const lines = text.split('\n');
  const out = [];
  let inList = null;

  const closeList = () => {
    if (inList) {
      out.push(`</${inList}>`);
      inList = null;
    }
  };

  const formatInline = (s) =>
    s
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>')
      .replace(/(?<!\*)\*([^*]+?)\*(?!\*)/g, '<em>$1</em>')
      .replace(
        /`([^`]+?)`/g,
        '<code class="bg-light-surface-container dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary">$1</code>'
      );

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      closeList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      const cls =
        level <= 2
          ? 'font-headline font-semibold text-base mt-2 mb-1 text-light-primary dark:text-dark-primary'
          : 'font-title font-semibold text-sm mt-2 mb-0.5 text-light-on-surface dark:text-dark-on-surface';
      out.push(`<div class="${cls}">${formatInline(headingMatch[2])}</div>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (inList !== 'ul') {
        closeList();
        out.push('<ul>');
        inList = 'ul';
      }
      out.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inList !== 'ol') {
        closeList();
        out.push('<ol>');
        inList = 'ol';
      }
      out.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    if (/^@@MATH_\d+@@$/.test(trimmed)) {
      out.push(`<div>${trimmed}</div>`);
    } else {
      out.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }
  closeList();

  // 6. Restore math/code placeholders
  return out.join('\n').replace(/@@MATH_(\d+)@@/g, (_m, i) => placeholders[Number(i)] || '');
}
