import { describe, expect, it } from 'vitest';

import { getInitials } from './initials';

describe('getInitials', () => {
    it('uses the first letter of a single name', () => {
        expect(getInitials('anna')).toBe('A');
    });

    it('uses the first letters of the first two words', () => {
        expect(getInitials('anna maria')).toBe('AM');
        expect(getInitials('  jean   luc  picard ')).toBe('JL');
    });

    it('skips words that do not start with a letter or digit', () => {
        expect(getInitials('- bob')).toBe('B');
        expect(getInitials('<b>')).toBe('');
    });

    it('handles empty and missing names', () => {
        expect(getInitials('')).toBe('');
        expect(getInitials(null)).toBe('');
    });

    it('works beyond the latin alphabet', () => {
        expect(getInitials('élodie')).toBe('É');
        expect(getInitials('山田 太郎')).toBe('山太');
    });
});
