/**
 * Where the poster badge settings are kept: on this device, each one on its own.
 */
import * as userSettings from 'scripts/settings/userSettings';
import { currentSettings } from 'scripts/settings/userSettings';

import { isFeatureEnabled } from 'scripts/features';

import type { BadgeSettings } from './badges';

const DEFAULTS: BadgeSettings = {
    enabled: true,
    quality: true,
    audio: true,
    languages: false,
    ageRating: false,
    score: false
};

const storageKey = (name: string) => `badges-${name}`;

let cached: BadgeSettings | undefined;
// The settings belong to a user, who is not known until sign-in; what was read before that is not kept.
let cachedFor: string | undefined;

const NONE: BadgeSettings = { ...DEFAULTS, enabled: false };

/** The user's settings, or none at all when the administrator switched the badges off. */
export const getBadgeSettings = (): BadgeSettings => isFeatureEnabled('posterBadges') ? readSettings() : NONE;

const readSettings = (): BadgeSettings => {
    // Read once per change: every poster asks for these, and a list can hold hundreds.
    const userId = currentSettings.currentUserId;
    if (cached && cachedFor === userId) return cached;

    const read = (name: keyof BadgeSettings) => {
        const stored = userSettings.get(storageKey(name), false);
        return stored === 'true' || stored === 'false' ? stored === 'true' : DEFAULTS[name];
    };

    cached = {
        enabled: read('enabled'),
        quality: read('quality'),
        audio: read('audio'),
        languages: read('languages'),
        ageRating: read('ageRating'),
        score: read('score')
    };

    cachedFor = userId;

    return cached;
};

export const setBadgeSetting = (name: keyof BadgeSettings, value: boolean) => {
    userSettings.set(storageKey(name), value.toString(), false);
    cached = undefined;
};

export const areBadgesEnabled = () => getBadgeSettings().enabled;

