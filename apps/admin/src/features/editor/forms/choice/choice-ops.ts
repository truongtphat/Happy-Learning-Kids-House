import type { Choice } from '@dreamylearn/lesson-schema';

export const MIN_CHOICES = 2;
export const MAX_CHOICES = 4;
/** When several choices are right. */
export const MIN_SEVERAL_CHOICES = 3;
export const MAX_SEVERAL_CHOICES = 6;
export const MIN_CHOICE_NUMBER = 0;
export const MAX_CHOICE_NUMBER = 20;

const PLACEHOLDER_LABEL = '…';

export function clampInteger(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function addChoice(choices: Choice[], max = MAX_CHOICES): Choice[] {
  if (choices.length >= max) return choices;
  const usedIds = new Set(choices.map((choice) => choice.id));
  let number = choices.length + 1;
  while (usedIds.has(`c${number}`)) number += 1;
  return [...choices, { id: `c${number}`, label: PLACEHOLDER_LABEL, correct: false }];
}

// Keeps exactly one correct answer: if the removed choice was the correct one, the first remaining choice becomes correct.
export function removeChoice(choices: Choice[], id: string): Choice[] {
  if (choices.length <= MIN_CHOICES) return choices;
  const remaining = choices.filter((choice) => choice.id !== id);
  if (remaining.length === choices.length) return choices;
  if (remaining.some((choice) => choice.correct === true)) return remaining;
  return remaining.map((choice, index) => (index === 0 ? { ...choice, correct: true } : choice));
}

export function toggleCorrect(choices: Choice[], id: string): Choice[] {
  return choices.map((choice) =>
    choice.id === id ? { ...choice, correct: choice.correct !== true } : choice,
  );
}

export function setCorrect(choices: Choice[], id: string): Choice[] {
  return choices.map((choice) => ({ ...choice, correct: choice.id === id }));
}

export function ensureCountInChoices(choices: number[], count: number): number[] {
  if (choices.includes(count)) return choices;
  if (choices.length < MAX_CHOICES) return [...choices, count];
  return [...choices.slice(0, -1), count];
}

export function addNumberChoice(choices: number[]): number[] {
  if (choices.length >= MAX_CHOICES) return choices;
  for (let value = MIN_CHOICE_NUMBER; value <= MAX_CHOICE_NUMBER; value += 1) {
    if (!choices.includes(value)) return [...choices, value];
  }
  return choices;
}
