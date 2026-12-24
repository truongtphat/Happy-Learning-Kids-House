import { checkUniqueIds } from '../checks';
import { defineFormat } from '../contract';
import { sequenceAnswer } from './answer';
import { sequenceSchema } from './schema';

export const sequenceFormat = defineFormat({
  schema: sequenceSchema,
  findProblems: ({ items }, report) => checkUniqueIds(items, 'items', 'duplicate item id', report),
  answer: sequenceAnswer,
});
