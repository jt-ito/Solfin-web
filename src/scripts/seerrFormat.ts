/** How titles found in Seerr are shown. */

export interface SeerrResult {
    MediaType: 'movie' | 'tv' | string
    TmdbId: number
    Title: string
    Year?: string | null
    Overview?: string | null
    PosterPath?: string | null
    Status: 'None' | 'Requested' | 'Partial' | 'Available' | string
}

export type SeerrOutcome = 'Requested' | 'AlreadyRequested' | 'NotLinked' | 'NotAllowed' | 'Failed';

/** Posters come from TMDb, as in Seerr itself. */
export const getPosterUrl = (path?: string | null): string | undefined => (path ? `https://image.tmdb.org/t/p/w342${path}` : undefined);

/** Backdrops come from TMDb at higher resolution. */
export const getBackdropUrl = (path?: string | null): string | undefined => (path ? `https://image.tmdb.org/t/p/w1280${path}` : undefined);

const blocklistKey = (userId?: string) => `solfin-seerr-blocklist-${userId || 'anon'}`;

export const getSeerrBlocklist = (userId?: string): string[] => {
    try {
        const raw = localStorage.getItem(blocklistKey(userId));
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
        return [];
    }
};

export const isSeerrBlocklisted = (userId: string | undefined, mediaType: string, tmdbId: number): boolean =>
    getSeerrBlocklist(userId).includes(`${mediaType}:${tmdbId}`);

export const toggleSeerrBlocklist = (userId: string | undefined, mediaType: string, tmdbId: number): boolean => {
    const id = `${mediaType}:${tmdbId}`;
    const list = getSeerrBlocklist(userId);
    const exists = list.includes(id);
    const next = exists ? list.filter(item => item !== id) : [ ...list, id ];
    try {
        localStorage.setItem(blocklistKey(userId), JSON.stringify(next));
    } catch {
        // Ignore storage errors.
    }
    return !exists;
};

/** The string that says where the title stands, or undefined when it can be requested. */
export const getStatusKey = (status: string): string | undefined => {
    switch (status) {
        case 'Available':
            return 'SeerrAvailable';
        case 'Partial':
            return 'SeerrPartial';
        case 'Requested':
            return 'SeerrRequested';
        default:
            return undefined;
    }
};

/** The string that tells the user how their request went. */
export const getOutcomeKey = (outcome: SeerrOutcome): string => {
    switch (outcome) {
        case 'Requested':
            return 'SeerrRequestDone';
        case 'AlreadyRequested':
            return 'SeerrRequestExists';
        case 'NotLinked':
            return 'SeerrNotLinked';
        case 'NotAllowed':
            return 'SeerrNotAllowed';
        default:
            return 'SeerrRequestFailed';
    }
};

/** The alert severity matching a Seerr request outcome. */
export const getOutcomeSeverity = (outcome: SeerrOutcome): 'success' | 'info' | 'warning' | 'error' => {
    switch (outcome) {
        case 'Requested':
            return 'success';
        case 'AlreadyRequested':
            return 'info';
        case 'NotLinked':
        case 'NotAllowed':
            return 'warning';
        default:
            return 'error';
    }
};

/** Whether the outcome leaves the title requested, so the button can give way to the status. */
export const isRequested = (outcome: SeerrOutcome) => outcome === 'Requested' || outcome === 'AlreadyRequested';
