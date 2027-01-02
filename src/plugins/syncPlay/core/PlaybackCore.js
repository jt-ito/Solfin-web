/**
 * Module that manages the playback of SyncPlay.
 * @module components/syncPlay/core/PlaybackCore
 */

import browser from '../../../scripts/browser';
import Events from '../../../utils/events.ts';
import { toBoolean, toFloat } from '../../../utils/string.ts';
import * as Helper from './Helper';
import { getSetting } from './Settings';

/**
 * Class that manages the playback of SyncPlay.
 */
class PlaybackCore {
    constructor() {
        this.manager = null;
        this.timeSyncCore = null;

        this.syncEnabled = false;
        this.playbackDiffMillis = 0; // Used for stats and remote time sync.
        this.syncAttempts = 0;
        this.lastSyncTime = new Date(0);
        this.commandToken = 0;
        this.isSpeedSyncing = false;
        this.speedSyncSign = 0;

        this.playerIsBuffering = false;

        this.lastCommand = null; // Last scheduled playback command, might not be the latest one.
        this.scheduledCommandTimeout = null;
        this.syncTimeout = null;

        this.loadPreferences();
    }

    /**
     * Initializes the core.
     * @param {Manager} syncPlayManager The SyncPlay manager.
     */
    init(syncPlayManager) {
        this.manager = syncPlayManager;
        this.timeSyncCore = syncPlayManager.getTimeSyncCore();

        Events.on(this.manager, 'settings-update', () => {
            this.loadPreferences();
        });
    }

    /**
     * Loads preferences from saved settings.
     */
    loadPreferences() {
        // Minimum required delay for SpeedToSync to kick in, in milliseconds.
        this.minDelaySpeedToSync = toFloat(getSetting('minDelaySpeedToSync'), 100.0);

        // Maximum delay after which SkipToSync is used instead of SpeedToSync, in milliseconds.
        this.maxDelaySpeedToSync = toFloat(getSetting('maxDelaySpeedToSync'), 3000.0);

        // Time during which the playback is sped up, in milliseconds.
        this.speedToSyncDuration = toFloat(getSetting('speedToSyncDuration'), 1000.0);

        // Minimum required delay for SkipToSync to kick in, in milliseconds.
        this.minDelaySkipToSync = toFloat(getSetting('minDelaySkipToSync'), 1500.0);

        // Whether SpeedToSync should be used.
        this.useSpeedToSync = toBoolean(getSetting('useSpeedToSync'), true);

        // Whether SkipToSync should be used.
        this.useSkipToSync = toBoolean(getSetting('useSkipToSync'), true);

        // Whether sync correction during playback is active.
        this.enableSyncCorrection = toBoolean(getSetting('enableSyncCorrection'), true);
    }

    /**
     * Called by player wrapper when playback starts.
     */
    onPlaybackStart(player, state) {
        Events.trigger(this.manager, 'playbackstart', [player, state]);
    }

    /**
     * Called by player wrapper when playback stops.
     */
    onPlaybackStop(stopInfo) {
        const prevCommand = this.lastCommand;
        this.lastCommand = null;
        this.clearScheduledCommand();

        const isTransitioning = Boolean(stopInfo?.NextItem || stopInfo?.NextMediaType);
        if (!isTransitioning && prevCommand?.Command !== 'Stop') {
            this.manager.onLocalPlaybackStopped?.();
        }

        Events.trigger(this.manager, 'playbackstop', [stopInfo]);
    }

    /**
     * Called by player wrapper when playback unpauses.
     */
    onUnpause() {
        Events.trigger(this.manager, 'unpause');
    }

    /**
     * Called by player wrapper when playback pauses.
     */
    onPause() {
        this.resetPlaybackRate();
        Events.trigger(this.manager, 'pause');
    }

    /**
     * Called by player wrapper on playback progress.
     * @param {Object} event The time update event.
     * @param {Object} timeUpdateData The time update data.
     */
    onTimeUpdate(event, timeUpdateData) {
        this.syncPlaybackTime(timeUpdateData);
        Events.trigger(this.manager, 'timeupdate', [event, timeUpdateData]);
    }

    /**
     * Called by player wrapper when player is ready to play.
     */
    onReady() {
        const wasBuffering = this.playerIsBuffering;
        this.playerIsBuffering = false;
        if (wasBuffering) {
            this.sendBufferingRequest(false);
        }
        Events.trigger(this.manager, 'ready');
    }

