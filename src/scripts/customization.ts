/** What the administrator customized for everyone, and the signed in user's bookmarks in videos. */
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { isWebLink, type MenuLinkData } from './customizationFormat';

export interface Customization {
    MenuLinks: MenuLinkData[]
    PauseScreenEnabled: boolean
    /** Which Solfin features the administrator switched on, by name; a missing name counts as on. */
    Features: Record<string, boolean>
    SkipButton: SkipButton
}

/** How the skip button behaves for everyone. */
export interface SkipButton {
    HideSeconds: number
    HideBeforeEndSeconds: number
    AutoSkipIntros: boolean
    AutoSkipCredits: boolean
}

const DEFAULT_SKIP_BUTTON: SkipButton = { HideSeconds: 8, HideBeforeEndSeconds: 0, AutoSkipIntros: false, AutoSkipCredits: false };
let skipButton = DEFAULT_SKIP_BUTTON;

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[customization] not connected to a server');
    return client;
};

let cached: { serverId?: string, promise: Promise<Customization> } | undefined;

/** Forgets what was loaded, so the next question goes to the server (after the features were changed). */
export const resetCustomization = () => {
    cached = undefined;
};

const emptyCustomization = (): Customization => ({ MenuLinks: [], PauseScreenEnabled: false, Features: {}, SkipButton: DEFAULT_SKIP_BUTTON });

/** Asked once per server and page load; a failure gives the empty customization rather than breaking the page. */
export const getCustomization = (): Promise<Customization> => {
    const client = ServerConnections.currentApiClient();
    if (!client) return Promise.resolve(emptyCustomization());

    const serverId = client.serverId();
    if (!cached || cached.serverId !== serverId) {
        cached = {
            serverId,
            promise: client.ajax({ type: 'GET', url: client.getUrl('Customization'), dataType: 'json' })
                .then((result: Customization) => {
                    skipButton = { ...DEFAULT_SKIP_BUTTON, ...result?.SkipButton };
                    return {
                        MenuLinks: (result?.MenuLinks ?? []).filter(link => isWebLink(link.Url)),
                        PauseScreenEnabled: !!result?.PauseScreenEnabled,
                        Features: result?.Features ?? {},
                        SkipButton: skipButton
                    };
                })
                .catch((err: unknown) => {
                    console.debug('[customization] could not load', err);
                    return emptyCustomization();
                })
        };
    }

    return cached.promise;
};

/** What the server last said about the skip button, without waiting for it. */
export const getSkipButton = (): SkipButton => {
    void getCustomization();
    return skipButton;
};

export interface Bookmark {
    Seconds: number
    Label?: string | null
    ItemId?: string | null
    ItemName?: string | null
    SeriesName?: string | null
    ItemType?: string | null
}

export const getBookmarks = (itemId: string): Promise<Bookmark[]> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl(`Items/${itemId}/Bookmarks`), dataType: 'json' });
};

/** All of the signed in user's bookmarks, with the item each belongs to. */
export const getAllBookmarks = (): Promise<Bookmark[]> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Bookmarks'), dataType: 'json' });
};

/** Bookmarks a position; doing it again for the same position changes its label. */
export const addBookmark = (itemId: string, seconds: number, label?: string): Promise<void> => {
    const client = getClient();
    return client.ajax({
        type: 'POST',
        url: client.getUrl(`Items/${itemId}/Bookmarks`),
        data: JSON.stringify({ Seconds: Math.floor(seconds), Label: label || null }),
        contentType: 'application/json'
    });
};

export const removeBookmark = (itemId: string, seconds: number): Promise<void> => {
    const client = getClient();
    return client.ajax({ type: 'DELETE', url: client.getUrl(`Items/${itemId}/Bookmarks`, { seconds }) });
};
