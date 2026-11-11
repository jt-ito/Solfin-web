/**
 * Sonarr and Radarr, for administrators: links on the page of a movie or series, and the downloads page.
 * The server holds the keys and talks to them; nothing is shown unless an administrator has set them up.
 */
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';

export interface ArrQueueItem {
    Service: string
    Title: string
    Status: string
    Progress: number
    TimeLeft?: string | null
    Problem: boolean
}

export interface ArrUpcoming {
    Service: string
    Title: string
    Date: string
}

export interface ArrOverview {
    Enabled: boolean
    Unreachable: string[]
    Queue: ArrQueueItem[]
    Upcoming: ArrUpcoming[]
}

interface ArrLinks {
    Sonarr?: string | null
    Radarr?: string | null
}

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[arr] not connected to a server');
    return client;
};

export const getArrOverview = (): Promise<ArrOverview> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Arr/Overview'), dataType: 'json' });
};

// The links are the addresses the administrator typed in, so only web addresses are ever opened.
const isWebLink = (url?: string | null): url is string => /^https?:\/\//i.test(url ?? '');

/** Adds "Open in Sonarr/Radarr" links for administrators. Stays hidden for everyone else and when nothing is set up. */
export const renderArrLinks = async (container: HTMLElement, itemId: string, type: string) => {
    container.classList.add('hide');
    container.textContent = '';
    container.dataset.itemId = itemId;

    if (type !== 'Movie' && type !== 'Series') return;

    const client = getClient();
    let links: ArrLinks | undefined;
    try {
        const user = await client.getCurrentUser();
        if (!user?.Policy?.IsAdministrator) return;

        links = await client.ajax({ type: 'GET', url: client.getUrl(`Arr/Links/${itemId}`), dataType: 'json' });
    } catch (err) {
        console.debug('[arr] lookup failed', err);
        return;
    }

    if (container.dataset.itemId !== itemId || !links) return;

    for (const [ name, url ] of [ [ 'Sonarr', links.Sonarr ], [ 'Radarr', links.Radarr ] ] as const) {
        if (!isWebLink(url)) continue;

        const link = document.createElement('a');
        link.className = 'arrLink';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = globalize.translate('ArrOpenIn', name);
        container.append(link);
    }

    if (container.childElementCount) container.classList.remove('hide');
};
