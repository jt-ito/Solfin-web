/** Which items the spoiler guard covers. Kept apart from the user settings so it can be tested. */
interface GuardableItem {
    Type?: string | null
    UserData?: {
        Played?: boolean | null
        PlaybackPositionTicks?: number | null
    } | null
}

/** Episodes the user has not watched, and not started: their picture and synopsis can give away the story. */
export const isSpoilerGuarded = (item: GuardableItem, enabled: boolean): boolean =>
    enabled
    && item.Type === 'Episode'
    && !item.UserData?.Played
    && !item.UserData?.PlaybackPositionTicks;
