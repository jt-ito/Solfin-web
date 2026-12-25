import Hls from 'hls.js';
import { describe, expect, it, vi } from 'vitest';

import Events from 'utils/events';
import { MediaError } from 'types/mediaError';
import { bindEventsToHlsPlayer, isFileCutOff } from './htmlMediaHelper';

// The player loads it as a global
vi.stubGlobal('Hls', Hls);

function setup() {
    const handlers = {};
    const hls = { on: (name, fn) => Object.assign(handlers, { [name]: fn }), destroy: vi.fn(), startLoad: vi.fn() };
    const player = {};
    const onError = vi.fn();
    const resolve = vi.fn();
    const reject = vi.fn();
    Events.on(player, 'error', onError);
    const elem = { play: () => Promise.resolve(), addEventListener: vi.fn(), removeEventListener: vi.fn(), readyState: 4 };
    bindEventsToHlsPlayer(player, hls, elem, vi.fn(), resolve, reject);
    const fail = (code, fatal, header) => handlers[Hls.Events.ERROR]({}, {
        type: Hls.ErrorTypes.NETWORK_ERROR, fatal, response: { code }, networkDetails: { getResponseHeader: () => header || null }
    });
    return { elem, fail, handlers, hls, onError, resolve, reject };
}

describe('bindEventsToHlsPlayer', () => {
    it('rejects when it fails before playing', () => {
        const t = setup();
        t.fail(500, false);
        expect(t.reject).toHaveBeenCalledWith(MediaError.SERVER_ERROR);
        expect(t.onError).not.toHaveBeenCalled();
    });

    it('tells the player when the server is lost while playing', async () => {
        const t = setup();
        t.handlers[Hls.Events.MANIFEST_PARSED]();
        await vi.waitFor(() => expect(t.resolve).toHaveBeenCalled());
        t.fail(0, true);
        expect(t.reject).not.toHaveBeenCalled();
        expect(t.onError).toHaveBeenCalledWith(expect.anything(), { type: MediaError.NETWORK_ERROR });
    });

    it('plays the loaded part of a cut-off file and then stops', async () => {
        const t = setup();
        t.handlers[Hls.Events.MANIFEST_PARSED]();
        await vi.waitFor(() => expect(t.resolve).toHaveBeenCalled());
        t.fail(503, false, '1');
        expect(t.hls.destroy).not.toHaveBeenCalled();
        t.elem.readyState = 2;
        t.fail(503, false, '1');
        expect(t.hls.destroy).toHaveBeenCalled();
        expect(t.onError).toHaveBeenCalledWith(expect.anything(), { type: MediaError.FILE_INCOMPLETE });
    });

    it('waits for a server that is starting', () => {
        const t = setup();
        t.fail(503, false);
        expect(t.hls.destroy).not.toHaveBeenCalled();
        t.fail(503, true);
        expect(t.hls.destroy).toHaveBeenCalled();
    });
});

describe('isFileCutOff', () => {
    const ended = (over) => ({ ended: true, currentTime: 600, duration: 600, playbackRate: 1, ...over });
    const last = (time, secondsAgo) => ({ time, at: Date.now() - (secondsAgo * 1000) });

    it('sees the leap to the end', () => {
        expect(isFileCutOff(ended(), last(120, 0.2))).toBe(true);
    });

    it('leaves a normal end alone', () => {
        expect(isFileCutOff(ended(), last(599.8, 0.2))).toBe(false);
        // the video track is a little shorter than the file says
        expect(isFileCutOff(ended(), last(575, 0.2))).toBe(false);
        // the page slept while it played on
        expect(isFileCutOff(ended(), last(120, 480))).toBe(false);
        expect(isFileCutOff(ended({ playbackRate: 2 }), last(120, 240))).toBe(false);
        expect(isFileCutOff(ended({ ended: false }), last(120, 0.2))).toBe(false);
        expect(isFileCutOff(ended(), null)).toBe(false);
    });
});
