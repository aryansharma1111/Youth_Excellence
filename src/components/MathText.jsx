import React, { useMemo } from 'react';
import { renderMarkdownWithMath } from '../lib/markdownMath';

export function MathText({ text, className = '' }) {
  const html = useMemo(() => renderMarkdownWithMath(text || ''), [text]);
  return (
    <div
      className={`math-prose ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
