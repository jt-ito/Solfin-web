import { describe, expect, it } from 'vitest';

import { getLinkBadge } from './externalLinkIcons';

describe('getLinkBadge', () => {
    it('finds the badge of a site by its address', () => {
        expect(getLinkBadge('https://www.imdb.com/title/tt0111161/')?.label).toBe('IMDb');
        expect(getLinkBadge('https://www.themoviedb.org/movie/278')?.label).toBe('TMDb');
        expect(getLinkBadge('https://thetvdb.com/?tab=series&id=81189')?.label).toBe('TVDB');
    });

    it('knows the other addresses a site has', () => {
        expect(getLinkBadge('https://kitsu.app/anime/1')?.label).toBe('Kitsu');
        expect(getLinkBadge('https://kitsu.io/anime/1')?.label).toBe('Kitsu');
        expect(getLinkBadge('https://youtu.be/abc')?.label).toBe('YouTube');
    });

    it('does not take a look-alike address for the site', () => {
        expect(getLinkBadge('https://notimdb.com/title/tt1')).toBeUndefined();
        expect(getLinkBadge('https://imdb.com.evil.example/title/tt1')).toBeUndefined();
        expect(getLinkBadge('https://example.com/?next=https://imdb.com')).toBeUndefined();
    });

    it('has no badge for other sites or for something that is not an address', () => {
        expect(getLinkBadge('https://example.com/')).toBeUndefined();
        expect(getLinkBadge('not an address')).toBeUndefined();
    });
});
