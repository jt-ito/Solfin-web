/** How ratings from other sites are named, shown and ordered. */

export interface ExternalRating {
    Source: string
    Value?: number | null
    Score?: number | null
    Votes?: number | null
}

const LABELS: Record<string, string> = {
    imdb: 'IMDb',
    tmdb: 'TMDb',
    trakt: 'Trakt',
    letterboxd: 'Letterboxd',
    tomatoes: 'Rotten Tomatoes',
    popcorn: 'Audience',
    audience: 'Audience',
    tomatoesaudience: 'Audience',
    metacritic: 'Metacritic',
    metacriticuser: 'Metacritic users',
    rogerebert: 'Roger Ebert',
    mal: 'MyAnimeList',
    myanimelist: 'MyAnimeList'
};

const ORDER = Object.keys(LABELS);

export const getSourceLabel = (source: string) => LABELS[source] ?? source;

/** The rating the way people know it from that site, or undefined when there is nothing to show. */
export const formatRating = (rating: ExternalRating): string | undefined => {
    const { Value: value, Score: score } = rating;

    if (rating.Source === 'imdb' && value != null) return value.toFixed(1);
    // Letterboxd counts in stars out of five.
    if (rating.Source === 'letterboxd') {
        const stars = score != null ? score / 20 : value;
        return stars == null ? undefined : `${stars.toFixed(1)}★`;
    }

    const percent = score ?? value;
    return percent == null ? undefined : `${Math.round(percent)}%`;
};

/** Puts the sites in a steady order and drops the ones that have nothing to show. */
export const sortRatings = (ratings: ExternalRating[]) => ratings
    .filter(r => formatRating(r) !== undefined)
    .sort((a, b) => ORDER.indexOf(a.Source) - ORDER.indexOf(b.Source));
