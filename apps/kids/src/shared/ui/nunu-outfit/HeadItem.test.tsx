import { HEAD_ITEMS } from '@dreamylearn/lesson-schema';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HeadItem } from './HeadItem';

const EYES = { x: 100, y: 140, tilt: -10, distance: 104 };
const draw = (
  item: (typeof HEAD_ITEMS)[number],
  eyes: Parameters<typeof HeadItem>[0]['eyes'] = EYES,
) => render(<HeadItem item={item} eyes={eyes} width={300} height={480} />).container;
const placeOf = (container: HTMLElement) =>
  container.querySelector('svg > g')!.getAttribute('transform');

describe('HeadItem', () => {
  it.each(HEAD_ITEMS.filter((item) => item !== 'none'))('draws %s', (item) => {
    const container = draw(item);
    expect(container.querySelector(`[data-head-item="${item}"] path`)).not.toBeNull();
  });

  it('draws nothing for none', () => {
    expect(draw('none')).toBeEmptyDOMElement();
  });

  it('puts a hat on the middle of a turned head, and glasses in front of the eyes', () => {
    const turned = { ...EYES, headShift: -24 };
    expect(placeOf(draw('straw-hat', turned))).toContain('translate(-24 0)');
    expect(placeOf(draw('glasses', turned))).toBe(placeOf(draw('glasses')));
  });
});