    /**
     * Called by player wrapper when player is buffering.
     */
    onBuffering() {
        if (this.playerIsBuffering || !this.manager.getPlayerWrapper().isPlaying()) {
            return;
        }
        this.playerIsBuffering = true;
        this.resetPlaybackRate();
        this.sendBufferingRequest(true);
        Events.trigger(this.manager, 'buffering');
    }

    /**
     * Resets playback rate to 1.0 and clears active SpeedToSync state.
     */
    resetPlaybackRate() {
        this.isSpeedSyncing = false;
        this.speedSyncSign = 0;
        const playerWrapper = this.manager?.getPlayerWrapper();
        if (playerWrapper?.hasPlaybackRate() && playerWrapper.getPlaybackRate() !== 1.0) {
            playerWrapper.setPlaybackRate(1.0);
        }
        this.manager?.clearSyncIcon();
    }

    /**
     * Sends a buffering request to the server.
     * @param {boolean} isBuffering Whether this client is buffering or not.
     */
    async sendBufferingRequest(isBuffering = true) {
        const playerWrapper = this.manager.getPlayerWrapper();
        const currentPosition = (playerWrapper.currentTimeAsync ?
            await playerWrapper.currentTimeAsync() :
            playerWrapper.currentTime());
        const currentPositionTicks = Math.round(currentPosition * Helper.TicksPerMillisecond);
        const isPlaying = playerWrapper.isPlaying();

        const currentTime = new Date();
        const now = this.timeSyncCore.localDateToRemote(currentTime);
        const playlistItemId = this.manager.getQueueCore().getCurrentPlaylistItemId();

        const options = {
            When: now.toISOString(),
            PositionTicks: currentPositionTicks,
            IsPlaying: isPlaying,
            PlaylistItemId: playlistItemId
        };

        const apiClient = this.manager.getApiClient();
        if (isBuffering) {
            apiClient.requestSyncPlayBuffering(options);
        } else {
            apiClient.requestSyncPlayReady(options);
        }
    }

    /**
     * Gets playback buffering status.
     * @returns {boolean} _true_ if player is buffering, _false_ otherwise.
     */
    isBuffering() {
        return this.playerIsBuffering;
    }

    /**
     * Applies a command and checks the playback state if a duplicate command is received.
     * @param {Object} command The playback command.
     */
    async applyCommand(command) {
        // Check if duplicate.
        if (this.lastCommand
            && this.lastCommand.When.getTime() === command.When.getTime()
            && this.lastCommand.PositionTicks === command.PositionTicks
            && this.lastCommand.Command === command.Command
            && this.lastCommand.PlaylistItemId === command.PlaylistItemId
        ) {
            // Duplicate command found, check playback state and correct if needed.
            console.debug('SyncPlay applyCommand: duplicate command received!', command);

            // Determine if past command or future one.
            const currentTime = new Date();
            const whenLocal = this.timeSyncCore.remoteDateToLocal(command.When);
            if (whenLocal > currentTime) {
                // Command should be already scheduled, not much we can do.
                // TODO: should re-apply or just drop?
                console.debug('SyncPlay applyCommand: command already scheduled.', command);
                return;
            } else {
                // Check if playback state matches requested command.
                const playerWrapper = this.manager.getPlayerWrapper();
                const currentPositionTicks = Math.round((playerWrapper.currentTimeAsync ?
                    await playerWrapper.currentTimeAsync() :
                    playerWrapper.currentTime()) * Helper.TicksPerMillisecond);
                const isPlaying = playerWrapper.isPlaying();

                switch (command.Command) {
                    case 'Unpause':
                        // Check playback state only, as position ticks will be corrected by sync.
                        if (!isPlaying) {
                            this.scheduleUnpause(command.When, command.PositionTicks);
                        }
                        break;
                    case 'Pause':
                        // FIXME: check range instead of fixed value for ticks.
                        if (isPlaying || currentPositionTicks !== command.PositionTicks) {
                            this.schedulePause(command.When, command.PositionTicks);
                        }
                        break;
                    case 'Stop':
                        if (isPlaying) {
                            this.scheduleStop(command.When);
                        }
                        break;
                    case 'Seek':
                        // During seek, playback is paused.
                        // FIXME: check range instead of fixed value for ticks.
                        if (isPlaying || currentPositionTicks !== command.PositionTicks) {
                            // Account for player imperfections, we got half a second of tollerance we can play with
                            // (the server tollerates a range of values when client reports that is ready).
                            const rangeWidth = 100; // In milliseconds.
                            // eslint-disable-next-line sonarjs/pseudo-random
                            const randomOffsetTicks = Math.round((Math.random() - 0.5) * rangeWidth) * Helper.TicksPerMillisecond;
                            this.scheduleSeek(command.When, command.PositionTicks + randomOffsetTicks);
                            console.debug('SyncPlay applyCommand: adding random offset to force seek:', randomOffsetTicks, command);
                        } else {
                            // All done, I guess?
                            this.sendBufferingRequest(false);
                        }
                        break;
                    default:
                        console.error('SyncPlay applyCommand: command is not recognised:', command);
                        break;
                }

                // All done.
                return;
            }
        }

        // Applying command.
        this.lastCommand = command;

        // Ignore if remote player has local SyncPlay manager.
        if (this.manager.isRemote()) {
            return;
        }

        switch (command.Command) {
            case 'Unpause':
                this.scheduleUnpause(command.When, command.PositionTicks);
                break;
            case 'Pause':
                this.schedulePause(command.When, command.PositionTicks);
                break;
            case 'Stop':
                this.scheduleStop(command.When);
                break;
            case 'Seek':
                this.scheduleSeek(command.When, command.PositionTicks);
                break;
            default:
                console.error('SyncPlay applyCommand: command is not recognised:', command);
                break;
        }
    }

