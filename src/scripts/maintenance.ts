/**
 * What the server says about maintenance, and the small pieces of arithmetic the banner and the settings need.
 */

export interface MaintenanceStatus {
    Active: boolean
    /** When the next daily maintenance starts, if none is going on. */
    StartsAt?: string | null
    /** When the maintenance that is going on ends. Empty when it lasts until it is switched off. */
    EndsAt?: string | null
    Message: string
    /** Only administrators may use the server while it is on. */
    LocksOutUsers: boolean
}

/** How far ahead of a daily maintenance people are told about it. */
export const UPCOMING_NOTICE_MS = 60 * 60 * 1000;

/** How far ahead of it people who start watching are reminded. */
export const PLAYBACK_REMINDER_MS = 30 * 60 * 1000;

const pad = (value: number) => value.toString().padStart(2, '0');

/**
 * Formats a time left as m:ss, or h:mm:ss from an hour up. Nothing is shown below zero.
 * @param ms - The time left, in milliseconds.
 */
export const formatRemaining = (ms: number): string => {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
};

/**
 * The status worth telling people about right now: going on, or starting soon.
 * @param status - What the server said.
 * @param nowMs - The current time in milliseconds.
 * @param noticeMs - How far ahead a start is announced.
 */
export const getRelevantStatus = (status: MaintenanceStatus | undefined, nowMs: number, noticeMs = UPCOMING_NOTICE_MS):
    { kind: 'active' | 'upcoming', targetMs?: number } | undefined => {
    if (!status) return undefined;

    if (status.Active) {
        const end = status.EndsAt ? Date.parse(status.EndsAt) : NaN;
        // Past its end the server is about to say it is over; until it does, do not count down below zero.
        return { kind: 'active', targetMs: Number.isNaN(end) ? undefined : end };
    }

    const start = status.StartsAt ? Date.parse(status.StartsAt) : NaN;
    if (!Number.isNaN(start) && start > nowMs && start - nowMs <= noticeMs) {
        return { kind: 'upcoming', targetMs: start };
    }

    return undefined;
};

/**
 * Writes a UTC time the way a datetime-local field wants it: in the viewer's own time zone, to the minute.
 * @param iso - A UTC time as the server sends it.
 */
export const toLocalInputValue = (iso: string | null | undefined): string => {
    if (!iso) return '';

    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/**
 * Turns what a datetime-local field holds into the UTC time the server stores. An empty field means no end.
 * @param value - The field value, in the viewer's own time zone.
 */
export const fromLocalInputValue = (value: string | null | undefined): string | null => {
    if (!value) return null;

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

/**
 * Asks the server about maintenance. Needs no sign in, so it works on the sign in page.
 * @param serverAddress - The address of the server.
 * @returns The status, or undefined if the server could not be asked.
 */
export const fetchMaintenanceStatus = async (serverAddress: string): Promise<MaintenanceStatus | undefined> => {
    try {
        const response = await fetch(`${serverAddress}/System/Maintenance`);
        return response.ok ? await response.json() as MaintenanceStatus : undefined;
    } catch {
        return undefined;
    }
};
