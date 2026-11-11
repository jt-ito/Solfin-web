/**
 * Small tags on posters: resolution and HDR, the best audio format, audio languages, age rating and score.
 * Everything is off until the user turns it on in the display settings, and each kind can be switched on its own.
 * This file only works out what to show. Where the settings are kept is in badgeSettings.ts.
 */
import escapeHtml from 'escape-html';

export type BadgePlace = 'topLeft' | 'bottomLeft' | 'bottomRight';

export interface Badge {
    text: string
    /** Longer text for the tooltip and for screen readers. */
    title: string
    place: BadgePlace
    kind: 'resolution' | 'hdr' | 'audio' | 'language' | 'age' | 'score'
}

export interface BadgeSettings {
    enabled: boolean
    quality: boolean
    audio: boolean
    languages: boolean
    ageRating: boolean
    score: boolean
}

interface StreamLike {
    Type?: string | null
    Codec?: string | null
    Profile?: string | null
    DisplayTitle?: string | null
    Language?: string | null
    Channels?: number | null
    Width?: number | null
    Height?: number | null
    IsDefault?: boolean | null
    VideoRangeType?: string | null
}

export interface BadgeItem {
    Type?: string | null
    MediaStreams?: StreamLike[] | null
    MediaSources?: Array<{ MediaStreams?: StreamLike[] | null }> | null
    OfficialRating?: string | null
    CommunityRating?: number | null
}

// Cover art embedded in a video file shows up as a video stream; it is not the picture.
const COVER_ART_CODECS = [ 'mjpeg', 'png', 'bmp', 'gif', 'webp' ];

const getStreams = (item: BadgeItem): StreamLike[] => item.MediaStreams ?? item.MediaSources?.[0]?.MediaStreams ?? [];

/** The resolution label for a picture size, from whichever side is larger so that wide crops still count. */
export const getResolutionLabel = (width: number, height: number): string | undefined => {
    if (!width && !height) return undefined;
    if (height >= 4300 || width >= 7600) return '8K';
    if (height >= 2000 || width >= 3400) return '4K';
    if (height >= 1400 || width >= 2500) return '1440p';
    if (height >= 1000 || width >= 1800) return '1080p';
    if (height >= 700 || width >= 1200) return '720p';
    return 'SD';
};

export const getHdrLabel = (rangeType?: string | null): string | undefined => {
    if (!rangeType) return undefined;
    if (rangeType.startsWith('DOVI')) return rangeType === 'DOVIInvalid' ? undefined : 'DV';
    switch (rangeType) {
        case 'HDR10Plus': return 'HDR10+';
        case 'HDR10': return 'HDR10';
        case 'HLG': return 'HLG';
        default: return undefined;
    }
};

// Higher is better; the best format found in the file is the one shown.
const audioRank = [ 'Atmos', 'DTS:X', 'TrueHD', 'DTS-HD', '7.1', '5.1' ];

export const getAudioLabel = (stream: StreamLike): string | undefined => {
    const codec = (stream.Codec ?? '').toLowerCase();
    const description = `${stream.Profile ?? ''} ${stream.DisplayTitle ?? ''}`.toLowerCase();

    if (description.includes('atmos')) return 'Atmos';
    if (description.includes('dts:x') || description.includes('dts-x')) return 'DTS:X';
    if (codec === 'truehd') return 'TrueHD';
    if (codec === 'dts' && (description.includes('dts-hd ma') || description.includes('dts-hd'))) return 'DTS-HD';

    const channels = stream.Channels ?? 0;
    if (channels >= 8) return '7.1';
    if (channels >= 6) return '5.1';
    return undefined;
};

const languageName = (code: string): string => {
    try {
        return new Intl.DisplayNames([ navigator.language ], { type: 'language' }).of(code) ?? code;
    } catch {
        return code;
    }
};

const qualityBadges = (streams: StreamLike[]): Badge[] => {
    const video = streams.find(s => s.Type === 'Video' && !COVER_ART_CODECS.includes((s.Codec ?? '').toLowerCase()));
    const badges: Badge[] = [];

    const resolution = video ? getResolutionLabel(video.Width ?? 0, video.Height ?? 0) : undefined;
    if (resolution) {
        badges.push({ text: resolution, title: `${video?.Width}×${video?.Height}`, place: 'topLeft', kind: 'resolution' });
    }

    const hdr = getHdrLabel(video?.VideoRangeType);
    if (hdr) {
        badges.push({ text: hdr, title: hdr === 'DV' ? 'Dolby Vision' : hdr, place: 'topLeft', kind: 'hdr' });
    }

    return badges;
};

