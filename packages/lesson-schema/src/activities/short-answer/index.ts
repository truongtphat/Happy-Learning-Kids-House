import { defineFormat } from '../contract';
import { shortAnswerAnswer } from './answer';
import { shortAnswerSchema } from './schema';

export const shortAnswerFormat = defineFormat({
  schema: shortAnswerSchema,
  findProblems: ({ accepted, sample }, report) => {
    if ((accepted === undefined) === (sample === undefined))
      report(['accepted'], 'must have either accepted answers or a sample');
  },
  answer: shortAnswerAnswer,
});
