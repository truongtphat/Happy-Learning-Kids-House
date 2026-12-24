import type { Page } from '@playwright/test';

export type Text = { en: string; vi: string };

/** A question of one format: how an author writes it, and how a child who sees English answers it. */
export type NewQuestion = {
  /** As the Studio calls it. */
  format: string;
  prompt: Text;
  write: (studio: Page) => Promise<void>;
  answer: (child: Page) => Promise<void>;
};

export async function fill(page: Page, field: string, text: Text): Promise<void> {
  await page.locator(`[data-field="${field}.en"]`).fill(text.en);
  await page.locator(`[data-field="${field}.vi"]`).fill(text.vi);
}

export function tapButton(page: Page, name: string): Promise<void> {
  return page.getByRole('button', { name, exact: true }).click();
}

async function makeBlank(studio: Page, language: 'en' | 'vi', word: string): Promise<void> {
  await studio.locator(`[data-field="text.${language}"]`).evaluate((element, marked) => {
    const input = element as HTMLInputElement;
    const start = input.value.indexOf(marked);
    input.focus();
    input.setSelectionRange(start, start + marked.length);
  }, word);
  const name = { en: 'English', vi: 'Vietnamese' }[language];
  await tapButton(studio, `Make it a blank (${name})`);
}

/** One question in each of the formats added with M21; the typed answer comes last. */
export const NEW_FORMAT_QUESTIONS: NewQuestion[] = [
  {
    format: 'Multiple choice',
    prompt: { en: 'Which are bigger than five?', vi: 'Số nào lớn hơn năm?' },
    write: async (studio) => {
      await fill(studio, 'choices.0.label', { en: 'six', vi: 'sáu' });
      await fill(studio, 'choices.1.label', { en: 'nine', vi: 'chín' });
      await fill(studio, 'choices.2.label', { en: 'two', vi: 'hai' });
    },
    answer: async (child) => {
      await tapButton(child, 'six');
      await tapButton(child, 'nine');
    },
  },
  {
    format: 'Sort into groups',
    prompt: { en: 'Put each one in its group.', vi: 'Xếp vào đúng nhóm.' },
    write: async (studio) => {
      await fill(studio, 'groups.0.label', { en: 'Big', vi: 'Lớn' });
      await fill(studio, 'groups.1.label', { en: 'Small', vi: 'Nhỏ' });
      await fill(studio, 'items.0.label', { en: 'house', vi: 'ngôi nhà' });
      await fill(studio, 'items.1.label', { en: 'ant', vi: 'con kiến' });
      await fill(studio, 'items.2.label', { en: 'ship', vi: 'con tàu' });
    },
    answer: async (child) => {
      for (const [item, group] of [
        ['house', 'Big'],
        ['ant', 'Small'],
        ['ship', 'Big'],
      ] as const) {
        await tapButton(child, item);
        // Near the corner: items already in the group lie in its middle.
        await child
          .getByRole('button', { name: group, exact: true })
          .click({ position: { x: 12, y: 12 } });
      }
    },
  },
  {
    format: 'Fill in the blank',
    prompt: { en: 'Choose the right word.', vi: 'Chọn từ đúng.' },
    write: async (studio) => {
      await fill(studio, 'text', { en: 'Seven and one is eight.', vi: 'Bảy thêm một là tám.' });
      await makeBlank(studio, 'en', 'eight');
      await makeBlank(studio, 'vi', 'tám');
      await fill(studio, 'extra.0', { en: 'nine', vi: 'chín' });
    },
    answer: async (child) => {
      await tapButton(child, 'eight');
      await tapButton(child, 'Empty place');
    },
  },
  {
    format: 'Short answer',
    prompt: { en: 'What comes after three?', vi: 'Sau số ba là số mấy?' },
    write: async (studio) => {
      await studio.locator('[data-field="accepted.en.0"]').fill('four');
      await tapButton(studio, 'Right answers (Vietnamese), Add answer');
      await studio.locator('[data-field="accepted.vi.0"]').fill('bốn');
    },
    answer: (child) => child.getByRole('textbox').fill('Four'),
  },
];