    /**
     * Schedules a resume playback on the player at the specified clock time.
     * @param {Date} playAtTime The server's UTC time at which to resume playback.
     * @param {number} positionTicks The PositionTicks from where to resume.
     */
    async scheduleUnpause(playAtTime, positionTicks) {
        this.clearScheduledCommand();
        const token = this.commandToken;
        const enableSyncTimeout = 500;
        const startupLeadMs = browser.iOS ? 150 : 0;

        const playerWrapper = this.manager.getPlayerWrapper();
        const currentPositionTicks = (playerWrapper.currentTimeAsync ?
            await playerWrapper.currentTimeAsync() :
            playerWrapper.currentTime()) * Helper.TicksPerMillisecond;
        if (token !== this.commandToken) {
            return;
        }

        const currentTime = new Date();
        const playAtTimeLocal = this.timeSyncCore.remoteDateToLocal(playAtTime);
        const playTimeout = playAtTimeLocal - currentTime;
        // Positive when local player is ahead of the target position, negative when behind.
        const positionOffsetMs = (currentPositionTicks - positionTicks) / Helper.TicksPerMillisecond;

        const startPlaybackNow = () => {
            if (token !== this.commandToken) {
                return;
            }
            this.localUnpause();
            Events.trigger(this.manager, 'notify-osd', ['unpause']);

            this.syncTimeout = setTimeout(() => {
                if (token !== this.commandToken) {
                    return;
                }
                this.syncEnabled = true;
                this.lastSyncTime = new Date(0);
            }, enableSyncTimeout);
        };

        if (playTimeout > 0) {
            const adjustedTimeout = playTimeout + positionOffsetMs - startupLeadMs;

            if (adjustedTimeout >= 0 && positionOffsetMs <= 1000) {
                // Zero-seek phase-shifted start absorbs small position differences cleanly.
                this.scheduledCommandTimeout = setTimeout(startPlaybackNow, adjustedTimeout);
                console.debug('Scheduled phase-shifted unpause in', adjustedTimeout / 1000.0, 'seconds.');
            } else if (adjustedTimeout < 0 && -adjustedTimeout <= this.minDelaySkipToSync) {
                // Slightly behind: start right away without seeking so SpeedToSync closes the remainder.
                startPlaybackNow();
                console.debug('SyncPlay scheduleUnpause: starting immediately to catch up without seek.');
            } else {
                // Too far off: seek to target position first, then start on schedule.
                this.localSeek(positionTicks);
                this.scheduledCommandTimeout = setTimeout(startPlaybackNow, Math.max(0, playTimeout - startupLeadMs));
                console.debug('Scheduled unpause with seek in', playTimeout / 1000.0, 'seconds.');
            }
        } else {
            // Group playback already started.
            const serverPositionTicks = this.estimateCurrentTicks(positionTicks, playAtTime, currentTime);
            const diffMs = (serverPositionTicks - currentPositionTicks) / Helper.TicksPerMillisecond;

            if (diffMs < -150 && diffMs >= -1000) {
                // Slightly ahead of the group: delay start instead of seeking backwards.
                this.scheduledCommandTimeout = setTimeout(startPlaybackNow, Math.max(0, -diffMs - startupLeadMs));
                console.debug('SyncPlay scheduleUnpause: delaying start by', -diffMs, 'ms to match group.');
            } else {
                if (Math.abs(diffMs) > this.minDelaySkipToSync) {
                    Helper.waitForEventOnce(this.manager, 'unpause').then(() => {
                        if (token !== this.commandToken) {
                            return;
                        }
                        this.localSeek(this.estimateCurrentTicks(positionTicks, playAtTime));
                    });
                }
                startPlaybackNow();
                console.debug(`SyncPlay scheduleUnpause: unpause now from ${serverPositionTicks} (was at ${currentPositionTicks}).`);
            }
        }
    }

