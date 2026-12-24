import '../../../shared/i18n/i18n';

import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { ArtWeek } from './ArtWeek';

const days = (art: Record<number, [seconds: number, drawings: number]>) =>
  Array.from({ length: 28 }, (_, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, '0')}`,
    seconds: 600,
    artSeconds: art[index]?.[0] ?? 0,
    drawings: art[index]?.[1] ?? 0,
  }));

it('adds up the minutes and drawings of the last seven days', () => {
  render(<ArtWeek days={days({ 3: [6000, 9], 25: [400, 2], 27: [320, 1] })} />);
  expect(screen.getByText('Last 7 days: 12 min, 3 drawings')).toBeInTheDocument();
  expect(screen.getByText(/We never receive them/)).toBeInTheDocument();
});

it('stays after the first visit, also in a week without drawing', () => {
  render(<ArtWeek days={days({ 3: [600, 1] })} />);
  expect(screen.getByText('Last 7 days: 0 min, 0 drawings')).toBeInTheDocument();
});

it('says nothing about the Art corner to a family that never used it', () => {
  const { container } = render(<ArtWeek days={days({})} />);
  expect(container).toBeEmptyDOMElement();
});
