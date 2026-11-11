/** Rebindable keyboard shortcuts for extra player actions. The player's own keys keep working as before. */
import { playbackManager } from 'components/playback/playbackmanager';

import { getShortcuts } from './extras';
import { matchShortcut, type ShortcutAction } from './extrasFormat';

interface KeyEventLike {
    code: string
    shiftKey: boolean
    ctrlKey: boolean
    altKey: boolean
    metaKey: boolean
    target: EventTarget | null
}

type Handlers = Partial<Record<ShortcutAction, () => void>>;

/**
 * Runs the action bound to a key press, if there is one. Returns true when it did, so the caller can stop the event.
 * Presses inside text fields are left alone.
 */
export const runShortcut = (event: KeyEventLike, player: unknown, handlers: Handlers): boolean => {
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || [ 'INPUT', 'TEXTAREA', 'SELECT' ].includes(target.tagName))) return false;

    const action = matchShortcut(getShortcuts(), event);
    if (!action) return false;

    switch (action) {
        case 'cycleSubtitles':
            playbackManager.changeSubtitleStream(player);
            break;
        case 'cycleAudio':
            playbackManager.changeAudioStream(player);
            break;
        case 'cycleAspect':
            playbackManager.toggleAspectRatio(player);
            break;
        case 'speedReset':
            playbackManager.setPlaybackRate(1, player);
            break;
        default:
            handlers[action]?.();
    }

    return true;
};
