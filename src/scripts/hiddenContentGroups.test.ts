import { describe, expect, it } from 'vitest';

import { describeEntry, groupHiddenContent } from './hiddenContentGroups';
import type { HiddenContentEntry } from './hiddenContent';

let nextId = 0;
const entry = (over: Partial<HiddenContentEntry>): HiddenContentEntry => ({ ItemId: `id${nextId++}`, Name: 'x', Type: 'Movie', ...over });

describe('groupHiddenContent', () => {
    it('puts movies apart from shows and keeps names in order', () => {
        const groups = groupHiddenContent([
            entry({ Name: 'Zebra', Type: 'Movie' }),
            entry({ Name: 'apple', Type: 'Movie' }),
            entry({ ItemId: 's1', Name: 'Some Show', Type: 'Series' })
        ]);

        expect(groups.movies.map(m => m.Name)).toEqual([ 'apple', 'Zebra' ]);
        expect(groups.shows.map(s => s.name)).toEqual([ 'Some Show' ]);
    });

    it('groups seasons and episodes under their show, whole show first, then in order', () => {
        const groups = groupHiddenContent([
            entry({ ItemId: 'e2', Name: 'Two', Type: 'Episode', SeriesId: 's1', SeriesName: 'Show', SeasonNumber: 1, EpisodeNumber: 2 }),
            entry({ ItemId: 'e1', Name: 'One', Type: 'Episode', SeriesId: 's1', SeriesName: 'Show', SeasonNumber: 1, EpisodeNumber: 1 }),
            entry({ ItemId: 'ss', Name: 'Season 2', Type: 'Season', SeriesId: 's1', SeriesName: 'Show', SeasonNumber: 2 }),
            entry({ ItemId: 's1', Name: 'Show', Type: 'Series' })
        ]);

        expect(groups.shows).toHaveLength(1);
        expect(groups.shows[0].entries.map(e => e.ItemId)).toEqual([ 's1', 'ss', 'e1', 'e2' ]);
    });

    it('keeps an episode of a show that is not hidden itself in a group of that show', () => {
        const groups = groupHiddenContent([ entry({ ItemId: 'e1', Name: 'One', Type: 'Episode', SeriesId: 's9', SeriesName: 'Other Show' }) ]);

        expect(groups.shows[0]).toMatchObject({ id: 's9', name: 'Other Show' });
    });

    it('searches item and show names, ignoring case', () => {
        const entries = [
            entry({ Name: 'Dune', Type: 'Movie' }),
            entry({ ItemId: 'e1', Name: 'Pilot', Type: 'Episode', SeriesId: 's1', SeriesName: 'Breaking Bad' })
        ];

        expect(groupHiddenContent(entries, 'dUn').movies).toHaveLength(1);
        expect(groupHiddenContent(entries, 'dUn').shows).toHaveLength(0);
        expect(groupHiddenContent(entries, 'breaking').shows).toHaveLength(1);
        expect(groupHiddenContent(entries, 'nothing')).toEqual({ movies: [], shows: [] });
    });
});

describe('describeEntry', () => {
    it('labels episodes with season and episode numbers', () => {
        expect(describeEntry(entry({ Type: 'Episode', Name: 'Pilot', SeasonNumber: 1, EpisodeNumber: 2 }), 'Whole show', 'Season')).toBe('S01E02 Pilot');
        expect(describeEntry(entry({ Type: 'Season', SeasonNumber: 3 }), 'Whole show', 'Season')).toBe('Season 3');
        expect(describeEntry(entry({ Type: 'Series' }), 'Whole show', 'Season')).toBe('Whole show');
        expect(describeEntry(entry({ Type: 'Movie', Name: 'Dune' }), 'Whole show', 'Season')).toBe('Dune');
    });
});
