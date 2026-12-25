import { afterEach, describe, expect, it, vi } from 'vitest';

import { findSegment, prepareStream } from './prepareStream';

const MASTER = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nmain.m3u8?x=1\n';
const PLAYLIST = '#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:6.0, nodesc\nhls1/0.ts?a=1\n#EXTINF:4.5, nodesc\nhls1/1.ts\n#EXTINF:6.0, nodesc\nhls1/2.ts\n#EXT-X-ENDLIST\n';

afterEach(() => vi.unstubAllGlobals());

describe('findSegment', () => {
    it('finds the segment that holds the position, within the playlist', () => {
        expect(findSegment(PLAYLIST, 0)).toBe('hls1/0.ts?a=1');
        expect(findSegment(PLAYLIST, 5.9)).toBe('hls1/0.ts?a=1');
        expect(findSegment(PLAYLIST, 6)).toBe('hls1/1.ts');
        expect(findSegment(PLAYLIST, 999)).toBe('hls1/2.ts');
        expect(findSegment('#EXTM3U\n', 1)).toBeNull();
    });
});

describe('prepareStream', () => {
    it('asks the server for the segment at the position', async () => {
        const fetchMock = vi.fn(async url => new Response(`${url}`.includes('master') ? MASTER : PLAYLIST));
        vi.stubGlobal('fetch', fetchMock);

        await prepareStream('https://server/videos/1/master.m3u8?t=1', 7);

        expect(fetchMock.mock.calls.map(([url]) => `${url}`)).toEqual([
            'https://server/videos/1/master.m3u8?t=1',
            'https://server/videos/1/main.m3u8?x=1',
            'https://server/videos/1/hls1/1.ts'
        ]);
    });

    it('leaves other streams alone and does not fail on errors', async () => {
        const fetchMock = vi.fn(async () => new Response('', { status: 500 }));
        vi.stubGlobal('fetch', fetchMock);

        await prepareStream('https://server/videos/1/stream.mp4', 7);
        expect(fetchMock).not.toHaveBeenCalled();

        await expect(prepareStream('https://server/videos/1/master.m3u8', 7)).resolves.toBeUndefined();
    });
});
