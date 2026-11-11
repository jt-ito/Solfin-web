import { describe, expect, it } from 'vitest';

import { formatRating, sortRatings } from './externalRatingsFormat';

describe('formatRating', () => {
    it.each([
        [ { Source: 'imdb', Value: 9.3, Score: 93 }, '9.3' ],
        [ { Source: 'letterboxd', Value: 4.6, Score: 92 }, '4.6★' ],
        [ { Source: 'letterboxd', Value: 3.5 }, '3.5★' ],
        [ { Source: 'tomatoes', Value: 91, Score: 91 }, '91%' ],
        [ { Source: 'metacritic', Score: 82.4 }, '82%' ],
        [ { Source: 'imdb' }, undefined ],
        [ { Source: 'tomatoes' }, undefined ]
    ])('%j shows as %s', (rating, text) => {
        expect(formatRating(rating)).toBe(text);
    });
});

describe('sortRatings', () => {
    it('keeps a steady order and drops empty ones', () => {
        const sorted = sortRatings([
            { Source: 'metacritic', Score: 80 },
            { Source: 'tomatoes' },
            { Source: 'letterboxd', Score: 90 },
            { Source: 'imdb', Value: 8 }
        ]);

        expect(sorted.map(r => r.Source)).toEqual([ 'imdb', 'letterboxd', 'metacritic' ]);
    });
});
