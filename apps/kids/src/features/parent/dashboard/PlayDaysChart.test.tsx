import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayDaysChart } from './PlayDaysChart';

const DAYS = [
  { date: '2026-12-14', seconds: 0 },
  { date: '2026-12-15', seconds: 600 },
  { date: '2026-12-16', seconds: 0 },
  { date: '2026-12-17', seconds: 0 },
  { date: '2026-12-18', seconds: 0 },
  { date: '2026-12-19', seconds: 0 },
  { date: '2026-12-20', seconds: 0 },
];

describe('PlayDaysChart', () => {
  it('showsSevenDaysWithMinutes', () => {
    render(<PlayDaysChart days={DAYS} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(7);
    expect(screen.getByText('10 min')).toBeInTheDocument();
  });

  it('showsNoBarForADayOfZeroMinutes', () => {
    const { container } = render(
      <PlayDaysChart days={DAYS.map((day) => ({ ...day, seconds: day.seconds && 20 }))} />,
    );
    const heights = [...container.querySelectorAll<HTMLElement>('[style]')].map(
      ({ style }) => style.height,
    );
    expect(heights).toEqual(Array(7).fill('0%'));
  });
});
