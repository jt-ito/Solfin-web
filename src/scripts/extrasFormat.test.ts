import { describe, expect, it } from 'vitest';

import {
    DEFAULT_SHORTCUTS,
    describeCombo,
    eventToCombo,
    formatProgress,
    getRatingTone,
    isAssignable,
    matchShortcut,
    nextProgressMode,
    parseShortcuts,
    toProgressMode
} from './extrasFormat';

const press = (code: string, extra: Partial<{ shiftKey: boolean, ctrlKey: boolean, altKey: boolean, metaKey: boolean }> = {}) =>
    ({ code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra });

describe('watch progress', () => {
    const hour = 3600 * 10_000_000;

    it('formats the three modes', () => {
        expect(formatProgress('percent', hour / 2, hour * 2)).toBe('25%');
        expect(formatProgress('watched', hour + 5 * 10_000_000, hour * 2)).toBe('1:00:05');
        expect(formatProgress('remaining', hour / 2, hour)).toBe('30:00');
    });

    it('shows nothing when nothing is started or the length is unknown', () => {
        expect(formatProgress('percent', 0, hour)).toBeUndefined();
        expect(formatProgress('percent', null, hour)).toBeUndefined();
        expect(formatProgress('percent', hour, null)).toBeUndefined();
    });

    it('never goes past the end', () => {
        expect(formatProgress('percent', hour * 3, hour)).toBe('100%');
        expect(formatProgress('remaining', hour * 3, hour)).toBe('0:00');
    });

    it('cycles and reads modes', () => {
        expect(nextProgressMode('percent')).toBe('watched');
        expect(nextProgressMode('remaining')).toBe('percent');
        expect(toProgressMode('remaining')).toBe('remaining');
        expect(toProgressMode('nonsense')).toBe('percent');
        expect(toProgressMode(null)).toBe('percent');
    });
});

describe('rating tones', () => {
    it('knows common ratings', () => {
        expect(getRatingTone('G')).toBe('all');
        expect(getRatingTone('tv-y7')).toBe('all');
        expect(getRatingTone('PG-13')).toBe('teen');
        expect(getRatingTone('TV-14')).toBe('teen');
        expect(getRatingTone('R')).toBe('mature');
        expect(getRatingTone('TV-MA')).toBe('mature');
    });

    it('reads ratings that are an age', () => {
        expect(getRatingTone('6')).toBe('all');
        expect(getRatingTone('DE-12')).toBe('teen');
        expect(getRatingTone('FSK-16')).toBe('mature');
        expect(getRatingTone('18+')).toBe('mature');
    });

    it('gives unknown ratings no color', () => {
        expect(getRatingTone('Not Rated')).toBeUndefined();
        expect(getRatingTone('')).toBeUndefined();
        expect(getRatingTone(null)).toBeUndefined();
    });
});

describe('keyboard shortcuts', () => {
    it('turns key presses into combos, ignoring ctrl, alt, meta and lone modifiers', () => {
        expect(eventToCombo(press('KeyB'))).toBe('KeyB');
        expect(eventToCombo(press('KeyB', { shiftKey: true }))).toBe('Shift+KeyB');
        expect(eventToCombo(press('KeyB', { ctrlKey: true }))).toBeUndefined();
        expect(eventToCombo(press('ShiftLeft', { shiftKey: true }))).toBeUndefined();
    });

    it('finds the action of a key press', () => {
        expect(matchShortcut(DEFAULT_SHORTCUTS, press('KeyB'))).toBe('bookmark');
        expect(matchShortcut(DEFAULT_SHORTCUTS, press('KeyB', { shiftKey: true }))).toBeUndefined();
        expect(matchShortcut(DEFAULT_SHORTCUTS, press('KeyQ'))).toBeUndefined();
    });

    it('refuses keys the player already uses', () => {
        expect(isAssignable('KeyK')).toBe(false);
        expect(isAssignable('Shift+Period')).toBe(false);
        expect(isAssignable('KeyB')).toBe(true);
        expect(isAssignable('F5')).toBe(true);
    });

    it('reads saved shortcuts safely', () => {
        expect(parseShortcuts()).toEqual(DEFAULT_SHORTCUTS);
        expect(parseShortcuts('not json')).toEqual(DEFAULT_SHORTCUTS);
        expect(parseShortcuts('{"bookmark":"KeyX"}').bookmark).toBe('KeyX');
        // reserved, wrong type and unknown actions fall back or are ignored
        const messy = parseShortcuts('{"bookmark":"Space","cycleAudio":5,"nope":"KeyQ"}');
        expect(messy.bookmark).toBe('KeyB');
        expect(messy.cycleAudio).toBe('KeyA');
    });

    it('does not let two actions share a key', () => {
        const map = parseShortcuts('{"bookmark":"KeyX","cycleAudio":"KeyX"}');
        expect(map.bookmark).toBe('KeyX');
        expect(map.cycleAudio).toBe('KeyA');
    });

    it('describes combos for people', () => {
        expect(describeCombo('KeyB')).toBe('B');
        expect(describeCombo('Shift+KeyB')).toBe('Shift+B');
        expect(describeCombo('Digit5')).toBe('5');
        expect(describeCombo('F5')).toBe('F5');
    });
});
