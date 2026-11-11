import { describe, expect, it } from 'vitest';

import { getSubtitlePreset, SUBTITLE_PRESETS } from './subtitlePresets';

describe('subtitle presets', () => {
    it('finds presets by name and nothing else', () => {
        expect(getSubtitlePreset('yellow')?.textColor).toBe('#ffff00');
        expect(getSubtitlePreset('')).toBeUndefined();
        expect(getSubtitlePreset('toString')).toBeUndefined();
        expect(getSubtitlePreset('__proto__')).toBeUndefined();
    });

    it('only uses values the settings form offers', () => {
        const sizes = [ 'smaller', 'small', '', 'large', 'larger', 'extralarge' ];
        const shadows = [ 'none', 'raised', 'depressed', 'uniform', '' ];
        const colors = [ '#ffffff', '#d3d3d3', '#808080', '#ffff00', '#008000', '#00ffff', '#0000ff', '#ff00ff', '#ff0000', '#000000' ];
        for (const preset of Object.values(SUBTITLE_PRESETS)) {
            expect(sizes).toContain(preset.textSize);
            expect(shadows).toContain(preset.dropShadow);
            expect(colors).toContain(preset.textColor);
            expect([ 'normal', 'bold' ]).toContain(preset.textWeight);
        }
    });
});
