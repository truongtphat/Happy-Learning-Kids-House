import { afterEach, describe, expect, it, vi } from 'vitest';

import { outfitLayers } from './outfit-layers';
import { tintLayer } from './tint-layer';

afterEach(() => vi.restoreAllMocks());

describe('tintLayer', () => {
  it('multiplies the layer by the color, then keeps only its shape', () => {
    const steps: string[] = [];
    const context = {
      globalCompositeOperation: 'source-over',
      fillStyle: '',
      drawImage() {
        steps.push(`draw ${this.globalCompositeOperation}`);
      },
      fillRect(...box: number[]) {
        steps.push(`fill ${this.globalCompositeOperation} ${this.fillStyle} ${box.join(',')}`);
      },
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);

    const canvas = tintLayer(new Image(), '#5f9a96', 270, 480);

    expect(steps).toEqual([
      'draw source-over',
      'fill multiply #5f9a96 0,0,270,480',
      'draw destination-in',
    ]);
    expect([canvas.width, canvas.height]).toEqual([270, 480]);
  });
});

describe('outfitLayers', () => {
  it('needs nothing for the original colors', () => {
    expect(outfitLayers('think', { head: 'none', scarf: 'mustard', backpack: 'blue' })).toEqual([]);
  });

  it('names a layer for each changed part', () => {
    expect(outfitLayers('clap', { head: 'none', scarf: 'teal', backpack: 'green' })).toEqual([
      { url: '/art/nunu/clap-scarf-v1.webp', color: '#5f9a96' },
      { url: '/art/nunu/clap-backpack-v1.webp', color: '#7d9f6e' },
    ]);
  });
});
