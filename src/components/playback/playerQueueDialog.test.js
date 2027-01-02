import { describe, expect, it } from 'vitest';

import { formatQueueItemSubtitle, formatQueueItemTitle, getMovableTargetIndex } from './playerQueueUtils';

describe('playerQueueDialog helpers', () => {
    it('formats Episode title and subtitle', () => {
        const ep = {
            Type: 'Episode',
            SeriesName: 'Overgeared',
            ParentIndexNumber: 1,
            IndexNumber: 2,
            Name: 'Legendary Class',
            RunTimeTicks: 14400000000
        };
        expect(formatQueueItemTitle(ep)).toBe('Overgeared');
        expect(formatQueueItemSubtitle(ep)).toContain('S1:E2 - Legendary Class');
    });

    it('formats Audio title and subtitle', () => {
        const track = {
            Type: 'Audio',
            Name: 'Track One',
            AlbumArtist: 'Artist A',
            Album: 'Album X'
        };
        expect(formatQueueItemTitle(track)).toBe('Track One');
        expect(formatQueueItemSubtitle(track)).toBe('Artist A • Album X');
    });

    it('bounds reorder target index cleanly', () => {
        expect(getMovableTargetIndex(0, -1, 3)).toBeNull();
        expect(getMovableTargetIndex(2, 1, 3)).toBeNull();
        expect(getMovableTargetIndex(1, -1, 3)).toBe(0);
        expect(getMovableTargetIndex(1, 1, 3)).toBe(2);
    });
});
