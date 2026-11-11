/** Pure helpers for the extras (progress chip, rating colors, keyboard shortcuts), kept apart from the settings so they can be tested. */

// ---- Watch progress ----

export type ProgressMode = 'percent' | 'watched' | 'remaining';

export const PROGRESS_MODES: ProgressMode[] = [ 'percent', 'watched', 'remaining' ];

const TICKS_PER_SECOND = 10_000_000;

export const nextProgressMode = (mode: ProgressMode): ProgressMode =>
    PROGRESS_MODES[(PROGRESS_MODES.indexOf(mode) + 1) % PROGRESS_MODES.length];

export const toProgressMode = (value?: string | null): ProgressMode =>
    PROGRESS_MODES.includes(value as ProgressMode) ? (value as ProgressMode) : 'percent';

/** "1:02:03" or "2:03" for a number of ticks. */
export const formatTicks = (ticks: number): string => {
    const total = Math.max(0, Math.floor(ticks / TICKS_PER_SECOND));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

/** The text of the chip, or undefined when there is nothing started to show. */
export const formatProgress = (mode: ProgressMode, positionTicks?: number | null, runtimeTicks?: number | null): string | undefined => {
    if (!positionTicks || positionTicks <= 0 || !runtimeTicks || runtimeTicks <= 0) return undefined;

    const position = Math.min(positionTicks, runtimeTicks);
    switch (mode) {
        case 'watched':
            return formatTicks(position);
        case 'remaining':
            return formatTicks(runtimeTicks - position);
        default:
            return `${Math.round(position / runtimeTicks * 100)}%`;
    }
};

// ---- Colored ratings ----

export type RatingTone = 'all' | 'teen' | 'mature';

const TONES: Record<string, RatingTone> = {
    'G': 'all', 'TV-G': 'all', 'TV-Y': 'all', 'TV-Y7': 'all', 'TV-Y7-FV': 'all', 'U': 'all', 'L': 'all', 'ALL': 'all',
    'PG': 'teen', 'TV-PG': 'teen', 'PG-13': 'teen', 'TV-14': 'teen', '12': 'teen',
    'R': 'mature', 'TV-MA': 'mature', 'NC-17': 'mature', 'X': 'mature'
};

/** How strict an age rating is, for coloring its badge. Unknown ratings get no color. */
export const getRatingTone = (rating?: string | null): RatingTone | undefined => {
    const text = (rating ?? '').trim().toUpperCase();
    if (!text) return undefined;
    if (text === '12A') return 'teen';
    if (Object.prototype.hasOwnProperty.call(TONES, text)) return TONES[text];

    // Ratings that are an age, like "16", "FSK-12" or "18+".
    const age = /(\d{1,2})\+?$/.exec(text);
    if (!age) return undefined;

    const years = Number(age[1]);
    if (years < 8) return 'all';
    return years < 16 ? 'teen' : 'mature';
};

// ---- Keyboard shortcuts ----

export type ShortcutAction = 'bookmark' | 'cycleSubtitles' | 'cycleAudio' | 'cycleAspect' | 'speedReset';

export const SHORTCUT_ACTIONS: ShortcutAction[] = [ 'bookmark', 'cycleSubtitles', 'cycleAudio', 'cycleAspect', 'speedReset' ];

export type ShortcutMap = Record<ShortcutAction, string>;

export const DEFAULT_SHORTCUTS: ShortcutMap = {
    bookmark: 'KeyB',
    cycleSubtitles: 'KeyC',
    cycleAudio: 'KeyA',
    cycleAspect: 'KeyZ',
    speedReset: 'KeyR'
};

/** Keys the player already uses; they can not be given to an action. */
export const RESERVED_CODES = new Set([
    'Space', 'Enter', 'Escape', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown',
    'KeyK', 'KeyJ', 'KeyL', 'KeyF', 'KeyM', 'KeyG', 'KeyH', 'Comma', 'Period', 'KeyP', 'KeyN',
    'Digit0', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9',
    'Numpad0', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9'
]);

interface KeyEventLike {
    code: string
    shiftKey: boolean
    ctrlKey: boolean
    altKey: boolean
    metaKey: boolean
}

/** "KeyB" or "Shift+KeyB" for a key press; undefined for presses with ctrl, alt or meta, and for lone modifier keys. */
export const eventToCombo = (event: KeyEventLike): string | undefined => {
    if (event.ctrlKey || event.altKey || event.metaKey) return undefined;
    if (!event.code || /^(Shift|Control|Alt|Meta)(Left|Right)$/.test(event.code)) return undefined;
    return event.shiftKey ? `Shift+${event.code}` : event.code;
};

/** Whether a combo may be given to an action. */
export const isAssignable = (combo: string): boolean => !RESERVED_CODES.has(combo.replace(/^Shift\+/, ''));

/** Reads saved shortcuts; anything missing, unknown or reserved falls back to the default, and an action never shares a key. */
export const parseShortcuts = (json?: string | null): ShortcutMap => {
    let saved: Record<string, unknown> = {};
    try {
        const parsed: unknown = JSON.parse(json || '{}');
        if (parsed && typeof parsed === 'object') saved = parsed as Record<string, unknown>;
    } catch {
        // Not valid; the defaults are used.
    }

    const map = { ...DEFAULT_SHORTCUTS };
    const used = new Set<string>();
    for (const action of SHORTCUT_ACTIONS) {
        const value = saved[action];
        const combo = typeof value === 'string' && value && isAssignable(value) && !used.has(value) ? value : undefined;
        map[action] = combo ?? DEFAULT_SHORTCUTS[action];
        used.add(map[action]);
    }

    return map;
};

export const matchShortcut = (map: ShortcutMap, event: KeyEventLike): ShortcutAction | undefined => {
    const combo = eventToCombo(event);
    return combo ? SHORTCUT_ACTIONS.find(action => map[action] === combo) : undefined;
};

/** A readable name for a combo: "B", "Shift+B", "F5". */
export const describeCombo = (combo: string): string =>
    combo.replace(/^Shift\+/, 'Shift+').replace(/(^|\+)Key([A-Z])$/, '$1$2').replace(/(^|\+)Digit(\d)$/, '$1$2');
