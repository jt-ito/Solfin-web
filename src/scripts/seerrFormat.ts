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

/** Whether the outcome leaves the title requested, so the button can give way to the status. */
export const isRequested = (outcome: SeerrOutcome) => outcome === 'Requested' || outcome === 'AlreadyRequested';
