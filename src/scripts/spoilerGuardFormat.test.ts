import { describe, expect, it } from 'vitest';

import { isSpoilerGuarded } from './spoilerGuardFormat';

describe('spoiler guard', () => {
    it('covers unwatched episodes only when switched on', () => {
        expect(isSpoilerGuarded({ Type: 'Episode', UserData: { Played: false } }, true)).toBe(true);
        expect(isSpoilerGuarded({ Type: 'Episode' }, true)).toBe(true);
        expect(isSpoilerGuarded({ Type: 'Episode', UserData: { Played: false } }, false)).toBe(false);
    });

    it('leaves watched and started episodes alone', () => {
        expect(isSpoilerGuarded({ Type: 'Episode', UserData: { Played: true } }, true)).toBe(false);
        expect(isSpoilerGuarded({ Type: 'Episode', UserData: { PlaybackPositionTicks: 5000 } }, true)).toBe(false);
    });

    it('does not touch movies, series or anything else', () => {
        for (const Type of [ 'Movie', 'Series', 'Season', 'Audio' ]) {
            expect(isSpoilerGuarded({ Type, UserData: { Played: false } }, true)).toBe(false);
        }
    });
});
