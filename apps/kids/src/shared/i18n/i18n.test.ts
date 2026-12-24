import { beforeEach, describe, expect, it, vi } from 'vitest';

const STORAGE_KEY = 'dreamylearn.language';

/** Loads the module anew, as a page load does. */
async function startApp(savedLanguage?: string) {
  if (savedLanguage) localStorage.setItem(STORAGE_KEY, savedLanguage);
  vi.resetModules();
  const { default: i18n } = await import('./i18n');
  const { changeLanguage } = await import('@dreamylearn/language/i18n');
  return { i18n, changeLanguage };
}

describe('i18n', () => {
  beforeEach(() => {
    document.documentElement.lang = '';
  });

  it.each([
    ['vi', 'vi'],
    ['en', 'en'],
    ['fr', 'en'],
    [undefined, 'en'],
  ])('starts with "%s" saved in "%s"', async (saved, expected) => {
    const { i18n } = await startApp(saved);
    expect(i18n.language).toBe(expected);
  });

  it('remembers a new language and tells the page', async () => {
    const { i18n, changeLanguage } = await startApp();
    await changeLanguage('vi');

    expect(i18n.language).toBe('vi');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('vi');
    expect(document.documentElement.lang).toBe('vi');
  });

  it('shows English where the Vietnamese text is missing', async () => {
    const { i18n } = await startApp('vi');
    i18n.addResource('en', 'translation', 'onlyInEnglish', 'Hello');

    expect(i18n.t('onlyInEnglish')).toBe('Hello');
  });
});