const audioBadges = (streams: StreamLike[]): Badge[] => {
    const labels = streams
        .filter(s => s.Type === 'Audio')
        .map(getAudioLabel)
        .filter((label): label is string => !!label);
    const best = audioRank.find(rank => labels.includes(rank));

    return best ? [ { text: best, title: best, place: 'bottomLeft', kind: 'audio' } ] : [];
};

const languageBadges = (streams: StreamLike[]): Badge[] => {
    const codes = [ ...new Set(streams
        .filter(s => s.Type === 'Audio' && s.Language && s.Language.toLowerCase() !== 'und')
        .map(s => (s.Language ?? '').toLowerCase())) ].slice(0, 3);

    return codes.map(code => ({ text: code.toUpperCase(), title: languageName(code), place: 'bottomLeft', kind: 'language' }));
};

const ratingBadges = (item: BadgeItem, settings: BadgeSettings): Badge[] => {
    const badges: Badge[] = [];

    if (settings.ageRating && item.OfficialRating) {
        badges.push({ text: item.OfficialRating, title: item.OfficialRating, place: 'bottomRight', kind: 'age' });
    }

    if (settings.score && item.CommunityRating) {
        const score = item.CommunityRating.toFixed(1);
        badges.push({ text: `★ ${score}`, title: score, place: 'bottomRight', kind: 'score' });
    }

    return badges;
};

/**
 * Works out the badges for an item. Items without stream details get no resolution, audio or language badges.
 */
export const computeBadges = (item: BadgeItem, settings: BadgeSettings): Badge[] => {
    if (!settings.enabled) return [];

    const streams = getStreams(item);

    return [
        ...(settings.quality ? qualityBadges(streams) : []),
        ...(settings.audio ? audioBadges(streams) : []),
        ...(settings.languages ? languageBadges(streams) : []),
        ...ratingBadges(item, settings)
    ];
};

const PLACES: BadgePlace[] = [ 'topLeft', 'bottomLeft', 'bottomRight' ];

/**
 * The markup placed inside a card's image, or an empty string when there is nothing to show.
 */
export const getBadgesHtml = (item: BadgeItem, settings: BadgeSettings): string => {
    const badges = computeBadges(item, settings);
    if (!badges.length) return '';

    const groups = PLACES
        .map(place => {
            const inPlace = badges.filter(b => b.place === place);
            if (!inPlace.length) return '';

            const chips = inPlace
                .map(b => `<span class="cardBadge cardBadge-${b.kind}" title="${escapeHtml(b.title)}">${escapeHtml(b.text)}</span>`)
                .join('');
            return `<div class="cardBadgeGroup cardBadgeGroup-${place}">${chips}</div>`;
        })
        .join('');

    return `<div class="cardBadges" aria-hidden="true">${groups}</div>`;
};

const PATHS_WITH_CARDS = /(^|\/)(Items|Items\/Latest|Items\/Resume|UserItems\/Resume|Shows\/NextUp|Shows\/Upcoming|Movies\/Recommendations|Items\/[^/]+\/Similar)$/i;

/**
 * Whether a list request returns the items that become posters, so that their streams are worth asking for.
 */
export const isCardListRequest = (path: string) => PATHS_WITH_CARDS.test(path.split('?')[0].replace(/^\//, '').replace(/^Users\/[^/]+\//i, ''));

/** Whether a whole request address, with or without its query, is a poster list. */
export const isCardListUrl = (url: string) => isCardListRequest(url.split('?')[0]);

/**
 * Adds the streams to a card list request that is already written out as an address with its query.
 * @param url - The whole request address.
 * @returns The address to use.
 */
export const addStreamFieldToUrl = (url: string): string => {
    const [ path, query ] = url.split('?');
    if (!query || !isCardListRequest(path)) return url;

    const fields = new URLSearchParams(query).getAll('fields');
    if (!fields.length || fields.some(field => field.split(',').includes('MediaStreams'))) return url;

    return `${url}&fields=MediaStreams`;
};

/**
 * Adds the streams to the fields of a card list request. Leaves other requests alone.
 * @param path - The request path.
 * @param fields - The fields asked for, as a comma separated string or a list.
 * @returns The fields to ask for, or the ones given when nothing should change.
 */
export const withStreamFields = <T extends string | string[] | undefined>(path: string, fields: T): T | string | string[] => {
    if (!fields || !isCardListRequest(path)) return fields;

    if (Array.isArray(fields)) {
        return fields.includes('MediaStreams') ? fields : [ ...fields, 'MediaStreams' ];
    }

    return fields.split(',').includes('MediaStreams') ? fields : `${fields},MediaStreams`;
};
