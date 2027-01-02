/**
 * Smart playback for the video player, each part off unless the user switched it on on the extras page:
 *  - hold a finger or the mouse on the picture to play at 2x, and let go to go back;
 *  - move a playing video into picture-in-picture when the tab is hidden, and back when it is shown again.
 */
import { playbackManager } from 'components/playback/playbackmanager';

import { getFlag } from './extras';
import './smartPlayback.scss';

const HOLD_MS = 500;
const HOLD_RATE = 2;

// Taps on these must keep working normally.
const CONTROLS = 'button, input, select, a, .osdControls, .videoOsdBottom, .upNextContainer, .skipIntro, .sliderContainer, .dialog';

interface PlayerLike {
    isPictureInPictureEnabled?: () => boolean
    setPictureInPictureEnabled?: (enabled: boolean) => void
}

/** Starts listening on the video view; returns the function that stops. Call it again for a new view. */
export const attachSmartPlayback = (view: HTMLElement, getPlayer: () => PlayerLike | null | undefined): (() => void) => {
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let held = false;
    let previousRate = 1;
    let indicator: HTMLElement | undefined;
    let enteredPip = false;

    const endHold = () => {
        clearTimeout(holdTimer);
        holdTimer = undefined;
        if (!held) return;

        held = false;
        indicator?.remove();
        indicator = undefined;
        playbackManager.setPlaybackRate(previousRate, getPlayer());
    };

    const onPointerDown = (event: PointerEvent) => {
        if (!getFlag('holdSpeed') || event.button > 0 || (event.target as Element | null)?.closest(CONTROLS)) return;

        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
            const player = getPlayer();
            if (!player) return;

            previousRate = playbackManager.getPlaybackRate(player) || 1;
            playbackManager.setPlaybackRate(HOLD_RATE, player);
            held = true;

            indicator = document.createElement('div');
            indicator.className = 'holdSpeedIndicator';
            indicator.textContent = `${HOLD_RATE}x`;
            document.body.append(indicator);
        }, HOLD_MS);
    };

    // The click that ends a hold must not pause or hide the controls.
    const onClickCapture = (event: Event) => {
        if (!suppressClick) return;
        suppressClick = false;
        event.preventDefault();
        event.stopPropagation();
    };

    let suppressClick = false;
    const onPointerUp = () => {
        suppressClick = held;
        endHold();
        if (suppressClick) setTimeout(() => (suppressClick = false), 300);
    };

    let pipExitTimer: ReturnType<typeof setTimeout> | undefined;

    const syncAutoPipAttribute = () => {
        const video = document.querySelector('video') as (HTMLVideoElement & { autoPictureInPicture?: boolean }) | null;
        if (video && 'autoPictureInPicture' in video) {
            video.autoPictureInPicture = getFlag('autoPip');
        }
    };

    const tryEnterAutoPip = () => {
        const player = getPlayer();
        if (!player?.setPictureInPictureEnabled || !getFlag('autoPip')) return;
        const video = document.querySelector('video');
        if (video && !video.paused && !player.isPictureInPictureEnabled?.()) {
            player.setPictureInPictureEnabled(true);
            enteredPip = true;
        }
    };

    const onVisibilityChange = () => {
        syncAutoPipAttribute();
        const player = getPlayer();
        if (!player?.setPictureInPictureEnabled || !getFlag('autoPip')) return;

        if (pipExitTimer) {
            clearTimeout(pipExitTimer);
            pipExitTimer = undefined;
        }

        if (document.hidden) {
            tryEnterAutoPip();
        } else if (enteredPip) {
            enteredPip = false;
            // Delay slightly so mobile browsers finishing a native PiP-to-tab transition aren't interrupted mid-animation.
            pipExitTimer = setTimeout(() => {
                pipExitTimer = undefined;
                const activePlayer = getPlayer();
                if (activePlayer?.isPictureInPictureEnabled?.()) {
                    activePlayer.setPictureInPictureEnabled?.(false);
                }
            }, 120);
        }
    };

    const onPageHide = () => {
        syncAutoPipAttribute();
        tryEnterAutoPip();
    };

    const onLeavePip = () => {
        enteredPip = false;
        if (pipExitTimer) {
            clearTimeout(pipExitTimer);
            pipExitTimer = undefined;
        }
    };

    // Browsers that allow it (Chrome) enter picture-in-picture on their own when the tab is switched, using this handler.
    const setAutoPipHandler = () => {
        try {
            // eslint-disable-next-line compat/compat
            navigator.mediaSession?.setActionHandler('enterpictureinpicture' as MediaSessionAction, () => {
                const player = getPlayer();
                if (getFlag('autoPip') && player?.setPictureInPictureEnabled) {
                    player.setPictureInPictureEnabled(true);
                    enteredPip = true;
                }
            });
        } catch {
            // Not supported by this browser; the visibility handler above is the fallback.
        }
    };

    view.addEventListener('pointerdown', onPointerDown);
    view.addEventListener('pointerup', onPointerUp);
    view.addEventListener('pointercancel', endHold);
    view.addEventListener('click', onClickCapture, true);
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('leavepictureinpicture', onLeavePip, true);
    document.addEventListener('playing', syncAutoPipAttribute, true);
    window.addEventListener('pagehide', onPageHide, true);
    syncAutoPipAttribute();
    setAutoPipHandler();

    return () => {
        endHold();
        if (pipExitTimer) {
            clearTimeout(pipExitTimer);
            pipExitTimer = undefined;
        }
        view.removeEventListener('pointerdown', onPointerDown);
        view.removeEventListener('pointerup', onPointerUp);
        view.removeEventListener('pointercancel', endHold);
        view.removeEventListener('click', onClickCapture, true);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        document.removeEventListener('leavepictureinpicture', onLeavePip, true);
        document.removeEventListener('playing', syncAutoPipAttribute, true);
        window.removeEventListener('pagehide', onPageHide, true);
        try {
            // eslint-disable-next-line compat/compat
            navigator.mediaSession?.setActionHandler('enterpictureinpicture' as MediaSessionAction, null);
        } catch {
            // Nothing to clear.
        }
    };
};
