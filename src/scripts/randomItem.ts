/** Picks a random movie or series for the random button. */
import { appRouter } from 'components/router/appRouter';
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { getFlag, getRandomType } from './extras';

/** Opens the page of a random title (not playing it); resolves false when nothing matched. */
export const openRandomItem = async (): Promise<boolean> => {
    const client = ServerConnections.currentApiClient();
    if (!client) return false;

    const type = getRandomType();
    const result = await client.getItems(client.getCurrentUserId(), {
        Recursive: true,
        IncludeItemTypes: type === 'all' ? 'Movie,Series' : type,
        SortBy: 'Random',
        Limit: 1,
        ...(getFlag('randomUnwatched') ? { IsPlayed: false } : {})
    });

    const item = result?.Items?.[0];
    if (!item) return false;

    appRouter.showItem(item);
    return true;
};
