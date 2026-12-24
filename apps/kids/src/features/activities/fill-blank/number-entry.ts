const MAX_DIGITS = 3;

export type PadKey = `${number}` | 'delete';

/** What the pad shows after a key; a zero in front of another digit goes away. */
export function pressKey(shown: string, key: PadKey): string {
  if (key === 'delete') return shown.slice(0, -1);
  const next = shown === '0' ? key : shown + key;
  return next.length > MAX_DIGITS ? shown : next;
}

export function keyFromKeyboard({ key }: { key: string }): PadKey | undefined {
  if (/^\d$/.test(key)) return key as PadKey;
  return key === 'Backspace' ? 'delete' : undefined;
}
