import { Fragment, type ReactNode } from 'react';

/**
 * Editor-friendly text: a new line becomes a line break and *words in asterisks*
 * are shown in the gold accent, exactly like the design.
 */
export function rich(text: string | undefined | null, emColor?: string): ReactNode {
  if (!text) return null;
  return text.split('\n').map((line, i, lines) => (
    <Fragment key={i}>
      {line.split(/(\*[^*]+\*)/g).map((part, j) =>
        part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
          <em key={j} style={emColor ? { color: emColor } : undefined}>
            {part.slice(1, -1)}
          </em>
        ) : (
          <Fragment key={j}>{part}</Fragment>
        )
      )}
      {i < lines.length - 1 && <br />}
    </Fragment>
  ));
}

export const plain = (text: string | undefined | null) => (text || '').replace(/\*/g, '').replace(/\n/g, ' ');
