import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../scripts/browser', () => ({
    default: { iOS: false, safari: false }
}));

vi.mock('./Settings', () => ({
    getSetting: () => undefined
}));

import browser from '../../../scripts/browser';
import Events from '../../../utils/events.ts';
import * as Helper from './Helper';
import PlaybackCore from './PlaybackCore';

function createHarness(initialPositionMs = 10_000, initialPlaying = false) {
    let positionMs = initialPositionMs;
    let playing = initialPlaying;
    let playbackRate = 1.0;

    const playerWrapper = {
        currentTime: vi.fn(() => positionMs),
        isPlaying: vi.fn(() => playing),
        hasPlaybackRate: vi.fn(() => true),
        getPlaybackRate: vi.fn(() => playbackRate),
        setPlaybackRate: vi.fn((rate) => {
            playbackRate = rate;
        }),
        localUnpause: vi.fn(() => {
            playing = true;
        }),
        localPause: vi.fn(() => {
            playing = false;
        }),
        localSeek: vi.fn((ticks) => {
            positionMs = ticks / Helper.TicksPerMillisecond;
        }),
        localStop: vi.fn(() => {
            playing = false;
        })
    };

    const apiClient = {
        requestSyncPlayBuffering: vi.fn(),
        requestSyncPlayReady: vi.fn()
    };

    const manager = {
        getTimeSyncCore: () => ({
            remoteDateToLocal: (date) => new Date(date.getTime()),
            localDateToRemote: (date) => new Date(date.getTime())
        }),
        getPlayerWrapper: () => playerWrapper,
        getQueueCore: () => ({ getCurrentPlaylistItemId: () => 'item-1' }),
        getApiClient: () => apiClient,
        isPlaybackActive: () => true,
        onLocalPlaybackStopped: vi.fn(),
        showSyncIcon: vi.fn(),
        clearSyncIcon: vi.fn()
    };

    const core = new PlaybackCore();
    core.init(manager);

    return {
        core,
        manager,
        playerWrapper,
        apiClient,
        setPosition: (ms) => {
            positionMs = ms;
        },
        setPlaying: (val) => {
            playing = val;
        },
        getPlaybackRate: () => playbackRate
    };
}

