import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PicturePin } from './PicturePin';

describe('PicturePin', () => {
  it('needsExactlyThreePicturesToConfirm', async () => {
    const onConfirm = vi.fn();
    render(<PicturePin title="Pin" onConfirm={onConfirm} />);
    const user = userEvent.setup();
    const confirm = screen.getByRole('button', { name: 'Done' });

    await user.click(screen.getByRole('button', { name: /Sun/ }));
    await user.click(screen.getByRole('button', { name: /Moon/ }));
    expect(confirm).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /^Star$/ }));
    expect(confirm).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /Cloud/ }));
    expect(screen.getByText('3 of 3 chosen')).toBeInTheDocument();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith(['sun', 'moon', 'star']);
  });

  it('resetClearsTheSelection', async () => {
    render(<PicturePin title="Pin" onConfirm={vi.fn()} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Sun/ }));
    expect(screen.getByText('1 of 3 chosen')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByText('0 of 3 chosen')).toBeInTheDocument();
  });
});
