import { describe, expect, it, vi } from 'vitest';

// The page that reads the features from the server is not needed here
vi.mock('./customization', () => ({ getCustomization: vi.fn() }));
vi.mock('lib/jellyfin-apiclient', () => ({ ServerConnections: { currentApiClient: vi.fn() } }));

import { FEATURES, isCustomized, PRESETS, toPresetName } from './features';

describe('feature presets', () => {
    it('has Jellyfin switch every feature off and Toridame switch every feature on', () => {
        expect(FEATURES.every(f => PRESETS.jellyfin[f.key] === false)).toBe(true);
        expect(FEATURES.every(f => PRESETS.toridame[f.key] === true)).toBe(true);
    });

    it('is customized once one feature differs from the preset', () => {
        expect(isCustomized('toridame', PRESETS.toridame)).toBe(false);
        expect(isCustomized('toridame', { ...PRESETS.toridame, catchUp: false })).toBe(true);
        expect(isCustomized('jellyfin', { ...PRESETS.jellyfin, bookmarks: true })).toBe(true);
    });

    it('falls back to Toridame for an unknown preset name', () => {
        expect(toPresetName('jellyfin')).toBe('jellyfin');
        expect(toPresetName(undefined)).toBe('toridame');
    });
});
