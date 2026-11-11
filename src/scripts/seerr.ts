/** Searching and requesting through Seerr. The server holds the key and makes the requests as the signed in user. */
import { ServerConnections } from 'lib/jellyfin-apiclient';

import type { SeerrOutcome, SeerrResult } from './seerrFormat';

export interface SeerrSearch {
    Enabled: boolean
    Results: SeerrResult[]
}

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[seerr] not connected to a server');
    return client;
};

export const searchSeerr = (query: string): Promise<SeerrSearch> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/Search', { query }), dataType: 'json' });
};

export const requestOnSeerr = async (result: SeerrResult): Promise<SeerrOutcome> => {
    const client = getClient();
    const answer: { Result?: SeerrOutcome } = await client.ajax({
        type: 'POST',
        url: client.getUrl('Seerr/Request'),
        data: JSON.stringify({ MediaType: result.MediaType, TmdbId: result.TmdbId }),
        contentType: 'application/json',
        dataType: 'json'
    });

    return answer.Result ?? 'Failed';
};
