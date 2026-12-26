import { describe, expect, it } from 'vitest';

import strings from '../../../../strings/en-us.json';

import { SECTIONS, isPattern, readForm } from './fields';

describe('intro skipper fields', () => {
    it('have all their texts', () => {
        const wanted = SECTIONS.flatMap(({ title, fields }) => [
            title, ...fields.flatMap(({ name }) => [ `IntroOption${name}`, `IntroOption${name}Help` ])
        ]);
        expect(wanted.filter(key => !(key in strings))).toEqual([]);
    });

    it('are read from the form, and what is not in it is kept', () => {
        const form = new FormData();
        form.set('FindIntros', 'on');
        form.set('ReadTimeoutSeconds', '0');
        form.set('MaxGapSeconds', '2.5');
        form.set('MaxIntroSeconds', '');
        form.set('ExcludedPaths', ' /tv/a \n\n/tv/b');

        const options = readForm(form, { FindCredits: true, ReadTimeoutSeconds: 300, MaxIntroSeconds: 150, New: 1 });

        expect(options).toMatchObject({
            FindIntros: true, FindCredits: false, ReadTimeoutSeconds: 0, MaxGapSeconds: 2.5, MaxIntroSeconds: 150,
            ExcludedPaths: [ '/tv/a', '/tv/b' ], New: 1
        });
    });

    it('tells a pattern from a mistake', () => {
        expect(isPattern('^(opening|op)$')).toBe(true);
        expect(isPattern('(opening')).toBe(false);
    });
});
