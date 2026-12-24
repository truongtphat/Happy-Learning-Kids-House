import { checkSingleCorrectChoice, checkUniqueIds } from '../checks';
import { singleChoiceAnswer } from '../choice-answer';
import { defineFormat } from '../contract';
import { tapChoiceSchema } from './schema';

export const tapChoiceFormat = defineFormat({
  schema: tapChoiceSchema,
  findProblems: ({ choices }, report) => {
    checkSingleCorrectChoice(choices, report);
    checkUniqueIds(choices, 'choices', 'duplicate choice id', report);
  },
  answer: singleChoiceAnswer,
});
