import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  type Activity,
  type ItemLabel,
  type LessonPack,
  lessonPackSchema,
} from '@dreamylearn/lesson-schema';
import { authoringOf } from '@dreamylearn/lesson-schema/authoring';
import { describe, expect, it } from 'vitest';

import { englishLabel, itemsOf } from './art-needs';
import { isFigure } from './figures';

const SEED_DIR = join(import.meta.dirname, '..', 'seed');
const MAX_PROMPT_WORDS = 12;
const UNKIND = /\b(wrong|incorrect|bad|fail|stupid)\b|(^|\s)(sai|tệ|kém|dốt)(?=[\s.,!?]|$)/i;
const FORBIDDEN = /https?:|www\.|<\w/i;
const VIETNAMESE_LETTERS = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
const MAX_FORMATS = 4;
/** Older than the limit; it keeps its five formats. */
const FORMAT_EXCEPTIONS: Record<string, number> = { 'lang-words-06': 5 };
const SUM = /(\d+)(?: cm)? ([+−-]) (\d+)/;

const lessons = readdirSync(SEED_DIR).map((lessonId): LessonPack => {
  const json: unknown = JSON.parse(readFileSync(join(SEED_DIR, lessonId, 'lesson.json'), 'utf8'));
  return lessonPackSchema.parse(json);
});

const texts = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];
};

function solve(text: string): number | undefined {
  const [, left, operator, right] = SUM.exec(text) ?? [];
  if (!left || !right) return undefined;
  return operator === '+' ? Number(left) + Number(right) : Number(left) - Number(right);
}

/** "9 − 2" stands for 7: an answer can be a calculation itself. */
const valueOf = (label: ItemLabel) =>
  solve(englishLabel(label)) ?? parseInt(englishLabel(label), 10);

/** What children read besides the question itself, in English. */
function englishTexts(activity: Activity): string[] {
  const fields = authoringOf(activity.type).texts(activity);
  return fields.flatMap(({ value }) => (typeof value === 'string' ? value : (value?.en ?? [])));
}

/** Every calculation the activity asks for, with the answer the lesson accepts. */
function calculations(activity: Activity): { question: string; accepted: number }[] {
  if (activity.type === 'tap-choice') {
    const correct = activity.choices.find((choice) => choice.correct)!;
    return [{ question: activity.prompt.en, accepted: valueOf(correct.label) }];
  }
  if (activity.type === 'drag-match') {
    return activity.pairs.map((pair) => ({
      question: englishLabel(pair.item.label),
      accepted: valueOf(pair.target.label),
    }));
  }
  if (activity.type === 'fill-blank' && activity.input === 'number') {
    const filled = activity.blanks.reduce(
      (text, { id, answer }) => text.replace(`{${id}}`, englishLabel(answer)),
      englishLabel(activity.text),
    );
    const [question = '', result = ''] = filled.split('=');
    return [{ question, accepted: Number(result) }];
  }
  return [];
}

describe.each(lessons.map((lesson) => [lesson.lessonId, lesson] as const))(
  'content rules: %s',
  (lessonId, lesson) => {
    it('has short prompts, kind words and no links or markup', () => {
      for (const { prompt } of lesson.activities) {
        expect(prompt.en.split(/\s+/).length, prompt.en).toBeLessThanOrEqual(MAX_PROMPT_WORDS);
      }
      for (const text of texts(lesson)) {
        expect(text).not.toMatch(UNKIND);
        expect(text).not.toMatch(FORBIDDEN);
      }
    });

    it('stays in the language it teaches', () => {
      if (lesson.island !== 'language') return;
      const taught = lesson.contentLanguage ?? 'en';
      for (const { prompt, hint, feedback } of lesson.activities) {
        for (const text of [prompt, hint, feedback.correct, feedback.retry]) {
          if (taught === 'vi') expect(text?.vi ?? '').not.toMatch(/tiếng Anh/i);
          else expect(text?.en ?? '').not.toMatch(/Vietnamese/i);
        }
      }
      if (taught === 'vi') return;
      for (const activity of lesson.activities) {
        const shown = [activity.prompt.en, activity.hint?.en ?? '', ...englishTexts(activity)];
        for (const english of shown) {
          expect(english, activity.id).not.toMatch(VIETNAMESE_LETTERS);
        }
      }
    });

    it('has few formats, and typing only once near the end', () => {
      const types = lesson.activities.map(({ type }) => type);
      const limit = FORMAT_EXCEPTIONS[lessonId] ?? MAX_FORMATS;
      expect(new Set(types).size).toBeLessThanOrEqual(limit);
      expect(types.filter((type) => type === 'short-answer').length).toBeLessThanOrEqual(1);
      expect(types.slice(0, -2)).not.toContain('short-answer');
    });

    it('has enough hints and moves the correct choice around', () => {
      const hints = lesson.activities.filter((activity) => activity.hint).length;
      expect(hints).toBeGreaterThanOrEqual(lesson.activities.length >= 4 ? 2 : 1);
      const positions = lesson.activities.flatMap((activity) =>
        activity.type === 'tap-choice'
          ? [activity.choices.findIndex((choice) => choice.correct)]
          : [],
      );
      if (positions.length >= 3) expect(new Set(positions).size).toBeGreaterThan(1);
    });

    it('accepts the right answer of every calculation', () => {
      for (const { question, accepted } of lesson.activities.flatMap(calculations)) {
        const answer = solve(question);
        if (answer !== undefined) expect(accepted, question).toBe(answer);
      }
    });

    it('gives every item of an activity its own name and picture file', () => {
      for (const activity of lesson.activities) {
        const items = itemsOf(activity);
        for (const language of ['en', 'vi'] as const) {
          const groups =
            activity.type === 'drag-match'
              ? [activity.pairs.map((pair) => pair.item), activity.pairs.map((pair) => pair.target)]
              : [items];
          for (const group of groups) {
            const names = group.map(({ label }) =>
              typeof label === 'string' ? label : label[language],
            );
            expect(new Set(names).size, names.join(', ')).toBe(names.length);
          }
        }
        for (const { image } of items) {
          if (image && isFigure(image)) {
            expect(existsSync(join(SEED_DIR, lessonId, image)), image).toBe(true);
          }
        }
      }
    });
  },
);