    /**
     * Schedules a pause playback on the player at the specified clock time.
     * @param {Date} pauseAtTime The server's UTC time at which to pause playback.
     * @param {number} positionTicks The PositionTicks where player will be paused.
     */
    schedulePause(pauseAtTime, positionTicks) {
        this.clearScheduledCommand();
        const token = this.commandToken;
        const pauseAlignThresholdMs = 300;
        const currentTime = new Date();
        const pauseAtTimeLocal = this.timeSyncCore.remoteDateToLocal(pauseAtTime);

        const seekIfNeeded = async () => {
            const playerWrapper = this.manager.getPlayerWrapper();
            if (token !== this.commandToken || playerWrapper.isPlaying()) {
                return;
            }
            const currentPositionTicks = (playerWrapper.currentTimeAsync ?
                await playerWrapper.currentTimeAsync() :
                playerWrapper.currentTime()) * Helper.TicksPerMillisecond;
            if (token !== this.commandToken || playerWrapper.isPlaying()) {
                return;
            }
            if (Math.abs(currentPositionTicks - positionTicks) > pauseAlignThresholdMs * Helper.TicksPerMillisecond) {
                this.localSeek(positionTicks);
            }
        };

        const callback = () => {
            const playerWrapper = this.manager.getPlayerWrapper();
            if (!playerWrapper.isPlaying()) {
                seekIfNeeded();
                return;
            }
            Helper.waitForEventOnce(this.manager, 'pause', Helper.WaitForPlayerEventTimeout).then(() => {
                seekIfNeeded();
            }).catch(() => {
                // Player was already paused, seeking if off.
                seekIfNeeded();
            });
            this.localPause();
        };

        if (pauseAtTimeLocal > currentTime) {
            const pauseTimeout = pauseAtTimeLocal - currentTime;
            this.scheduledCommandTimeout = setTimeout(callback, pauseTimeout);

            console.debug('Scheduled pause in', pauseTimeout / 1000.0, 'seconds.');
        } else {
            callback();
            console.debug('SyncPlay schedulePause: now.');
        }
    }

    /**
     * Schedules a stop playback on the player at the specified clock time.
     * @param {Date} stopAtTime The server's UTC time at which to stop playback.
     */
    scheduleStop(stopAtTime) {
        this.clearScheduledCommand();
        const currentTime = new Date();
        const stopAtTimeLocal = this.timeSyncCore.remoteDateToLocal(stopAtTime);

        const callback = () => {
            this.localStop();
        };

        if (stopAtTimeLocal > currentTime) {
            const stopTimeout = stopAtTimeLocal - currentTime;
            this.scheduledCommandTimeout = setTimeout(callback, stopTimeout);

            console.debug('Scheduled stop in', stopTimeout / 1000.0, 'seconds.');
        } else {
            callback();
            console.debug('SyncPlay scheduleStop: now.');
        }
    }

