import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { startNewestApp } from '../../shared/app-update/start-newest-app';
import { NewerAppNeeded } from './NewerAppNeeded';

vi.mock('../../shared/app-update/start-newest-app', () => ({ startNewestApp: vi.fn() }));

describe('NewerAppNeeded', () => {
  afterEach(() => vi.restoreAllMocks());

  it('says what is needed and starts the update only once', async () => {
    render(<NewerAppNeeded onBackToMap={() => undefined} />);
    expect(
      screen.getByRole('heading', { name: 'This lesson needs the newest app.' }),
    ).toBeInTheDocument();
    const update = screen.getByRole('button', { name: 'Update' });
    await userEvent.click(update);
    expect(update).toBeDisabled();
    expect(startNewestApp).toHaveBeenCalledOnce();
  });

  it('offers only the way back while offline', async () => {
    const onBackToMap = vi.fn();
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<NewerAppNeeded onBackToMap={onBackToMap} />);
    expect(screen.queryByRole('button', { name: 'Update' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the map' }));
    expect(onBackToMap).toHaveBeenCalledOnce();

    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument();
  });
});
