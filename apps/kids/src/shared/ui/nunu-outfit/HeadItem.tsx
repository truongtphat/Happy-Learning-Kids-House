import type { Outfit } from '@dreamylearn/lesson-schema';
import type { ReactNode } from 'react';

import type { NunuEyes } from '../nunu';
import { AstronautVisor } from './head-items/AstronautVisor';
import { DivingMask } from './head-items/DivingMask';
import { ExplorerHat } from './head-items/ExplorerHat';
import { FlowerWreath } from './head-items/FlowerWreath';
import { Glasses } from './head-items/Glasses';
import { LeafCrown } from './head-items/LeafCrown';
import { PartyHat } from './head-items/PartyHat';
import { StrawHat } from './head-items/StrawHat';

type HeadItemProps = { item: Outfit['head']; eyes: NunuEyes; width: number; height: number };

/** The items are drawn for this distance between the eyes, with 0,0 in their middle. */
const DRAWN_EYE_DISTANCE = 104;
const ITEMS: Record<Exclude<Outfit['head'], 'none'>, () => ReactNode> = {
  'leaf-crown': LeafCrown,
  'diving-mask': DivingMask,
  'astronaut-visor': AstronautVisor,
  'flower-wreath': FlowerWreath,
  'straw-hat': StrawHat,
  'explorer-hat': ExplorerHat,
  glasses: Glasses,
  'party-hat': PartyHat,
};

/** They sit on the head, the others in front of the face. */
const HATS: readonly Outfit['head'][] = ['flower-wreath', 'straw-hat', 'explorer-hat', 'party-hat'];

export function HeadItem({ item, eyes, width, height }: HeadItemProps) {
  if (item === 'none') return null;
  const Item = ITEMS[item];
  const shift = HATS.includes(item) ? (eyes.headShift ?? 0) : 0;
  const scale = eyes.distance / DRAWN_EYE_DISTANCE;
  return (
    <svg
      data-head-item={item}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax meet"
      className="absolute inset-0 size-full overflow-visible"
    >
      <g
        transform={`translate(${eyes.x} ${eyes.y}) rotate(${eyes.tilt}) translate(${shift} 0) scale(${scale})`}
      >
        <Item />
      </g>
    </svg>
  );
}
