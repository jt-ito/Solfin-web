/** Who is playing or paused right now, and sending them a message. Administrators only; the server enforces it. */
import { ServerConnections } from 'lib/jellyfin-apiclient';

export interface ActiveStream {
    id: string
    user: string
    device: string
    title: string
    paused: boolean
}

interface SessionInfo {
    Id?: string
    UserName?: string
    DeviceName?: string
    NowPlayingItem?: { Name?: string, SeriesName?: string }
    PlayState?: { IsPaused?: boolean }
}

/** Sessions that are playing something; the title reads "Series - Episode" for episodes. */
export const toActiveStreams = (sessions: SessionInfo[]): ActiveStream[] =>
    sessions
        .filter(s => s.Id && s.NowPlayingItem)
        .map(s => ({
            id: s.Id as string,
            user: s.UserName ?? '',
            device: s.DeviceName ?? '',
            title: [ s.NowPlayingItem?.SeriesName, s.NowPlayingItem?.Name ].filter(Boolean).join(' - '),
            paused: Boolean(s.PlayState?.IsPaused)
        }));

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[activeStreams] not connected to a server');
    return client;
};

export const getActiveStreams = async (): Promise<ActiveStream[]> => {
    const client = getClient();
    const sessions: SessionInfo[] = await client.ajax({
        type: 'GET',
        url: client.getUrl('Sessions', { ActiveWithinSeconds: 960 }),
        dataType: 'json'
    });

    return toActiveStreams(Array.isArray(sessions) ? sessions : []);
};

/** Shows a message on the screens of the given sessions (a few seconds, for people who are watching). */
export const sendMessage = async (sessionIds: string[], header: string, text: string): Promise<void> => {
    const client = getClient();
    await Promise.all(sessionIds.map(id => client.ajax({
        type: 'POST',
        url: client.getUrl(`Sessions/${id}/Message`),
        data: JSON.stringify({ Header: header, Text: text, TimeoutMs: 8000 }),
        contentType: 'application/json'
    })));
};
