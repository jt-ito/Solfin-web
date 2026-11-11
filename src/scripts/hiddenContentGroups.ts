import type { HiddenContentEntry } from './hiddenContent';

export interface HiddenShowGroup {
    /** The id of the show, which is the id of the entry for the whole show when there is one. */
    id: string
    name: string
    entries: HiddenContentEntry[]
}

export interface HiddenContentGroups {
    movies: HiddenContentEntry[]
    shows: HiddenShowGroup[]
}

const byName = (a: { name?: string, Name?: string }, b: { name?: string, Name?: string }) =>
    (a.name ?? a.Name ?? '').localeCompare(b.name ?? b.Name ?? '', undefined, { sensitivity: 'base' });

/** Within a show: the whole show first, then its seasons, then its episodes in order. */
const byPlace = (a: HiddenContentEntry, b: HiddenContentEntry) => {
    const rank = (entry: HiddenContentEntry) => ({ Series: 0, Season: 1 }[entry.Type] ?? 2);
    return rank(a) - rank(b)
        || (a.SeasonNumber ?? 0) - (b.SeasonNumber ?? 0)
        || (a.EpisodeNumber ?? 0) - (b.EpisodeNumber ?? 0);
};

/**
 * Splits the hidden entries into movies and shows, with the seasons and episodes under their show.
 * @param entries - The hidden entries as the server lists them.
 * @param search - Only entries (or shows) whose name contains this text, ignoring case, are kept.
 */
export const groupHiddenContent = (entries: HiddenContentEntry[], search = ''): HiddenContentGroups => {
    const needle = search.trim().toLowerCase();
    const matches = (entry: HiddenContentEntry) => !needle
        || entry.Name.toLowerCase().includes(needle)
        || (entry.SeriesName ?? '').toLowerCase().includes(needle);

    const movies = entries.filter(entry => entry.Type !== 'Series' && entry.Type !== 'Season' && entry.Type !== 'Episode' && matches(entry));

    const shows = new Map<string, HiddenShowGroup>();
    for (const entry of entries) {
        if (entry.Type !== 'Series' && entry.Type !== 'Season' && entry.Type !== 'Episode') continue;
        if (!matches(entry)) continue;

        const id = entry.Type === 'Series' ? entry.ItemId : (entry.SeriesId ?? entry.ItemId);
        const name = entry.Type === 'Series' ? entry.Name : (entry.SeriesName ?? entry.Name);
        const group = shows.get(id) ?? { id, name, entries: [] };
        group.entries.push(entry);
        shows.set(id, group);
    }

    const showList = [ ...shows.values() ].sort(byName);
    for (const show of showList) show.entries.sort(byPlace);

    movies.sort(byName);
    return { movies, shows: showList };
};

const pad = (value: number) => value.toString().padStart(2, '0');

/**
 * A short label for an entry inside its group, for example "S01E02 Name".
 */
export const describeEntry = (entry: HiddenContentEntry, wholeShow: string, season: string): string => {
    switch (entry.Type) {
        case 'Series':
            return wholeShow;
        case 'Season':
            return entry.SeasonNumber == null ? entry.Name : `${season} ${entry.SeasonNumber}`;
        case 'Episode':
            return entry.SeasonNumber != null && entry.EpisodeNumber != null ?
                `S${pad(entry.SeasonNumber)}E${pad(entry.EpisodeNumber)} ${entry.Name}` :
                entry.Name;
        default:
            return entry.Name;
    }
};
