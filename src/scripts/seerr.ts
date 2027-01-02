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

export interface SeerrCrewMember {
    Name: string
    Job: string
}

export interface SeerrCastMember {
    Name: string
    Character?: string
    ProfilePath?: string
}

export interface SeerrDetails {
    Enabled: boolean
    MediaType: 'movie' | 'tv'
    TmdbId: number
    Title: string
    Year?: string
    Tagline?: string
    Overview?: string
    PosterPath?: string
    BackdropPath?: string
    Status?: 'Available' | 'Partial' | 'Requested'
    Status4k?: 'Available' | 'Partial' | 'Requested' | 'None'
    Is4kEnabled?: boolean
    ReleaseStatus?: string
    ReleaseDate?: string
    RuntimeMinutes?: number
    OriginalLanguage?: string
    Budget?: number
    VoteAverage?: number
    RtCriticsScore?: number
    RtAudienceScore?: number
    ImdbRating?: string
    Genres: string[]
    Tags: string[]
    Studios: string[]
    Countries: string[]
    Crew: SeerrCrewMember[]
    Cast: SeerrCastMember[]
    Recommendations: SeerrResult[]
    Similar: SeerrResult[]
    JellyfinItemId?: string
}

export interface SeerrQualityProfile {
    Id: number
    Name: string
}

export interface SeerrRootFolder {
    Id: number
    Path: string
    FreeSpace?: number
}

export interface SeerrServiceServer {
    Id: number
    Name: string
    Is4k: boolean
    IsDefault: boolean
    ActiveProfileId?: number
    ActiveDirectory?: string
    Profiles: SeerrQualityProfile[]
    RootFolders: SeerrRootFolder[]
}

export interface SeerrRequestOptions {
    Enabled: boolean
    Servers: SeerrServiceServer[]
}

export interface SeerrRequestParams {
    is4k?: boolean
    serverId?: number
    profileId?: number
    rootFolder?: string
}

export interface SeerrGenre {
    Id: number
    Name: string
}

export type SeerrDiscoverCategory = 'trending' | 'movies' | 'tv' | 'upcoming_movies' | 'upcoming_tv';

export const searchSeerr = (query: string): Promise<SeerrSearch> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/Search', { query }), dataType: 'json' });
};

export interface SeerrDiscoverFilters {
    genre?: number
    studio?: number
    network?: number
    sortBy?: string
}

export const discoverSeerr = (
    category: SeerrDiscoverCategory = 'trending',
    page = 1,
    filters?: number | SeerrDiscoverFilters
): Promise<SeerrSearch> => {
    const client = getClient();
    const resolved: SeerrDiscoverFilters = typeof filters === 'number' ? { genre: filters } : (filters ?? {});
    const params: Record<string, string | number> = { category, page };
    if (resolved.genre && resolved.genre > 0) {
        params.genre = resolved.genre;
    }
    if (resolved.studio && resolved.studio > 0) {
        params.studio = resolved.studio;
    }
    if (resolved.network && resolved.network > 0) {
        params.network = resolved.network;
    }
    if (resolved.sortBy) {
        params.sortBy = resolved.sortBy;
    }
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/Discover', params), dataType: 'json' });
};

export const getSeerrGenres = (mediaType: 'movie' | 'tv'): Promise<SeerrGenre[]> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/Genres', { mediaType }), dataType: 'json' });
};

export const getSeerrDetails = (mediaType: string, tmdbId: number): Promise<SeerrDetails> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/Details', { mediaType, tmdbId }), dataType: 'json' });
};

export const getSeerrRequestOptions = (mediaType: string): Promise<SeerrRequestOptions> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Seerr/RequestOptions', { mediaType }), dataType: 'json' });
};

export const requestOnSeerr = async (
    result: SeerrResult,
    options?: boolean | SeerrRequestParams
): Promise<SeerrOutcome> => {
    const params: SeerrRequestParams = typeof options === 'boolean' ? { is4k: options } : (options ?? {});
    const client = getClient();
    const answer: { Result?: SeerrOutcome } = await client.ajax({
        type: 'POST',
        url: client.getUrl('Seerr/Request'),
        data: JSON.stringify({
            MediaType: result.MediaType,
            TmdbId: result.TmdbId,
            Is4k: Boolean(params.is4k),
            ServerId: params.serverId,
            ProfileId: params.profileId,
            RootFolder: params.rootFolder
        }),
        contentType: 'application/json',
        dataType: 'json'
    });

    return answer.Result ?? 'Failed';
};
