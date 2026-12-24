import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LessonLoadError } from './LessonLoadError';

describe('LessonLoadError', () => {
  it('offers only the way back when a new start would not help', async () => {
    const onBackToMap = vi.fn();
    render(<LessonLoadError onBackToMap={onBackToMap} />);
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the map' }));
    expect(onBackToMap).toHaveBeenCalledOnce();
  });

  it('offers a new start when files of the app are gone', () => {
    render(<LessonLoadError canRestart onBackToMap={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to the map' })).toBeInTheDocument();
  });
});