    /**
     * Schedules a seek playback on the player at the specified clock time.
     * @param {Date} seekAtTime The server's UTC time at which to seek playback.
     * @param {number} positionTicks The PositionTicks where player will be seeked.
     */
    scheduleSeek(seekAtTime, positionTicks) {
        this.clearScheduledCommand();
        const currentTime = new Date();
        const seekAtTimeLocal = this.timeSyncCore.remoteDateToLocal(seekAtTime);

        const callback = () => {
            this.localUnpause();
            this.localSeek(positionTicks);

            Helper.waitForEventOnce(this.manager, 'ready', Helper.WaitForEventDefaultTimeout).then(() => {
                this.localPause();
                this.sendBufferingRequest(false);
            }).catch((error) => {
                console.error(`Timed out while waiting for 'ready' event! Seeking to ${positionTicks}.`, error);
                this.localSeek(positionTicks);
            });
        };

        if (seekAtTimeLocal > currentTime) {
            const seekTimeout = seekAtTimeLocal - currentTime;
            this.scheduledCommandTimeout = setTimeout(callback, seekTimeout);

            console.debug('Scheduled seek in', seekTimeout / 1000.0, 'seconds.');
        } else {
            callback();
            console.debug('SyncPlay scheduleSeek: now.');
        }
    }

    /**
     * Clears the current scheduled command.
     */
    clearScheduledCommand() {
        this.commandToken++;
        clearTimeout(this.scheduledCommandTimeout);
        clearTimeout(this.syncTimeout);

        this.syncEnabled = false;
        this.lastSyncTime = new Date(0);
        this.resetPlaybackRate();
    }

    /**
     * Unpauses the local player.
     */
    localUnpause() {
        // Ignore command when no player is active.
        if (!this.manager.isPlaybackActive()) {
            console.debug('SyncPlay localUnpause: no active player!');
            return;
        }

        const playerWrapper = this.manager.getPlayerWrapper();
        return playerWrapper.localUnpause();
    }

    /**
     * Pauses the local player.
     */
    localPause() {
        // Ignore command when no player is active.
        if (!this.manager.isPlaybackActive()) {
            console.debug('SyncPlay localPause: no active player!');
            return;
        }

        const playerWrapper = this.manager.getPlayerWrapper();
        return playerWrapper.localPause();
    }

    /**
     * Seeks the local player.
     */
    localSeek(positionTicks) {
        // Ignore command when no player is active.
        if (!this.manager.isPlaybackActive()) {
            console.debug('SyncPlay localSeek: no active player!');
            return;
        }

        const playerWrapper = this.manager.getPlayerWrapper();
        return playerWrapper.localSeek(positionTicks);
    }

    /**
     * Stops the local player.
     */
    localStop() {
        // Ignore command when no player is active.
        if (!this.manager.isPlaybackActive()) {
            console.debug('SyncPlay localStop: no active player!');
            return;
        }

        const playerWrapper = this.manager.getPlayerWrapper();
        return playerWrapper.localStop();
    }

    /**
     * Estimates current value for ticks given a past state.
     * @param {number} ticks The value of the ticks.
     * @param {Date} when The point in time for the value of the ticks.
     * @param {Date} currentTime The current time, optional.
     */
    estimateCurrentTicks(ticks, when, currentTime = new Date()) {
        const remoteTime = this.timeSyncCore.localDateToRemote(currentTime);
        return ticks + (remoteTime.getTime() - when.getTime()) * Helper.TicksPerMillisecond;
    }

