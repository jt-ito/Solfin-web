import { describe, expect, it } from 'vitest';

import { getOutcomeKey, getPosterUrl, getStatusKey, isRequested } from './seerrFormat';

describe('seerr formatting', () => {
    it('builds poster addresses only when there is a path', () => {
        expect(getPosterUrl('/a.jpg')).toBe('https://image.tmdb.org/t/p/w342/a.jpg');
        expect(getPosterUrl(null)).toBeUndefined();
        expect(getPosterUrl('')).toBeUndefined();
    });

    it('has a status for what is taken care of and none for what can be requested', () => {
        expect(getStatusKey('Available')).toBe('SeerrAvailable');
        expect(getStatusKey('Partial')).toBe('SeerrPartial');
        expect(getStatusKey('Requested')).toBe('SeerrRequested');
        expect(getStatusKey('None')).toBeUndefined();
        expect(getStatusKey('whatever')).toBeUndefined();
    });

    it('words every outcome', () => {
        expect(getOutcomeKey('Requested')).toBe('SeerrRequestDone');
        expect(getOutcomeKey('AlreadyRequested')).toBe('SeerrRequestExists');
        expect(getOutcomeKey('NotLinked')).toBe('SeerrNotLinked');
        expect(getOutcomeKey('NotAllowed')).toBe('SeerrNotAllowed');
        expect(getOutcomeKey('Failed')).toBe('SeerrRequestFailed');
    });

    it('counts a request that already exists as requested', () => {
        expect(isRequested('Requested')).toBe(true);
        expect(isRequested('AlreadyRequested')).toBe(true);
        expect(isRequested('NotAllowed')).toBe(false);
        expect(isRequested('Failed')).toBe(false);
    });
});
