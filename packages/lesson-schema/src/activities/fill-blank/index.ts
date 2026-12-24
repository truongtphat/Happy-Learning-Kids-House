import { defineFormat } from '../contract';
import { fillBlankAnswer } from './answer';
import { findFillBlankProblems } from './problems';
import { fillBlankSchema } from './schema';

export const fillBlankFormat = defineFormat({
  schema: fillBlankSchema,
  findProblems: findFillBlankProblems,
  answer: fillBlankAnswer,
});
