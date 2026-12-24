import { checkUniqueIds } from '../checks';
import { defineFormat } from '../contract';
import { matchAnswer } from './answer';
import { dragMatchSchema } from './schema';

export const dragMatchFormat = defineFormat({
  schema: dragMatchSchema,
  findProblems: ({ pairs }, report) => checkUniqueIds(pairs, 'pairs', 'duplicate pair id', report),
  answer: matchAnswer,
});
