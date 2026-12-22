import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BottomBar } from './BottomBar';

describe('BottomBar', () => {
  it('shows only the action while there is nothing to say', () => {
    render(<BottomBar action={<button type="button">Check</button>} />);
    expect(screen.getByRole('button', { name: 'Check' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('announces the message in the same status region', () => {
    const { rerender } = render(<BottomBar />);
    const status = screen.getByRole('status');
    rerender(<BottomBar tone="retry" message="Try again" detail="Count slowly" />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('Try again');
    expect(status).toHaveTextContent('Count slowly');
  });

  it('never shows the result by color alone', () => {
    const { container, rerender } = render(<BottomBar tone="correct" message="Great job!" />);
    expect(container.querySelector('[data-icon="check"]')).not.toBeNull();
    rerender(<BottomBar tone="retry" message="Try again" />);
    expect(container.querySelector('[data-icon="again"]')).not.toBeNull();
  });
});
