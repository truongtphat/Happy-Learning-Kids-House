import '../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ChildForm } from './ChildForm';
import type { ChildProfile } from './children-api';

const MIMI = {
  id: 'child-1',
  nickname: 'Mimi',
  avatarId: 'bear',
  birthYear: new Date().getFullYear() - 7,
  uiLocale: 'vi',
} as ChildProfile;

function languageField(child?: ChildProfile) {
  render(<ChildForm child={child} onSaved={vi.fn()} onCancel={vi.fn()} />);
  return screen.getByLabelText<HTMLSelectElement>('Language');
}

describe('ChildForm language', () => {
  it('starts a new child in English and offers both languages', () => {
    const field = languageField();
    expect(field).toHaveValue('en');
    expect(Array.from(field.options, ({ value, text }) => [value, text])).toEqual([
      ['en', 'English'],
      ['vi', 'Tiếng Việt'],
    ]);
  });

  it('keeps the language of an existing child', () => {
    expect(languageField(MIMI)).toHaveValue('vi');
  });

  it('falls back to English for a language this app does not know', () => {
    expect(languageField({ ...MIMI, uiLocale: 'fr' })).toHaveValue('en');
  });
});
