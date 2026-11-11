/** A chip on the page of a started movie or episode that cycles between percent watched, time watched and time left. */
import globalize from 'lib/globalize';

import { getFlag, getProgressMode, setProgressMode } from './extras';
import { formatProgress, nextProgressMode } from './extrasFormat';

import './extras.scss';

interface ProgressItem {
    Id?: string | null
    Type?: string | null
    RunTimeTicks?: number | null
    UserData?: { PlaybackPositionTicks?: number | null } | null
}

const PROGRESS_STRINGS = { percent: 'ProgressPercent', watched: 'ProgressWatched', remaining: 'ProgressRemaining' } as const;

const PLAYABLE = new Set([ 'Movie', 'Episode', 'Video', 'MusicVideo' ]);

export const renderWatchProgress = (container: HTMLElement, item: ProgressItem) => {
    container.classList.add('hide');
    container.textContent = '';

    if (!getFlag('watchProgress') || !PLAYABLE.has(item.Type ?? '')) return;
    if (!formatProgress('percent', item.UserData?.PlaybackPositionTicks, item.RunTimeTicks)) return;

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'watchProgressChip';

    const show = () => {
        const mode = getProgressMode();
        const value = formatProgress(mode, item.UserData?.PlaybackPositionTicks, item.RunTimeTicks) ?? '';
        chip.textContent = globalize.translate(PROGRESS_STRINGS[mode], value);
    };

    chip.title = globalize.translate('ProgressClickToChange');
    chip.addEventListener('click', () => {
        setProgressMode(nextProgressMode(getProgressMode()));
        show();
    });

    show();
    container.append(chip);
    container.classList.remove('hide');
};
