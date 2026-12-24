import { type Language, LANGUAGES } from '@dreamylearn/language';

import type { ItemLabel } from '../../item';
import { checkUniqueIds } from '../checks';
import type { Report } from '../contract';
import { PLACEHOLDER } from '../placeholder';
import { blankIdsIn } from './blank-text';
import { type FillBlankActivity, MAX_TILES, MIN_TILES } from './schema';

type Labels = { path: (string | number)[]; label: ItemLabel }[];

/** The versions of a text; a plain label has one for every language. */
function versionsOf(label: ItemLabel): { path: Language[]; text: string }[] {
  if (typeof label === 'string') return [{ path: [], text: label }];
  return LANGUAGES.flatMap((language) => {
    const text = label[language];
    return text === undefined ? [] : [{ path: [language], text }];
  });
}

export function findFillBlankProblems(activity: FillBlankActivity, report: Report): void {
  const { input, blanks, extra = [] } = activity;
  checkUniqueIds(blanks, 'blanks', 'duplicate blank id', report);
  checkText(activity, report);

  const answers: Labels = blanks.map(({ answer }, index) => ({
    path: ['blanks', index, 'answer'],
    label: answer,
  }));
  if (input === 'number') {
    if (blanks.length > 1) report(['blanks'], 'must have one blank for a number');
    if (extra.length > 0) report(['extra'], 'must have no extra tiles for a number');
    checkEach(answers, /^\d{1,3}$/, 'must be a number from 0 to 999', report);
    return;
  }
  const tileCount = blanks.length + extra.length;
  if (tileCount < MIN_TILES || tileCount > MAX_TILES) report(['extra'], 'must have 2 to 6 tiles');
  if (input === 'letters') {
    const tiles = [...answers, ...extra.map((label, index) => ({ path: ['extra', index], label }))];
    checkEach(tiles, /^\p{L}$/u, 'must be one letter', report);
  }
}

/** Every blank is in the text once, in each language; the order may differ. */
function checkText({ text, blanks }: FillBlankActivity, report: Report): void {
  const knownIds = new Set(blanks.map(({ id }) => id));
  for (const { path, text: version } of versionsOf(text)) {
    if (version === PLACEHOLDER) continue;
    const ids = blankIdsIn(version);
    if (ids.some((id) => !knownIds.has(id))) report(['text', ...path], 'has an unknown blank');
    if (blanks.some(({ id }) => ids.filter((each) => each === id).length !== 1))
      report(['text', ...path], 'must have each blank once');
  }
}

function checkEach(labels: Labels, pattern: RegExp, message: string, report: Report): void {
  for (const { path, label } of labels) {
    for (const version of versionsOf(label)) {
      // A letter with its marks (`è`) can be written as two characters.
      const text = version.text.normalize('NFC');
      if (text !== PLACEHOLDER && !pattern.test(text)) report([...path, ...version.path], message);
    }
  }
}
