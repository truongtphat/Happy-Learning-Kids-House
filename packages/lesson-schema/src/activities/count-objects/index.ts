import { defineFormat } from '../contract';
import { countAnswer } from './answer';
import { countObjectsSchema } from './schema';

export const countObjectsFormat = defineFormat({
  schema: countObjectsSchema,
  findProblems: ({ choices, count }, report) => {
    if (new Set(choices).size !== choices.length) report(['choices'], 'duplicate number choice');
    if (!choices.includes(count)) report(['choices'], 'choices must include the count');
  },
  answer: countAnswer,
});
