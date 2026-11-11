import { describe, expect, it } from 'vitest';

import {
    computeBadges,
    getAudioLabel,
    getBadgesHtml,
    getHdrLabel,
    getResolutionLabel,
    isCardListRequest,
    addStreamFieldToUrl,
    withStreamFields,
    type BadgeSettings
} from './badges';

const all: BadgeSettings = { enabled: true, quality: true, audio: true, languages: true, ageRating: true, score: true };

describe('getResolutionLabel', () => {
    it.each([
        [ 3840, 2160, '4K' ],
        [ 3840, 1600, '4K' ],
        [ 1920, 1080, '1080p' ],
        [ 1920, 800, '1080p' ],
        [ 1280, 720, '720p' ],
        [ 720, 480, 'SD' ],
        [ 7680, 4320, '8K' ]
    ])('%i x %i is %s', (width, height, label) => {
        expect(getResolutionLabel(width, height)).toBe(label);
    });

    it('has no label without a size', () => {
        expect(getResolutionLabel(0, 0)).toBeUndefined();
    });
});

describe('getHdrLabel', () => {
    it('names the HDR kinds and skips plain video', () => {
        expect(getHdrLabel('DOVIWithHDR10')).toBe('DV');
        expect(getHdrLabel('HDR10Plus')).toBe('HDR10+');
        expect(getHdrLabel('HDR10')).toBe('HDR10');
        expect(getHdrLabel('HLG')).toBe('HLG');
        expect(getHdrLabel('SDR')).toBeUndefined();
        expect(getHdrLabel('DOVIInvalid')).toBeUndefined();
        expect(getHdrLabel()).toBeUndefined();
    });
});

describe('getAudioLabel', () => {
    it('recognises the notable formats and plain surround layouts', () => {
        expect(getAudioLabel({ Codec: 'truehd', Profile: 'Dolby TrueHD + Dolby Atmos', Channels: 8 })).toBe('Atmos');
        expect(getAudioLabel({ Codec: 'dts', Profile: 'DTS:X', Channels: 8 })).toBe('DTS:X');
        expect(getAudioLabel({ Codec: 'truehd', Channels: 6 })).toBe('TrueHD');
        expect(getAudioLabel({ Codec: 'dts', Profile: 'DTS-HD MA', Channels: 6 })).toBe('DTS-HD');
        expect(getAudioLabel({ Codec: 'eac3', Channels: 8 })).toBe('7.1');
        expect(getAudioLabel({ Codec: 'ac3', Channels: 6 })).toBe('5.1');
        expect(getAudioLabel({ Codec: 'aac', Channels: 2 })).toBeUndefined();
    });
});

describe('computeBadges', () => {
    const movie = {
        Type: 'Movie',
        OfficialRating: 'PG-13',
        CommunityRating: 7.46,
        MediaStreams: [
            { Type: 'Video', Codec: 'hevc', Width: 3840, Height: 2160, VideoRangeType: 'DOVIWithHDR10' },
            { Type: 'Video', Codec: 'mjpeg', Width: 600, Height: 900 },
            { Type: 'Audio', Codec: 'aac', Channels: 2, Language: 'jpn' },
            { Type: 'Audio', Codec: 'truehd', Profile: 'Dolby TrueHD + Dolby Atmos', Channels: 8, Language: 'eng' },
            { Type: 'Audio', Codec: 'ac3', Channels: 6, Language: 'eng' },
            { Type: 'Audio', Codec: 'ac3', Channels: 2, Language: 'und' }
        ]
    };

    it('gives nothing while the feature is off', () => {
        expect(computeBadges(movie, { ...all, enabled: false })).toEqual([]);
        expect(getBadgesHtml(movie, { ...all, enabled: false })).toBe('');
    });

    it('builds every kind, ignoring cover art, taking the best audio and distinct languages', () => {
        const text = computeBadges(movie, all).map(b => b.text);

        expect(text).toEqual([ '4K', 'DV', 'Atmos', 'JPN', 'ENG', 'PG-13', '★ 7.5' ]);
    });

    it('shows only the kinds that are switched on', () => {
        const only = computeBadges(movie, { ...all, audio: false, languages: false, ageRating: false, score: false });

        expect(only.map(b => b.text)).toEqual([ '4K', 'DV' ]);
    });

    it('reads streams from the media sources when the item has none of its own', () => {
        const item = { Type: 'Movie', MediaSources: [ { MediaStreams: [ { Type: 'Video', Codec: 'h264', Width: 1920, Height: 1080 } ] } ] };

        expect(computeBadges(item, all).map(b => b.text)).toEqual([ '1080p' ]);
    });

    it('gives only rating badges to an item without streams', () => {
        expect(computeBadges({ Type: 'Series', OfficialRating: 'TV-MA', CommunityRating: 8 }, all).map(b => b.text)).toEqual([ 'TV-MA', '★ 8.0' ]);
    });
});

