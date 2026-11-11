import { describe, expect, it } from 'vitest';

import { describeActivity, relativeTime, type ActivityEntry } from './activityFeedFormat';

const now = Date.parse('2026-11-06T12:00:00Z');
const entry = (over: Partial<ActivityEntry>): ActivityEntry => ({
    UserId: 'u', UserName: 'Anna', ItemId: 'i', ItemName: 'Pilot', ItemType: 'Episode', PlayedAt: '2026-11-06T11:00:00Z', ...over
});

describe('relativeTime', () => {
    it.each([
        [ '2026-11-06T11:59:30Z', 'now' ],
        [ '2026-11-06T11:55:00Z', '5 minutes ago' ],
        [ '2026-11-06T09:00:00Z', '3 hours ago' ],
        [ '2026-11-05T11:00:00Z', 'yesterday' ],
        [ '2026-11-01T12:00:00Z', '5 days ago' ]
    ])('%s is %s', (iso, text) => {
        expect(relativeTime(iso, now, 'en')).toBe(text);
    });
});

describe('describeActivity', () => {
    it('names a movie by its title', () => {
        expect(describeActivity(entry({ ItemType: 'Movie', ItemName: 'Heat' }))).toBe('Heat');
    });

    it('names an episode by series, season and episode', () => {
        expect(describeActivity(entry({ SeriesName: 'Test Show', SeasonNumber: 1, EpisodeNumber: 2 }))).toBe('Test Show · S1:E2 · Pilot');
    });

    it('copes with an episode that has no numbers', () => {
        expect(describeActivity(entry({ SeriesName: 'Test Show' }))).toBe('Test Show · Pilot');
    });
});
