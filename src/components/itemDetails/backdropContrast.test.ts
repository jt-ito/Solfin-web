import { describe, expect, it } from 'vitest';

import { needsContrastBackdrop } from './backdropContrast';

const createBuffer = (width: number, height: number, fill: (x: number, y: number) => [number, number, number]) => {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const [r, g, b] = fill(x, y);
            const idx = (y * width + x) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = 255;
        }
    }
    return data;
};

describe('needsContrastBackdrop', () => {
    const region = { x0: 0.25, y0: 0.25, x1: 0.75, y1: 0.75 };

    it('returns false for a dark backdrop', () => {
        const pixels = createBuffer(20, 20, () => [20, 20, 28]);
        expect(needsContrastBackdrop(pixels, 20, 20, region)).toBe(false);
    });

    it('returns true for a uniformly bright backdrop', () => {
        const pixels = createBuffer(20, 20, () => [180, 190, 210]);
        expect(needsContrastBackdrop(pixels, 20, 20, region)).toBe(true);
    });

    it('returns true when over 35% of the region is bright even if the rest is dark', () => {
        const pixels = createBuffer(20, 20, (x) => (x >= 11 ? [210, 210, 220] : [15, 15, 20]));
        expect(needsContrastBackdrop(pixels, 20, 20, region)).toBe(true);
    });

    it('returns false for a moody or moderately lit backdrop with small highlights', () => {
        const pixels = createBuffer(20, 20, (x) => (x >= 13 ? [140, 140, 150] : [55, 55, 65]));
        expect(needsContrastBackdrop(pixels, 20, 20, region)).toBe(false);
    });

    it('returns false when bright pixels are only outside the text region', () => {
        const pixels = createBuffer(20, 20, (x, y) => {
            const inside = x >= 5 && x < 15 && y >= 5 && y < 15;
            return inside ? [18, 18, 24] : [240, 240, 250];
        });
        expect(needsContrastBackdrop(pixels, 20, 20, region)).toBe(false);
    });
});
