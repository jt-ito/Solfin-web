/**
 * Badges for the links to other sites on the page of a title (IMDb, TMDb, TheTVDB, ...), in place of plain text.
 * They are drawn by the app itself in each site's colors with a short name, so nothing is loaded from elsewhere and
 * no logo is copied. A link to a site that is not listed stays a text link.
 */
export interface LinkBadge {
    /** The short name written on the badge. */
    label: string
    background: string
    color: string
}

interface Provider extends LinkBadge {
    /** Domains of the site; any address on them (or on a subdomain of them) matches. */
    domains: string[]
}

const PROVIDERS: Provider[] = [
    { domains: [ 'imdb.com' ], label: 'IMDb', background: '#f5c518', color: '#000000' },
    { domains: [ 'themoviedb.org' ], label: 'TMDb', background: '#01b4e4', color: '#0d253f' },
    { domains: [ 'thetvdb.com' ], label: 'TVDB', background: '#6cd491', color: '#0b2e1b' },
    { domains: [ 'trakt.tv' ], label: 'Trakt', background: '#ed1c24', color: '#ffffff' },
    { domains: [ 'letterboxd.com' ], label: 'Letterboxd', background: '#202830', color: '#00e054' },
    { domains: [ 'rottentomatoes.com' ], label: 'RT', background: '#fa320a', color: '#ffffff' },
    { domains: [ 'simkl.com' ], label: 'Simkl', background: '#0b0f10', color: '#ffffff' },
    { domains: [ 'tvmaze.com' ], label: 'TVmaze', background: '#3c948b', color: '#ffffff' },
    { domains: [ 'myanimelist.net' ], label: 'MAL', background: '#2e51a2', color: '#ffffff' },
    { domains: [ 'anilist.co' ], label: 'AniList', background: '#02a9ff', color: '#0b1622' },
    { domains: [ 'anidb.net' ], label: 'AniDB', background: '#2b4a7a', color: '#ffffff' },
    { domains: [ 'kitsu.app', 'kitsu.io' ], label: 'Kitsu', background: '#fd755c', color: '#ffffff' },
    { domains: [ 'shikimori.one', 'shikimori.io', 'shikimori.me' ], label: 'Shikimori', background: '#343434', color: '#ffffff' },
    { domains: [ 'hikka.io' ], label: 'Hikka', background: '#6d28d9', color: '#ffffff' },
    { domains: [ 'bgm.tv', 'bangumi.tv' ], label: 'Bangumi', background: '#f09199', color: '#2b0b0e' },
    { domains: [ 'kinopoisk.ru' ], label: 'Kinopoisk', background: '#ff5500', color: '#ffffff' },
    { domains: [ 'douban.com' ], label: 'Douban', background: '#007722', color: '#ffffff' },
    { domains: [ 'musicbrainz.org' ], label: 'MusicBrainz', background: '#ba478f', color: '#ffffff' },
    { domains: [ 'discogs.com' ], label: 'Discogs', background: '#333333', color: '#ffffff' },
    { domains: [ 'theaudiodb.com' ], label: 'AudioDB', background: '#4b5563', color: '#ffffff' },
    { domains: [ 'wikipedia.org' ], label: 'Wikipedia', background: '#ffffff', color: '#000000' },
    { domains: [ 'youtube.com', 'youtu.be' ], label: 'YouTube', background: '#ff0000', color: '#ffffff' }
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
    return provider ? { label: provider.label, background: provider.background, color: provider.color } : undefined;
};
