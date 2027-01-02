/**
 * Badges for the links to other sites on the page of a title (IMDb, TMDb, TheTVDB, ...), in place of plain text.
 * They are drawn by the app itself in each site's colors with a short name, so nothing is loaded from elsewhere and
 * no logo is copied. A link to a site that is not listed stays a text link.
 */
export interface LinkBadge {
    /** The short name written next to the icon. */
    label: string
    /** Compact 1-3 character monogram inside the brand icon. */
    glyph: string
    background: string
    color: string
}

interface Provider extends LinkBadge {
    /** Domains of the site; any address on them (or on a subdomain of them) matches. */
    domains: string[]
}

const PROVIDERS: Provider[] = [
    { domains: [ 'imdb.com' ], label: 'IMDb', glyph: 'IM', background: '#f5c518', color: '#000000' },
    { domains: [ 'themoviedb.org' ], label: 'TMDb', glyph: 'TM', background: '#01b4e4', color: '#0d253f' },
    { domains: [ 'thetvdb.com' ], label: 'TVDB', glyph: 'TV', background: '#6cd491', color: '#0b2e1b' },
    { domains: [ 'trakt.tv' ], label: 'Trakt', glyph: 'Tr', background: '#ed1c24', color: '#ffffff' },
    { domains: [ 'letterboxd.com' ], label: 'Letterboxd', glyph: 'LB', background: '#202830', color: '#00e054' },
    { domains: [ 'rottentomatoes.com' ], label: 'RT', glyph: 'RT', background: '#fa320a', color: '#ffffff' },
    { domains: [ 'simkl.com' ], label: 'Simkl', glyph: 'Sk', background: '#0b0f10', color: '#ffffff' },
    { domains: [ 'tvmaze.com' ], label: 'TVmaze', glyph: 'tm', background: '#3c948b', color: '#ffffff' },
    { domains: [ 'myanimelist.net' ], label: 'MAL', glyph: 'MAL', background: '#2e51a2', color: '#ffffff' },
    { domains: [ 'anilist.co' ], label: 'AniList', glyph: 'AL', background: '#02a9ff', color: '#0b1622' },
    { domains: [ 'anidb.net' ], label: 'AniDB', glyph: 'aD', background: '#2b4a7a', color: '#ffffff' },
    { domains: [ 'kitsu.app', 'kitsu.io' ], label: 'Kitsu', glyph: 'Ki', background: '#fd755c', color: '#ffffff' },
    { domains: [ 'shikimori.one', 'shikimori.io', 'shikimori.me' ], label: 'Shikimori', glyph: 'Sh', background: '#343434', color: '#ffffff' },
    { domains: [ 'hikka.io' ], label: 'Hikka', glyph: 'Hk', background: '#6d28d9', color: '#ffffff' },
    { domains: [ 'bgm.tv', 'bangumi.tv' ], label: 'Bangumi', glyph: 'Bm', background: '#f09199', color: '#2b0b0e' },
    { domains: [ 'kinopoisk.ru' ], label: 'Kinopoisk', glyph: 'KP', background: '#ff5500', color: '#ffffff' },
    { domains: [ 'douban.com' ], label: 'Douban', glyph: 'Db', background: '#007722', color: '#ffffff' },
    { domains: [ 'musicbrainz.org' ], label: 'MusicBrainz', glyph: 'MB', background: '#ba478f', color: '#ffffff' },
    { domains: [ 'discogs.com' ], label: 'Discogs', glyph: 'Dc', background: '#333333', color: '#ffffff' },
    { domains: [ 'theaudiodb.com' ], label: 'AudioDB', glyph: 'AD', background: '#4b5563', color: '#ffffff' },
    { domains: [ 'wikipedia.org' ], label: 'Wikipedia', glyph: 'W', background: '#ffffff', color: '#000000' },
    { domains: [ 'youtube.com', 'youtu.be' ], label: 'YouTube', glyph: 'YT', background: '#ff0000', color: '#ffffff' }
];

const matchesDomain = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/**
 * The badge for an address, or undefined when the site is not one that has a badge. The address has to be on the
 * site itself: "notimdb.com" is not IMDb.
 */
export const getLinkBadge = (url: string): LinkBadge | undefined => {
    let host: string;
    try {
        host = new URL(url).hostname.toLowerCase();
    } catch {
        return undefined;
    }

    const provider = PROVIDERS.find(candidate => candidate.domains.some(domain => matchesDomain(host, domain)));
    return provider ? { label: provider.label, glyph: provider.glyph, background: provider.background, color: provider.color } : undefined;
};
