/**
 * Private libraries: libraries a user hid behind the PIN of their hidden content. While locked they are gone everywhere
 * for that user; entering the PIN shows them for a while. The server does all the hiding; this only talks to it.
 */
import prompt from 'components/prompt/prompt';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { persister, queryClient } from 'utils/query/queryClient';

import { getRememberedPin, rememberPin } from './hiddenContent';

export interface PrivateLibraryStatus {
    Active: boolean
    Unlocked: boolean
    UnlockedUntil?: string | null
}

export interface PrivateLibrary {
    Id: string
    Name: string
}

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[privateLibraries] not connected to a server');
    return client;
};

const send = (type: string, path: string, options: { pin?: string, body?: unknown, json?: boolean } = {}) => {
    const client = getClient();
    return client.ajax({
        type,
        url: client.getUrl(path),
        headers: options.pin ? { 'X-Hidden-Content-Pin': options.pin } : undefined,
        data: options.body === undefined ? undefined : JSON.stringify(options.body),
        contentType: options.body === undefined ? undefined : 'application/json',
        dataType: options.json ? 'json' : undefined
    });
};

export const getPrivateStatus = (): Promise<PrivateLibraryStatus> => send('GET', 'UserLibraries/Private/Status', { json: true });

export const unlockPrivateLibraries = (pin: string): Promise<PrivateLibraryStatus> =>
    send('POST', 'UserLibraries/Private/Unlock', { body: { Pin: pin }, json: true });

export const lockPrivateLibraries = (): Promise<void> => send('POST', 'UserLibraries/Private/Lock');

export const listPrivateLibraries = (pin: string): Promise<PrivateLibrary[]> =>
    send('GET', 'UserLibraries/Private', { pin, json: true });

export const makeLibraryPrivate = (libraryId: string, pin: string): Promise<void> =>
    send('POST', `UserLibraries/Private/${libraryId}`, { pin });

export const makeLibraryPublic = (libraryId: string, pin: string): Promise<void> =>
    send('DELETE', `UserLibraries/Private/${libraryId}`, { pin });

/** Asks for the PIN in a dialog that hides what is typed. Resolves with the PIN, or rejects when cancelled. */
export const askForPin = (title: string): Promise<string> =>
    prompt({
        title,
        label: globalize.translate('HiddenContentPin'),
        inputType: 'password',
        confirmText: globalize.translate('ButtonOk')
    });

/** Uses the PIN typed a moment ago, or asks for it. */
export const getPinOrAsk = async (title: string): Promise<string> => {
    const known = getRememberedPin();
    if (known) return known;

    const pin = await askForPin(title);
    rememberPin(pin);
    return pin;
};

const UNLOCKED_MARKER = 'privateLibraries-unlocked';

/** Remembers on this device that the libraries were showing, so a stale screen can be cleared if they hid meanwhile. */
export const setUnlockedMarker = (unlocked: boolean) => {
    try {
        if (unlocked) {
            localStorage.setItem(UNLOCKED_MARKER, '1');
        } else {
            localStorage.removeItem(UNLOCKED_MARKER);
        }
    } catch {
        // Storage may be blocked; the marker only speeds up cleaning.
    }
};

export const hasUnlockedMarker = (): boolean => {
    try {
        return localStorage.getItem(UNLOCKED_MARKER) === '1';
    } catch {
        return false;
    }
};

/**
 * The app keeps lists it has seen, for a day and across reloads, so what was private could flash up again after hiding.
 * Forget them, in memory and on disk.
 */
export const clearCachedLists = async () => {
    queryClient.clear();
    await persister.removeClient();
};

/** The server hides and shows things for the whole account, and the app has cached lists, so forget them and start over. */
export const reloadApp = () => {
    clearCachedLists()
        .catch(err => console.debug('[privateLibraries] could not clear the cache', err))
        .finally(() => window.location.reload());
};