    /**
     * Attempts to sync playback time with estimated server time (or selected device for time sync).
     *
     * When sync is enabled, the following will be checked:
     *  - check if local playback time is close enough to the server playback time;
     *  - playback diff (distance from estimated server playback time) is aligned with selected device for time sync.
     * If playback diff exceeds some set thresholds, then a playback time sync will be attempted.
     * Two strategies of syncing are available:
     * - SpeedToSync: speeds up the media for some time to catch up (default is one second)
     * - SkipToSync: seeks the media to the estimated correct time
     * SpeedToSync aims to reduce the delay as much as possible, whereas SkipToSync is less pretentious.
     * @param {Object} timeUpdateData The time update data that contains the current time as date and the current position in milliseconds.
     */
    syncPlaybackTime(timeUpdateData) {
        // See comments in constants section for more info.
        const syncMethodThreshold = this.maxDelaySpeedToSync;
        const speedToSyncTime = this.speedToSyncDuration;

        // Ignore sync when no player is active.
        if (!this.manager.isPlaybackActive()) {
            console.debug('SyncPlay syncPlaybackTime: no active player!');
            return;
        }

        // Attempt to sync only when media is playing.
        const { lastCommand } = this;

        if (!lastCommand || lastCommand.Command !== 'Unpause' || this.isBuffering()) return;

        // Avoid spoilers by making sure that command item matches current playlist item.
        // This check is needed when switching from one item to another.
        const queueCore = this.manager.getQueueCore();
        const currentPlaylistItem = queueCore.getCurrentPlaylistItemId();
        if (lastCommand.PlaylistItemId !== currentPlaylistItem) return;

        const { currentTime, currentPosition } = timeUpdateData;

        // Get current PositionTicks.
        const currentPositionTicks = currentPosition * Helper.TicksPerMillisecond;

        // Estimate PositionTicks on server.
        const serverPositionTicks = this.estimateCurrentTicks(lastCommand.PositionTicks, lastCommand.When, currentTime);

        // Measure delay that needs to be recovered.
        // Diff might be caused by the player internally starting the playback.
        const diffMillis = (serverPositionTicks - currentPositionTicks) / Helper.TicksPerMillisecond;

        // Notify update for playback sync.
        this.playbackDiffMillis = diffMillis;
        Events.trigger(this.manager, 'playback-diff', [this.playbackDiffMillis]);

        if (!this.syncEnabled || !this.enableSyncCorrection) return;

        // Avoid overloading the browser.
        if (currentTime - this.lastSyncTime < 500) return;

        this.lastSyncTime = currentTime;
        const playerWrapper = this.manager.getPlayerWrapper();
        const absDiffMillis = Math.abs(diffMillis);
        const isAppleWebKit = Boolean(browser.iOS || browser.safari);
        const enterSpeedSyncMs = Math.max(this.minDelaySpeedToSync, 100);
        const exitSpeedSyncMs = 50;
        const minSpeed = isAppleWebKit ? 0.92 : 0.85;
        const maxSpeed = isAppleWebKit ? 1.12 : 1.2;
        const speedDenominator = Math.max(speedToSyncTime, 1000);
        const computeSpeed = () => Math.round(
            Math.min(maxSpeed, Math.max(minSpeed, 1 + diffMillis / speedDenominator)) * 100
        ) / 100;

        if (this.isSpeedSyncing) {
            if (!playerWrapper.hasPlaybackRate() || !this.useSpeedToSync || absDiffMillis <= exitSpeedSyncMs || (this.speedSyncSign * diffMillis < 0)) {
                this.resetPlaybackRate();
                this.syncAttempts = 0;
                return;
            }
            if (absDiffMillis < this.maxDelaySpeedToSync) {
                const speed = computeSpeed();
                if (Math.abs(speed - playerWrapper.getPlaybackRate()) >= 0.04) {
                    playerWrapper.setPlaybackRate(speed);
                    this.manager.showSyncIcon(`SpeedToSync (x${speed.toFixed(2)})`);
                }
                return;
            }
            this.resetPlaybackRate();
        }

        if (playerWrapper.hasPlaybackRate() && this.useSpeedToSync && absDiffMillis >= enterSpeedSyncMs && absDiffMillis < this.maxDelaySpeedToSync) {
            const speed = computeSpeed();
            playerWrapper.setPlaybackRate(speed);
            this.isSpeedSyncing = true;
            this.speedSyncSign = Math.sign(diffMillis);
            this.syncAttempts++;
            this.manager.showSyncIcon(`SpeedToSync (x${speed.toFixed(2)})`);

            console.log('SyncPlay SpeedToSync', speed);
        } else if (this.useSkipToSync && absDiffMillis >= this.minDelaySkipToSync) {
            // SkipToSync strategy.
            this.localSeek(serverPositionTicks);
            this.syncEnabled = false;
            this.syncAttempts++;
            this.manager.showSyncIcon(`SkipToSync (${this.syncAttempts})`);

            this.syncTimeout = setTimeout(() => {
                this.syncEnabled = true;
                this.lastSyncTime = new Date(0);
                this.manager.clearSyncIcon();
            }, syncMethodThreshold / 2);

            console.log('SyncPlay SkipToSync', serverPositionTicks);
        } else {
            // Playback is synced.
            if (this.syncAttempts > 0) {
                console.debug('Playback has been synced after', this.syncAttempts, 'attempts.');
            }
            this.syncAttempts = 0;
        }
    }
}

export default PlaybackCore;
