/** How the household activity feed is worded. */

export interface ActivityEntry {
    UserId: string
    UserName: string
    ItemId: string
    ItemName: string
    ItemType: 'Movie' | 'Episode' | string
    SeriesId?: string | null
    SeriesName?: string | null
    SeasonNumber?: number | null
    EpisodeNumber?: number | null
    PlayedAt: string
}

const UNITS: Array<[ Intl.RelativeTimeFormatUnit, number ]> = [
    [ 'day', 86_400_000 ],
    [ 'hour', 3_600_000 ],
    [ 'minute', 60_000 ]
];

/** "5 minutes ago", "yesterday", in the language of the app. */
export const relativeTime = (iso: string, now: number, locale?: string): string => {
    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const elapsed = now - Date.parse(iso);

    for (const [ unit, size ] of UNITS) {
        if (Math.abs(elapsed) >= size) return formatter.format(-Math.floor(elapsed / size), unit);
    }

    return formatter.format(0, 'second');
};

/** The title of what was watched: the movie, or the series with its season and episode. */
export const describeActivity = (entry: ActivityEntry): string => {
    if (entry.ItemType !== 'Episode') return entry.ItemName;

    const hasNumbers = entry.SeasonNumber != null && entry.EpisodeNumber != null;
    const code = hasNumbers ? `S${entry.SeasonNumber}:E${entry.EpisodeNumber}` : undefined;
    return [ entry.SeriesName, code, entry.ItemName ].filter(Boolean).join(' · ');
};
