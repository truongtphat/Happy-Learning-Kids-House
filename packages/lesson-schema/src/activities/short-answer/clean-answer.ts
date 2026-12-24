const TONE_MARKS = /[\u0300\u0301\u0303\u0309\u0323]/g;
const ALL_MARKS = /\p{M}/gu;

/** `hòa` and `hoà` are the same word: the tone belongs to the syllable, not to one letter. */
function toneLast(word: string): string {
  const letters = word.normalize('NFD');
  const tones = letters.match(TONE_MARKS) ?? [];
  return letters.replace(TONE_MARKS, '') + tones.join('');
}

/** What is compared: capitals, extra spaces and a stop at the end do not matter; marks do. */
export function cleanAnswer(typed: string): string {
  return typed
    .toLowerCase()
    .trim()
    .replace(/[\s.!?]+$/, '')
    .split(/\s+/)
    .map(toneLast)
    .join(' ');
}

/** Only the letters, to notice an answer that is right except for its marks. */
export function withoutMarks(typed: string): string {
  return cleanAnswer(typed).replace(ALL_MARKS, '').replaceAll('đ', 'd');
}