describe('getBadgesHtml', () => {
    it('escapes text and groups chips by place', () => {
        const html = getBadgesHtml({ Type: 'Movie', OfficialRating: '<b>X</b>' }, { ...all, quality: false, audio: false, languages: false, score: false });

        expect(html).toContain('cardBadgeGroup-bottomRight');
        expect(html).not.toContain('<b>');
        expect(html).toContain('&lt;b&gt;X&lt;/b&gt;');
    });
});

describe('asking for streams only on poster lists', () => {
    it('recognises list requests, with or without the user path', () => {
        expect(isCardListRequest('Users/abc/Items')).toBe(true);
        expect(isCardListRequest('/Items')).toBe(true);
        expect(isCardListRequest('Users/abc/Items/Latest')).toBe(true);
        expect(isCardListRequest('Shows/NextUp')).toBe(true);
        expect(isCardListRequest('Items/123/Similar')).toBe(true);
        expect(isCardListRequest('Users/abc/Items/123')).toBe(false);
        expect(isCardListRequest('Items/123/Images/Primary')).toBe(false);
        expect(isCardListRequest('Sessions')).toBe(false);
    });

    it('adds the field once, to strings and to lists', () => {
        expect(withStreamFields('Items', 'PrimaryImageAspectRatio')).toBe('PrimaryImageAspectRatio,MediaStreams');
        expect(withStreamFields('Items', 'PrimaryImageAspectRatio,MediaStreams')).toBe('PrimaryImageAspectRatio,MediaStreams');
        expect(withStreamFields('Items', [ 'Overview' ])).toEqual([ 'Overview', 'MediaStreams' ]);
        expect(withStreamFields('Sessions', 'Overview')).toBe('Overview');
        expect(withStreamFields('Items', undefined)).toBeUndefined();
    });
});

describe('addStreamFieldToUrl', () => {
    it('adds the streams to a poster list address once', () => {
        const url = 'https://host:8096/Items?userId=1&fields=PrimaryImageAspectRatio&fields=MediaSourceCount&limit=100';

        expect(addStreamFieldToUrl(url)).toBe(`${url}&fields=MediaStreams`);
        expect(addStreamFieldToUrl(`${url}&fields=MediaStreams`)).toBe(`${url}&fields=MediaStreams`);
        expect(addStreamFieldToUrl('https://host:8096/Items?userId=1&fields=A,MediaStreams')).toBe('https://host:8096/Items?userId=1&fields=A,MediaStreams');
    });

    it('leaves other addresses alone', () => {
        expect(addStreamFieldToUrl('https://host:8096/Items/123?fields=A')).toBe('https://host:8096/Items/123?fields=A');
        expect(addStreamFieldToUrl('https://host:8096/Items?userId=1')).toBe('https://host:8096/Items?userId=1');
        expect(addStreamFieldToUrl('https://host:8096/Sessions')).toBe('https://host:8096/Sessions');
    });
});
