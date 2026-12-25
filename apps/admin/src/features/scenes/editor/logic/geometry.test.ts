import { describe, expect, it } from 'vitest';

import { coveredByCard, screenOf, toPlace, toRect } from './geometry';

const playArea = { x: 0, y: 60, width: 1000, height: 600 };
const card = { x: 390, y: 64, width: 540, height: 580 };

describe('geometry', () => {
  it('gives the same place there and back', () => {
    const place = { x: 29, bottom: 13.7, width: 8.5 };
    const rect = toRect(place, playArea);
    expect(rect).toMatchObject({ x: 290, width: 85, height: 85 });
    expect(rect.y + rect.height).toBeCloseTo(577.8);
    expect(toPlace(rect, playArea)).toEqual(place);
  });

  it('says how much of a friend the card covers', () => {
    const friend = { x: 300, y: 300, width: 90, height: 90 };
    expect(coveredByCard(friend, card)).toBe('no');
    expect(coveredByCard({ ...friend, x: 340 }, card)).toBe('partly');
    expect(coveredByCard({ ...friend, x: 400 }, card)).toBe('fully');
  });

  it('knows which place is shown from where the card is', () => {
    const nunu = { x: 90, y: 200, width: 220, height: 330 };
    expect(screenOf({ playArea, card, nunu })).toBe('wide');
    const above = { x: 10, y: 60, width: 370, height: 500 };
    expect(screenOf({ playArea, card: above, nunu: { ...nunu, x: 16, y: 600 } })).toBe('phone');
  });
});
