/** The household activity feed: what the people of the server recently watched, when an administrator allows it. */
import { ServerConnections } from 'lib/jellyfin-apiclient';

import type { ActivityEntry } from './activityFeedFormat';

export interface ActivityFeed {
    Enabled: boolean
    Sharing: boolean
    Entries: ActivityEntry[]
}

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[activityFeed] not connected to a server');
    return client;
};

export const getActivityFeed = (): Promise<ActivityFeed> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Activity/Recent'), dataType: 'json' });
};

export const setActivitySharing = (share: boolean) => {
    const client = getClient();
    return client.ajax({ type: 'POST', url: client.getUrl('Activity/Sharing', { share }) });
};
