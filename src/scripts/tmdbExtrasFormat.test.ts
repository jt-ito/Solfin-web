import { describe, expect, it } from 'vitest';

import { formatReviewRating, getElsewhereRows, getLogoUrl, isTmdbLink } from './tmdbExtrasFormat';

describe('tmdb extras formatting', () => {
    it('leaves out the rows with no services', () => {
        const rows = getElsewhereRows({
            Country: 'US',
            Stream: [{ Name: 'Netflix' }],
            Free: [],
            Rent: [{ Name: 'Apple TV' }],
            Buy: []
        });
        expect(rows.map(row => row.key)).toEqual([ 'stream', 'rent' ]);
    });

    it('builds logo addresses only from plain paths', () => {
        expect(getLogoUrl('/a.jpg')).toBe('https://image.tmdb.org/t/p/w92/a.jpg');
        expect(getLogoUrl(null)).toBeUndefined();
        expect(getLogoUrl('https://evil.example/a.jpg')).toBeUndefined();
    });

    it('shows a rating only when there is one', () => {
        expect(formatReviewRating(8)).toBe('8/10');
        expect(formatReviewRating(7.5)).toBe('7.5/10');
        expect(formatReviewRating(null)).toBeUndefined();
        expect(formatReviewRating(0)).toBeUndefined();
    });

    it('links only to TMDb over https', () => {
        expect(isTmdbLink('https://www.themoviedb.org/review/1')).toBe(true);
        expect(isTmdbLink('https://themoviedb.org.evil.example/x')).toBe(false);
        expect(isTmdbLink(null)).toBe(false);
        // Not safe pages on purpose: they must be refused.
        /* eslint-disable sonarjs/no-clear-text-protocols, sonarjs/code-eval */
        expect(isTmdbLink('http://www.themoviedb.org/review/1')).toBe(false);
        expect(isTmdbLink('javascript:alert(1)')).toBe(false);
        /* eslint-enable sonarjs/no-clear-text-protocols, sonarjs/code-eval */
    });
});
