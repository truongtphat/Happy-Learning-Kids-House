import type { Choice } from './choice';
import type { Report } from './contract';

export function checkSingleCorrectChoice(choices: Choice[], report: Report): void {
  const correctCount = choices.filter((choice) => choice.correct === true).length;
  if (correctCount !== 1) report(['choices'], 'must have exactly one correct choice');
}

export function checkUniqueIds(
  entries: { id: string }[],
  list: string,
  message: string,
  report: Report,
): void {
  const seenIds = new Set<string>();
  entries.forEach((entry, index) => {
    if (seenIds.has(entry.id)) report([list, index, 'id'], message);
    seenIds.add(entry.id);
  });
}
