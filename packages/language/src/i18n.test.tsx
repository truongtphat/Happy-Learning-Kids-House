import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { changeLanguage, startI18n, useLanguage } from './i18n';

function CurrentLanguage() {
  return <p>{useLanguage()}</p>;
}

describe('useLanguage', () => {
  it('follows a change of language', async () => {
    startI18n({ en: { hello: 'Hello' }, vi: { hello: 'Xin chào' } });
    render(<CurrentLanguage />);
    expect(screen.getByText('en')).toBeInTheDocument();

    await act(() => changeLanguage('vi'));
    expect(screen.getByText('vi')).toBeInTheDocument();
  });

  it('starts in the saved language', () => {
    localStorage.setItem('dreamylearn.language', 'vi');
    const i18n = startI18n({ en: { hello: 'Hello' }, vi: { hello: 'Xin chào' } });
    expect(i18n.language).toBe('vi');
    expect(i18n.t('hello')).toBe('Xin chào');
  });
});
