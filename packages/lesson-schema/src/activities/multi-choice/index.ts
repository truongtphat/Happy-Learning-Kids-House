import { checkUniqueIds } from '../checks';
import { defineFormat } from '../contract';
import { multiChoiceAnswer } from './answer';
import { multiChoiceSchema } from './schema';

export const multiChoiceFormat = defineFormat({
  schema: multiChoiceSchema,
  findProblems: ({ choices }, report) => {
    const right = choices.filter((choice) => choice.correct === true).length;
    if (right < 2) report(['choices'], 'must have at least two correct choices');
    if (right === choices.length) report(['choices'], 'must have at least one wrong choice');
    checkUniqueIds(choices, 'choices', 'duplicate choice id', report);
  },
  answer: multiChoiceAnswer,
});
