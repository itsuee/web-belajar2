import { Fragment } from 'react';
import katex from 'katex';
import { splitMathSegments } from '../utils/mathFormat';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

function renderKatexHtml(expr: string, displayMode: boolean): string | null {
  try {
    const cleanedExpr = expr.replace(/\\\\([a-zA-Z]+)/g, '\\$1');
    return katex.renderToString(cleanedExpr, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return null;
  }
}

export function MathText({ text, className = '' }: MathTextProps) {
  if (typeof text !== 'string' || !text) {
    return null;
  }

  const segments = splitMathSegments(text);

  if (segments.length === 0) {
    return null;
  }

  return (
    <span className={className}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <Fragment key={index}>{segment.content}</Fragment>;
        }
        if (segment.type === 'block-math') {
          const html = renderKatexHtml(segment.content, true);
          if (!html) {
            return (
              <span key={index} className="block my-1.5 font-mono text-sm">
                {segment.content}
              </span>
            );
          }
          return (
            <span
              key={index}
              className="block my-1.5 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        const html = renderKatexHtml(segment.content, false);
        if (!html) {
          return <Fragment key={index}>{segment.content}</Fragment>;
        }
        return (
          <span
            key={index}
            className="inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
