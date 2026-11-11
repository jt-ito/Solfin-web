/** Catch Up: go through the titles that have not been watched yet and decide what to do with each. */
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { addDismissed, filterQueue, removeDismissed } from './catchUpFormat';

export interface CatchUpItem {
    Id: string
    Name: string
    Type: string
    ProductionYear?: number
    Overview?: string
    ImageTags?: { Primary?: string }
}

/** How many titles are fetched at a time. */
const BATCH = 60;

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[catchUp] not connected to a server');
    return client;
};

const key = () => `catchUp-dismissed-${getClient().getCurrentUserId()}`;

// Dismissals stay in this browser, as on a shared screen someone else may want to see those titles.
const readDismissed = (): string[] => {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(key()) ?? '[]');
        return Array.isArray(stored) ? stored.filter((x): x is string => typeof x === 'string') : [];
    } catch {
        return [];
    }
};

const writeDismissed = (list: string[]) => {
    try {
        localStorage.setItem(key(), JSON.stringify(list));
    } catch (err) {
        console.debug('[catchUp] could not remember dismissed titles', err);
    }
};

export const dismiss = (id: string) => writeDismissed(addDismissed(readDismissed(), id));

export const undismiss = (id: string) => writeDismissed(removeDismissed(readDismissed(), id));

/** Movies and series that are not watched or on the watchlist and have not been dismissed, in a random order. */
export const loadQueue = async (): Promise<CatchUpItem[]> => {
    const client = getClient();
    const result = await client.getItems(client.getCurrentUserId(), {
        IncludeItemTypes: 'Movie,Series',
        Recursive: true,
        Filters: 'IsUnplayed',
        IsFavorite: false,
        SortBy: 'Random',
        Limit: BATCH,
        Fields: 'Overview'
    });

    return filterQueue((result.Items ?? []) as CatchUpItem[], readDismissed());
};

export const markWatched = (id: string) => getClient().markPlayed(getClient().getCurrentUserId(), id, new Date());

export const markUnwatched = (id: string) => getClient().markUnplayed(getClient().getCurrentUserId(), id, new Date());

export const setWatchlist = (id: string, on: boolean) => getClient().updateFavoriteStatus(getClient().getCurrentUserId(), id, on);

export const getPosterUrl = (item: CatchUpItem): string | undefined => {
    const tag = item.ImageTags?.Primary;
    return tag ? getClient().getScaledImageUrl(item.Id, { type: 'Primary', maxWidth: 600, tag }) : undefined;
};
