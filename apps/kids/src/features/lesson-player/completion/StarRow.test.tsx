import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StarRow } from './StarRow';

describe('StarRow', () => {
  it('shows filled and empty stars', () => {
    const { container } = render(<StarRow stars={2} max={3} label="2 of 3 stars" />);
    const stars = container.querySelectorAll('[data-filled]');
    expect(stars).toHaveLength(3);
    expect(container.querySelectorAll('[data-filled="true"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-filled="false"]')).toHaveLength(1);
  });

  it('has a text alternative', () => {
    render(<StarRow stars={2} max={3} label="2 of 3 stars" />);
    expect(screen.getByText('2 of 3 stars')).toBeInTheDocument();
  });

  it('animates only when asked', () => {
    const { container, rerender } = render(<StarRow stars={2} max={3} label="x" animate />);
    const animated = container.querySelectorAll('[data-filled="true"]');
    animated.forEach((star) => {
      expect(star.className).toContain('animate-star-pop');
      expect(star.className).toContain('motion-reduce:animate-none');
    });

    rerender(<StarRow stars={2} max={3} label="x" />);
    expect(container.querySelector('.animate-star-pop')).toBeNull();
  });
});
