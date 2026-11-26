/**
 * Titles a user has hidden from lists, kept on the server, and the optional PIN that protects that list.
 * Hiding only changes what lists show; a hidden title can still be opened and played.
 */
import { ServerConnections } from 'lib/jellyfin-apiclient';
import * as userSettings from 'scripts/settings/userSettings';

import { isFeatureEnabled } from './features';
import { invalidateHero } from './nebulaHero';

export interface HiddenContentEntry {
    ItemId: string
    Name: string
    Type: string
    SeriesId?: string | null
    SeriesName?: string | null
    SeasonNumber?: number | null
    EpisodeNumber?: number | null
}

export interface HiddenContentInfo {
    Count: number
    Limit: number
    HasPin: boolean
}

/** The kinds of item that can be hidden. */
export const HIDEABLE_TYPES = [ 'Movie', 'Series', 'Season', 'Episode' ];

const ENABLED_KEY = 'hiddenContent-enabled';

/** How long a correct PIN is remembered, so the list can be managed without typing it for every step. */
const PIN_MEMORY_MS = 5 * 60 * 1000;

let rememberedPin: string | undefined;
let rememberedUntil = 0;

export const isHiddenContentEnabled = () => isFeatureEnabled('hiddenContent') && userSettings.get(ENABLED_KEY, false) !== 'false';

export const setHiddenContentEnabled = (enabled: boolean) => {
    userSettings.set(ENABLED_KEY, enabled.toString(), false);
};

export const rememberPin = (pin: string) => {
    rememberedPin = pin;
    rememberedUntil = Date.now() + PIN_MEMORY_MS;
};

export const forgetPin = () => {
    rememberedPin = undefined;
    rememberedUntil = 0;
};

export const getRememberedPin = () => (Date.now() < rememberedUntil ? rememberedPin : undefined);

/** True when a request failed because the PIN was missing or wrong. */
export const isWrongPin = (error: unknown) => (error as { status?: number } | undefined)?.status === 403;

/** True when too many wrong PINs were entered and the server is not accepting more for a while. */
export const isLockedOut = (error: unknown) => (error as { status?: number } | undefined)?.status === 429;

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[hiddenContent] not connected to a server');
    return client;
};

const send = (type: string, path: string, options: { pin?: string, body?: unknown, json?: boolean } = {}) => {
    const client = getClient();
    return client.ajax({
        type,
        url: client.getUrl(path, { userId: client.getCurrentUserId() }),
        headers: options.pin ? { 'X-Hidden-Content-Pin': options.pin } : undefined,
        data: options.body === undefined ? undefined : JSON.stringify(options.body),
        contentType: options.body === undefined ? undefined : 'application/json',
        dataType: options.json ? 'json' : undefined
    });
};

export const getHiddenContentInfo = (): Promise<HiddenContentInfo> => send('GET', 'UserItems/Hidden/Info', { json: true });

export const listHiddenContent = (pin?: string): Promise<HiddenContentEntry[]> => send('GET', 'UserItems/Hidden', { pin, json: true });

// What the carousel on the home page has must not show what was just hidden, or show again what was just unhidden
export const hideItem = (itemId: string) => send('POST', `UserItems/${itemId}/Hidden`).finally(invalidateHero);

export const unhideItem = (itemId: string, pin?: string) => send('DELETE', `UserItems/${itemId}/Hidden`, { pin }).finally(invalidateHero);

export const unhideAll = (pin?: string) => send('DELETE', 'UserItems/Hidden', { pin }).finally(invalidateHero);

export const setPin = (newPin: string, currentPin?: string) => send('POST', 'UserItems/Hidden/Pin', { body: { NewPin: newPin, CurrentPin: currentPin } });

export const removePin = (pin: string) => send('DELETE', 'UserItems/Hidden/Pin', { pin });
