export type TextPart = { kind: 'text'; text: string } | { kind: 'blank'; id: string };

const BLANK = /\{([^{}]*)\}/;

/** "The {b1} can fly." → "The ", blank b1, " can fly." */
export function splitBlanks(text: string): TextPart[] {
  // With a group in the pattern, every second part is the id of a blank.
  return text
    .split(BLANK)
    .map((part, index): TextPart =>
      index % 2 === 1 ? { kind: 'blank', id: part } : { kind: 'text', text: part },
    )
    .filter((part) => part.kind === 'blank' || part.text !== '');
}

export function blankIdsIn(text: string): string[] {
  return splitBlanks(text).flatMap((part) => (part.kind === 'blank' ? [part.id] : []));
}
