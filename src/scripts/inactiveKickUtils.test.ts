import { describe, expect, it } from 'vitest';

import {
    INACTIVE_KICK_HEADER,
    formatInactiveDuration,
    getPausedMinutes,
    isInactiveKickCommand
} from './inactiveKickUtils';

describe('inactiveKickUtils', () => {
    it('computes paused minutes only when paused with a valid timestamp', () => {
        const now = Date.parse('2026-12-28T16:30:00Z');
        expect(getPausedMinutes(false, '2026-12-28T16:00:00Z', now)).toBeNull();
        expect(getPausedMinutes(true, null, now)).toBeNull();
        expect(getPausedMinutes(true, 'not-a-date', now)).toBeNull();
        expect(getPausedMinutes(true, '2026-12-28T16:00:00Z', now)).toBe(30);
    });

    it('formats inactive durations cleanly', () => {
        expect(formatInactiveDuration(1)).toBe('1 minute');
        expect(formatInactiveDuration(30)).toBe('30 minutes');
        expect(formatInactiveDuration(60)).toBe('1 hour');
        expect(formatInactiveDuration(95)).toBe('1 hour 35 minutes');
    });

    it('detects the inactive kick command header', () => {
        expect(isInactiveKickCommand({ Header: INACTIVE_KICK_HEADER, Text: '30 minutes' })).toBe(true);
        expect(isInactiveKickCommand({ Header: 'Notice', Text: 'Hello' })).toBe(false);
        expect(isInactiveKickCommand(null)).toBe(false);
    });
});