describe('PlaybackCore', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-28T12:00:00.000Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('scheduleUnpause', () => {
        it('phase-shifts a slightly behind player without seeking', async () => {
            const { core, playerWrapper } = createHarness(9_600, false);
            const playAt = new Date(Date.now() + 1_000);
            const targetTicks = 10_000 * Helper.TicksPerMillisecond;

            await core.scheduleUnpause(playAt, targetTicks);

            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
            expect(playerWrapper.localUnpause).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(599);
            expect(playerWrapper.localUnpause).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(1);
            expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
        });

        it('phase-shifts a slightly ahead player without seeking', async () => {
            const { core, playerWrapper } = createHarness(10_400, false);
            const playAt = new Date(Date.now() + 1_000);
            const targetTicks = 10_000 * Helper.TicksPerMillisecond;

            await core.scheduleUnpause(playAt, targetTicks);

            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
            await vi.advanceTimersByTimeAsync(1_399);
            expect(playerWrapper.localUnpause).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(1);
            expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
        });

        it('starts immediately without seeking when slightly behind lead time', async () => {
            const { core, playerWrapper } = createHarness(8_500, false);
            const playAt = new Date(Date.now() + 1_000);
            const targetTicks = 10_000 * Helper.TicksPerMillisecond;

            await core.scheduleUnpause(playAt, targetTicks);

            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
            expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
        });

        it('seeks when position is off by more than minDelaySkipToSync', async () => {
            const { core, playerWrapper } = createHarness(5_000, false);
            const playAt = new Date(Date.now() + 1_000);
            const targetTicks = 10_000 * Helper.TicksPerMillisecond;

            await core.scheduleUnpause(playAt, targetTicks);

            expect(playerWrapper.localSeek).toHaveBeenCalledWith(targetTicks);
            expect(playerWrapper.localUnpause).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(1_000);
            expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
        });
        it('pre-rolls unpause by 150ms on iOS to compensate for decoder wake-up latency', async () => {
            browser.iOS = true;
            try {
                const { core, playerWrapper } = createHarness(10_000, false);
                const playAt = new Date(Date.now() + 1_000);
                const targetTicks = 10_000 * Helper.TicksPerMillisecond;

                await core.scheduleUnpause(playAt, targetTicks);

                expect(playerWrapper.localSeek).not.toHaveBeenCalled();
                await vi.advanceTimersByTimeAsync(849);
                expect(playerWrapper.localUnpause).not.toHaveBeenCalled();

                await vi.advanceTimersByTimeAsync(1);
                expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
            } finally {
                browser.iOS = false;
            }
        });
    });

    describe('schedulePause', () => {
        it('aligns immediately when player is already paused', async () => {
            const { core, playerWrapper } = createHarness(10_500, false);
            const pauseAt = new Date(Date.now());
            const targetTicks = 10_000 * Helper.TicksPerMillisecond;

            core.schedulePause(pauseAt, targetTicks);
            await Promise.resolve();

            expect(playerWrapper.localPause).not.toHaveBeenCalled();
            expect(playerWrapper.localSeek).toHaveBeenCalledWith(targetTicks);
        });

        it('cancels a pending pause seek when scheduleUnpause supersedes it', async () => {
            const { core, manager, playerWrapper } = createHarness(10_500, true);
            const pauseAt = new Date(Date.now());
            const pauseTicks = 10_000 * Helper.TicksPerMillisecond;

            core.schedulePause(pauseAt, pauseTicks);
            expect(playerWrapper.localPause).toHaveBeenCalledTimes(1);

            await core.scheduleUnpause(new Date(Date.now() + 500), 10_500 * Helper.TicksPerMillisecond);
            Events.trigger(manager, 'pause');
            await vi.advanceTimersByTimeAsync(600);

            expect(playerWrapper.localSeek).not.toHaveBeenCalled();
            expect(playerWrapper.localUnpause).toHaveBeenCalledTimes(1);
        });
    });

    describe('closed-loop SpeedToSync', () => {
        it('engages promptly after unpause, avoids jitter, exits at <= 50ms, and resets on pause/buffering', async () => {
            const { core, playerWrapper, getPlaybackRate, setPlaying } = createHarness(10_000, false);
            const startAt = new Date(Date.now() + 200);
            const startTicks = 10_000 * Helper.TicksPerMillisecond;

            core.lastCommand = {
                Command: 'Unpause',
                When: startAt,
                PositionTicks: startTicks,
                PlaylistItemId: 'item-1'
            };

            await core.scheduleUnpause(startAt, startTicks);
            await vi.advanceTimersByTimeAsync(200 + 500);
            expect(core.syncEnabled).toBe(true);

            // Below threshold (80ms behind): does not adjust speed.
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 10_420 });
            expect(getPlaybackRate()).toBe(1.0);

            // Behind by 400ms (11000 server vs 10600 local): engages SpeedToSync immediately.
            await vi.advanceTimersByTimeAsync(500);
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 10_600 });
            expect(getPlaybackRate()).toBeGreaterThan(1.0);

            // Within 50ms (11500 server vs 11470 local): exits cleanly to 1.0.
            await vi.advanceTimersByTimeAsync(500);
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 11_470 });
            expect(getPlaybackRate()).toBe(1.0);

            // Re-engage, then verify onBuffering resets to 1.0.
            await vi.advanceTimersByTimeAsync(500);
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 11_550 });
            expect(getPlaybackRate()).toBeGreaterThan(1.0);
            setPlaying(true);
            core.onBuffering();
            expect(getPlaybackRate()).toBe(1.0);

            // Re-engage after ready, then verify onPause resets to 1.0.
            core.onReady();
            await vi.advanceTimersByTimeAsync(500);
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 12_050 });
            expect(getPlaybackRate()).toBeGreaterThan(1.0);
            core.onPause();
            expect(getPlaybackRate()).toBe(1.0);
            expect(playerWrapper.setPlaybackRate).toHaveBeenCalledWith(1.0);
        });

        it('exits SpeedToSync when crossing zero from behind to ahead', async () => {
            const { core, getPlaybackRate } = createHarness(10_000, true);
            const startAt = new Date(Date.now());
            const startTicks = 10_000 * Helper.TicksPerMillisecond;

            core.lastCommand = {
                Command: 'Unpause',
                When: startAt,
                PositionTicks: startTicks,
                PlaylistItemId: 'item-1'
            };
            core.syncEnabled = true;

            // Behind by 300ms -> speed up.
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 9_700 });
            expect(getPlaybackRate()).toBeGreaterThan(1.0);

            // Crossed to 80ms ahead -> exit immediately to 1.0.
            await vi.advanceTimersByTimeAsync(500);
            core.onTimeUpdate({}, { currentTime: new Date(), currentPosition: 10_580 });
            expect(getPlaybackRate()).toBe(1.0);
        });
    });

    describe('onPlaybackStop', () => {
        it('notifies manager when user exits local playback', () => {
            const { core, manager } = createHarness(10_000, true);
            core.lastCommand = { Command: 'Unpause', When: new Date(), PositionTicks: 0, PlaylistItemId: 'item-1' };

            core.onPlaybackStop({});

            expect(manager.onLocalPlaybackStopped).toHaveBeenCalledTimes(1);
        });

        it('does not notify manager when transitioning to another item', () => {
            const { core, manager } = createHarness(10_000, true);
            core.lastCommand = { Command: 'Unpause', When: new Date(), PositionTicks: 0, PlaylistItemId: 'item-1' };

            core.onPlaybackStop({ NextItem: { Id: 'next-1' } });
            core.onPlaybackStop({ NextMediaType: 'Video' });

            expect(manager.onLocalPlaybackStopped).not.toHaveBeenCalled();
        });

        it('does not notify manager when stopped by a SyncPlay Stop command', () => {
            const { core, manager } = createHarness(10_000, true);
            core.lastCommand = { Command: 'Stop', When: new Date(), PositionTicks: 0, PlaylistItemId: 'item-1' };

            core.onPlaybackStop({});

            expect(manager.onLocalPlaybackStopped).not.toHaveBeenCalled();
        });
    });
});
