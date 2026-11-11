import { describe, expect, it } from 'vitest';

import { MAX_DISMISSED, addDismissed, filterQueue, removeDismissed } from './catchUpFormat';

describe('dismissed titles', () => {
    it('adds once, newest last', () => {
        expect(addDismissed([ 'a', 'b' ], 'a')).toEqual([ 'b', 'a' ]);
    });

    it('forgets the oldest when there are too many', () => {
        const many = Array.from({ length: MAX_DISMISSED }, (_, i) => String(i));
        const result = addDismissed(many, 'new');

        expect(result).toHaveLength(MAX_DISMISSED);
        expect(result[0]).toBe('1');
        expect(result.at(-1)).toBe('new');
    });

    it('takes one back', () => {
        expect(removeDismissed([ 'a', 'b' ], 'a')).toEqual([ 'b' ]);
    });
});

describe('filterQueue', () => {
    it('leaves out dismissed titles and ones without an id', () => {
        expect(filterQueue([ { Id: 'a' }, { Id: 'b' }, { Id: null }, {} ], [ 'a' ])).toEqual([ { Id: 'b' } ]);
    });
});
