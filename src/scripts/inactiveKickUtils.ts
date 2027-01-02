export const DEFAULT_INACTIVE_THRESHOLD_MINUTES = 30;
export const INACTIVE_THRESHOLD_STORAGE_KEY = 'solfin.inactiveKickThresholdMinutes';
export const INACTIVE_KICK_HEADER = '__SOLFIN_INACTIVE_KICK__';

export function getPausedMinutes(isPaused: boolean | null | undefined, lastPausedDate: string | null | undefined, nowMs: number = Date.now()): number | null {
    if (!isPaused || !lastPausedDate) {
        return null;
    }

    const pausedMs = Date.parse(lastPausedDate);
    if (Number.isNaN(pausedMs)) {
        return null;
    }

    return Math.max(0, Math.floor((nowMs - pausedMs) / 60000));
}

export function formatInactiveDuration(minutes: number): string {
    const safeMinutes = Math.max(0, Math.floor(minutes));

    if (safeMinutes < 60) {
        return safeMinutes === 1 ? '1 minute' : `${safeMinutes} minutes`;
    }

    const hours = Math.floor(safeMinutes / 60);
    const remMinutes = safeMinutes % 60;
    const hourLabel = hours === 1 ? '1 hour' : `${hours} hours`;

    if (remMinutes === 0) {
        return hourLabel;
    }

    const minLabel = remMinutes === 1 ? '1 minute' : `${remMinutes} minutes`;
    return `${hourLabel} ${minLabel}`;
}

export function isInactiveKickCommand(args: Record<string, string> | null | undefined): boolean {
    return args?.Header === INACTIVE_KICK_HEADER;
}
