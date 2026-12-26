import type { Api } from '@jellyfin/sdk';
import { describe, expect, test } from 'vitest';

import { getCardImageUrl, roundImageWidth } from './url';

describe('card pictures', () => {
    test('widths are rounded up to the next step', () => {
        expect([1, 80, 81, 231, 240].map(roundImageWidth)).toEqual([80, 80, 160, 240, 240]);
    });

    test('nearly equal cards ask for the same picture, in the proportions of the item', () => {
        const api = { basePath: 'https://server' } as Api;
        const url = (width: number) => getCardImageUrl({
            api,
            item: { Id: 'a', ImageTags: { Primary: 'tag' }, PrimaryImageAspectRatio: 2 / 3 },
            options: { width }
        }).imgUrl;

        expect(url(205)).toEqual(url(238));
        expect(url(205)).toContain('fillWidth=240');
        expect(url(205)).toContain('fillHeight=360');
        expect(url(205)).not.toEqual(url(241));
    });
});
