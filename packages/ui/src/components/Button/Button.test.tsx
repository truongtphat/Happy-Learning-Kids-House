import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('renders its label', () => {
    render(<Button>Start</Button>);
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });

  it('calls onClick when tapped', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Start</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled>
        Start
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is reachable with the keyboard', async () => {
    render(<Button>Start</Button>);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus();
  });

  it('has a compact size for the Studio', () => {
    render(<Button size="compact">Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('min-h-11', 'text-base');
  });

  it('has a child-sized tap target', () => {
    const { rerender } = render(<Button size="md">Start</Button>);
    expect(screen.getByRole('button', { name: 'Start' })).toHaveClass('min-h-14');

    rerender(<Button size="lg">Start</Button>);
    expect(screen.getByRole('button', { name: 'Start' })).toHaveClass('min-h-16');
  });

  it('hides the icon from screen readers', () => {
    render(<Button icon={<span>*</span>}>Start</Button>);
    const iconWrapper = screen.getByText('*').parentElement;
    expect(iconWrapper).toHaveAttribute('aria-hidden', 'true');
  });
});
