import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ScreenFrame } from './ScreenFrame';

describe('ScreenFrame', () => {
  it('renders content in main', () => {
    render(<ScreenFrame>Lesson text</ScreenFrame>);
    expect(within(screen.getByRole('main')).getByText('Lesson text')).toBeInTheDocument();
  });

  it('renders the action bar only when given', () => {
    const { unmount } = render(<ScreenFrame>Body</ScreenFrame>);
    expect(screen.queryByRole('contentinfo')).toBeNull();
    unmount();

    render(<ScreenFrame actionBar={<button type="button">Next</button>}>Body</ScreenFrame>);
    expect(
      within(screen.getByRole('contentinfo')).getByRole('button', { name: 'Next' }),
    ).toBeInTheDocument();
  });

  it('keepsTheActionBarOnScreenOnShortPhones', () => {
    render(<ScreenFrame actionBar={<button type="button">Check</button>}>Body</ScreenFrame>);
    expect(screen.getByRole('contentinfo')).toHaveClass('sticky', 'bottom-0');
  });
});
