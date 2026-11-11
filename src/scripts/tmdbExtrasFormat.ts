/** Pure helpers for "where to watch" and reviews, kept apart from the code that talks to the server so they can be tested. */

export interface ElsewhereProvider {
    Name: string
    LogoPath?: string | null
}

export interface Elsewhere {
    Country: string
    Link?: string | null
    Stream: ElsewhereProvider[]
    Free: ElsewhereProvider[]
    Rent: ElsewhereProvider[]
    Buy: ElsewhereProvider[]
}

export interface Review {
    Author: string
    Rating?: number | null
    Content: string
    Date?: string | null
    Url?: string | null
}

/** The rows to show, in order, each with the string that names it. Empty rows are left out. */
export const getElsewhereRows = (elsewhere: Elsewhere): { key: string, label: string, providers: ElsewhereProvider[] }[] =>
    [
        { key: 'stream', label: 'ElsewhereStream', providers: elsewhere.Stream },
        { key: 'free', label: 'ElsewhereFree', providers: elsewhere.Free },
        { key: 'rent', label: 'ElsewhereRent', providers: elsewhere.Rent },
        { key: 'buy', label: 'ElsewhereBuy', providers: elsewhere.Buy }
    ].filter(row => Array.isArray(row.providers) && row.providers.length > 0);

/** The address of a service logo on TMDb, or undefined when there is none. */
export const getLogoUrl = (path?: string | null): string | undefined =>
    path && path.startsWith('/') ? `https://image.tmdb.org/t/p/w92${path}` : undefined;

/** "8/10", or undefined when the writer gave no rating. */
export const formatReviewRating = (rating?: number | null): string | undefined => {
    if (typeof rating !== 'number' || rating <= 0) return undefined;
    return `${Number.isInteger(rating) ? rating : rating.toFixed(1)}/10`;
};

/** Only TMDb's own pages are linked to, as the server already makes sure; checked again here since the text is data. */
export const isTmdbLink = (url?: string | null): url is string => {
    try {
        const parsed = new URL(url ?? '');
        return parsed.protocol === 'https:' && (parsed.hostname === 'www.themoviedb.org' || parsed.hostname === 'themoviedb.org');
    } catch {
        return false;
    }
};
