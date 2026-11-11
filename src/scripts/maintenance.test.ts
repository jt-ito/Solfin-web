import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
    formatRemaining,
    fromLocalInputValue,
    getRelevantStatus,
    toLocalInputValue,
    type MaintenanceStatus
} from './maintenance';

const status = (over: Partial<MaintenanceStatus>): MaintenanceStatus => ({ Active: false, Message: '', LocksOutUsers: false, ...over });
const now = Date.parse('2026-11-06T12:00:00Z');

describe('formatRemaining', () => {
    it.each([
        [ 0, '0:00' ],
        [ 1000, '0:01' ],
        [ 59_000, '0:59' ],
        [ 61_000, '1:01' ],
        [ 3_599_000, '59:59' ],
        [ 3_600_000, '1:00:00' ],
        [ 3_725_000, '1:02:05' ],
        [ -5000, '0:00' ],
        [ 1500, '0:02' ]
    ])('%i ms is %s', (ms, text) => {
        expect(formatRemaining(ms)).toBe(text);
    });
});

describe('getRelevantStatus', () => {
    it('says nothing when there is no status or nothing going on', () => {
        expect(getRelevantStatus(undefined, now)).toBeUndefined();
        expect(getRelevantStatus(status({}), now)).toBeUndefined();
    });

    it('counts down to the end of maintenance that is going on', () => {
        const end = '2026-11-06T13:00:00Z';

        expect(getRelevantStatus(status({ Active: true, EndsAt: end }), now)).toEqual({ kind: 'active', targetMs: Date.parse(end) });
    });

    it('has no end to count down to when maintenance lasts until it is switched off', () => {
        expect(getRelevantStatus(status({ Active: true }), now)).toEqual({ kind: 'active', targetMs: undefined });
    });

    it('announces a start that is within the notice time only', () => {
        const soon = status({ StartsAt: '2026-11-06T12:30:00Z' });
        const far = status({ StartsAt: '2026-11-06T15:00:00Z' });

        expect(getRelevantStatus(soon, now)?.kind).toBe('upcoming');
        expect(getRelevantStatus(far, now)).toBeUndefined();
        expect(getRelevantStatus(soon, now, 10 * 60 * 1000)).toBeUndefined();
    });
});

describe('local input values', () => {
    it('round trips to the minute', () => {
        const iso = '2026-11-06T13:05:00.000Z';

        expect(fromLocalInputValue(toLocalInputValue(iso))).toBe(iso);
    });

    it('treats an empty or broken value as no end', () => {
        expect(toLocalInputValue(null)).toBe('');
        expect(toLocalInputValue('nonsense')).toBe('');
        expect(fromLocalInputValue('')).toBeNull();
        expect(fromLocalInputValue('nonsense')).toBeNull();
    });
});

// The viewer's clock is set to US Eastern time, where the clocks went forward at 02:00 on 2026-03-08 (UTC 07:00) and
// back at 02:00 on 2026-11-01 (UTC 06:00). A countdown is a difference of two moments, so it must not notice either.
describe('across a daylight saving change', () => {
    let originalZone: string | undefined;

    beforeAll(() => {
        originalZone = process.env.TZ;
        process.env.TZ = 'America/New_York';
    });

    afterAll(() => {
        if (originalZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalZone;
        }
    });

    const at = (iso: string) => Date.parse(iso);

    it('runs on the clock this test sets', () => {
        expect(new Date(at('2026-03-08T06:59:00Z')).getHours()).toBe(1);
        expect(new Date(at('2026-03-08T07:01:00Z')).getHours()).toBe(3);
    });

    it('counts down steadily when the clock jumps forward', () => {
        const end = at('2026-03-08T08:00:00Z');

        // 01:59:59 on the wall clock, then 03:00:00 one second later.
        expect(formatRemaining(end - at('2026-03-08T06:59:59Z'))).toBe('1:00:01');
        expect(formatRemaining(end - at('2026-03-08T07:00:00Z'))).toBe('1:00:00');
        expect(formatRemaining(end - at('2026-03-08T07:00:01Z'))).toBe('59:59');
    });

    it('counts down steadily when the clock goes back', () => {
        const end = at('2026-11-01T07:00:00Z');

        // 01:59:59 summer time, then 01:00:00 winter time one second later.
        expect(formatRemaining(end - at('2026-11-01T05:59:59Z'))).toBe('1:00:01');
        expect(formatRemaining(end - at('2026-11-01T06:00:00Z'))).toBe('1:00:00');
        expect(formatRemaining(end - at('2026-11-01T06:00:01Z'))).toBe('59:59');
    });

    it('ticks down one second at a time through the whole change', () => {
        const end = at('2026-03-08T08:00:00Z');
        let previous = end - at('2026-03-08T06:58:00Z') + 1000;

        for (let tick = at('2026-03-08T06:58:00Z'); tick <= at('2026-03-08T07:02:00Z'); tick += 1000) {
            const left = end - tick;
            expect(left).toBeLessThan(previous);
            expect(previous - left).toBeLessThanOrEqual(1000);
            previous = left;
        }
    });

    it('announces a start that is an hour away by real time, not by the clock', () => {
        // 01:45 winter time now; the maintenance starts at 07:30 UTC, which the clock calls 03:30 summer time.
        const soon = { Active: false, Message: '', LocksOutUsers: false, StartsAt: '2026-03-08T07:30:00Z' };

        expect(getRelevantStatus(soon, at('2026-03-08T06:45:00Z'))).toEqual({ kind: 'upcoming', targetMs: at('2026-03-08T07:30:00Z') });
        // At 01:00 the wall clock says two and a half hours are left, but only 90 real minutes are: not announced yet.
        expect(getRelevantStatus(soon, at('2026-03-08T06:00:00Z'))).toBeUndefined();
    });

    it('shows an end time on the local clock, across the change', () => {
        expect(toLocalInputValue('2026-03-08T07:30:00Z')).toBe('2026-03-08T03:30');
        expect(toLocalInputValue('2026-03-08T06:30:00Z')).toBe('2026-03-08T01:30');
        expect(fromLocalInputValue('2026-03-08T03:30')).toBe('2026-03-08T07:30:00.000Z');
    });

    it('copes with an end time that does not exist, or happens twice', () => {
        // 02:30 never happens on the night the clocks go forward: it is read as 03:30.
        expect(fromLocalInputValue('2026-03-08T02:30')).toBe('2026-03-08T07:30:00.000Z');

        // 01:30 happens twice when the clocks go back: either moment is a real one, and it comes back as typed.
        const ambiguous = fromLocalInputValue('2026-11-01T01:30');
        expect(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']).toContain(ambiguous);
        expect(toLocalInputValue(ambiguous)).toBe('2026-11-01T01:30');
    });
});
