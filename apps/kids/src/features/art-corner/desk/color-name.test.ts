import { readFileSync } from 'node:fs';

import { artCornerSchema } from '@dreamylearn/lesson-schema';
import { expect, it } from 'vitest';

import en from '../../../locales/en.json';
import { colorName } from './color-name';

// Tests run in apps/kids.
const file = '../../content/art-corner/art-corner.json';
const { boxes } = artCornerSchema.parse(JSON.parse(readFileSync(file, 'utf8')));

it('gives every shipped color a name', () => {
  const names = Object.fromEntries(boxes.map(({ id, colors }) => [id, colors.map(colorName)]));
  expect(names).toMatchInlineSnapshot(`
    {
      "bright": [
        "red",
        "orange",
        "yellow",
        "lightGreen",
        "green",
        "skyBlue",
        "blue",
        "purple",
        "pink",
        "peach",
        "brown",
        "black",
      ],
      "nature": [
        "cream",
        "peach",
        "lightBrown",
        "lightBrown",
        "brown",
        "darkBrown",
        "olive",
        "darkGreen",
        "olive",
        "orange",
        "gray",
        "white",
      ],
      "soft": [
        "pink",
        "peach",
        "cream",
        "lightGreen",
        "lightGreen",
        "lightGreen",
        "skyBlue",
        "skyBlue",
        "lightPurple",
        "lightPink",
        "cream",
        "gray",
      ],
    }
  `);
  for (const name of Object.values(names).flat()) expect(en.draw.colors[name]).toBeTruthy();
});
