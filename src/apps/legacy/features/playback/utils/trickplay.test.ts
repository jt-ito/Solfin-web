import { describe, expect, it } from 'vitest';

import { getTrickplayTile } from './trickplay';

const info = { Width: 320, Height: 180, TileWidth: 10, TileHeight: 10, ThumbnailCount: 150, Interval: 10000, Bandwidth: 0 };
const seconds = (value: number) => value * 10_000_000;

describe('getTrickplayTile()', () => {
    it('finds the image on its sheet', () => {
        expect(getTrickplayTile(info, seconds(125))).toEqual({ sheet: 0, lastSheet: 1, x: 640, y: 180 });
        expect(getTrickplayTile(info, seconds(1000))).toEqual({ sheet: 1, lastSheet: 1, x: 0, y: 0 });
    });

    it('shows the last image at the very end', () => {
        expect(getTrickplayTile(info, seconds(1509))).toEqual({ sheet: 1, lastSheet: 1, x: 2880, y: 720 });
    });
});
