import { describe, expect, it } from 'vitest';

import { describeBookmark, formatBookmarkTime, isWebLink, toMenuLink } from './customizationFormat';

describe('customization formatting', () => {
    it('formats bookmark positions', () => {
        expect(formatBookmarkTime(0)).toBe('0:00');
        expect(formatBookmarkTime(65)).toBe('1:05');
        expect(formatBookmarkTime(3723)).toBe('1:02:03');
        expect(formatBookmarkTime(-4)).toBe('0:00');
    });

    it('turns server links into menu links with a default icon', () => {
        expect(toMenuLink({ Name: 'Wiki', Url: 'https://wiki.example/', Icon: 'menu_book' }))
            .toEqual({ name: 'Wiki', url: 'https://wiki.example/', icon: 'menu_book' });
        expect(toMenuLink({ Name: 'A', Url: 'https://a.example/', Icon: '' }).icon).toBe('link');
    });

    it('describes bookmarks with and without a label', () => {
        expect(describeBookmark(125, null, 'Play from {time}')).toBe('Play from 2:05');
        expect(describeBookmark(125, 'The chase', 'Play from {time}')).toBe('Play from 2:05 - The chase');
        expect(describeBookmark(5, '', 'Spela från {time}')).toBe('Spela från 0:05');
    });

    it('accepts only web addresses', () => {
        expect(isWebLink('https://example.com')).toBe(true);
        expect(isWebLink('https://10.0.0.1:8080')).toBe(true);
        expect(isWebLink('ftp://example.com')).toBe(false);
        expect(isWebLink(null)).toBe(false);
    });
});
