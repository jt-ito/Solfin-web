/**
 * The extras (random button, watch progress chip, colored ratings, smart playback, active streams, shortcuts).
 * Each is a per-user setting that is on by default (except auto picture-in-picture and private libraries) and is saved with the user's other display preferences.
 */
import Events from 'utils/events';

import { currentSettings } from './settings/userSettings';
import { isFeatureEnabled, onFeaturesChange, type FeatureKey } from './features';
import { parseShortcuts, toProgressMode, type ProgressMode, type ShortcutMap } from './extrasFormat';

export type ExtraFlag =
    | 'randomButton'
    | 'randomUnwatched'
    | 'watchProgress'
    | 'coloredRatings'
    | 'autoPip'
    | 'holdSpeed'
    | 'activeStreams'
    | 'externalLinkIcons'
    | 'privateLibraries';

export type RandomType = 'all' | 'Movie' | 'Series';

const key = (name: string) => `extras.${name}`;

// Off unless listed: these change what is on screen without being asked (a picture-in-picture window, a lock in the header).
const OFF_BY_DEFAULT: ExtraFlag[] = [ 'autoPip', 'privateLibraries' ];

// Extras the administrator can switch off for everyone (see scripts/features.ts)
const SERVER_SWITCH: Partial<Record<ExtraFlag, FeatureKey>> = {
    randomButton: 'randomButton',
    privateLibraries: 'privateLibraries',
    externalLinkIcons: 'linkBadges'
};

export const getFlag = (name: ExtraFlag): boolean => {
    const feature = SERVER_SWITCH[name];
    if (feature && !isFeatureEnabled(feature)) return false;

    const stored = currentSettings.get(key(name));
    return stored === 'true' || stored === 'false' ? stored === 'true' : !OFF_BY_DEFAULT.includes(name);
};

export const setFlag = (name: ExtraFlag, value: boolean) => {
    currentSettings.set(key(name), value ? 'true' : 'false');
};

export const getRandomType = (): RandomType => {
    const value = currentSettings.get(key('randomType'));
    return value === 'Movie' || value === 'Series' ? value : 'all';
};

export const setRandomType = (value: RandomType) => currentSettings.set(key('randomType'), value);

export const getProgressMode = (): ProgressMode => toProgressMode(currentSettings.get(key('watchProgressMode')));

export const setProgressMode = (mode: ProgressMode) => currentSettings.set(key('watchProgressMode'), mode);

export const getShortcuts = (): ShortcutMap => parseShortcuts(currentSettings.get(key('shortcuts')));

export const setShortcuts = (map: ShortcutMap) => currentSettings.set(key('shortcuts'), JSON.stringify(map));

/** Calls the handler whenever a setting changes; returns the function that stops listening. */
export const onExtrasChange = (handler: () => void): (() => void) => {
    const listener = (_event: unknown, name?: string) => {
        if (!name || name.startsWith('extras.')) handler();
    };
    const loaded = () => handler();
    Events.on(currentSettings, 'change', listener);
    Events.on(currentSettings, 'displayPrefsLoaded', loaded);
    const stopFeatures = onFeaturesChange(handler);
    return () => {
        Events.off(currentSettings, 'change', listener);
        Events.off(currentSettings, 'displayPrefsLoaded', loaded);
        stopFeatures();
    };
};
