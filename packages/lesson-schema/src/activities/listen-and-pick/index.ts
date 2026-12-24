import { checkSingleCorrectChoice, checkUniqueIds } from '../checks';
import { singleChoiceAnswer } from '../choice-answer';
import { defineFormat } from '../contract';
import { listenAndPickSchema } from './schema';

export const listenAndPickFormat = defineFormat({
  schema: listenAndPickSchema,
  findProblems: ({ choices }, report) => {
    checkSingleCorrectChoice(choices, report);
    checkUniqueIds(choices, 'choices', 'duplicate choice id', report);
  },
  answer: singleChoiceAnswer,
});
