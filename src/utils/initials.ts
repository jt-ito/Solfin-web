// ASCII symbols (which includes everything that matters in markup) are out; every other script is in.
const isLetterOrDigit = (letter: string) => /^[A-Za-z0-9]$/.test(letter) || (letter.codePointAt(0) ?? 0) > 127;

/**
 * The letters shown in place of a profile picture: the first letter of the name, or of its first two words.
 * Words that do not start with a letter or digit (a dash, a bracket) are skipped. Empty when there is nothing to show.
 */
export const getInitials = (name?: string | null): string => {
    if (!name) return '';

    return name
        .split(/\s+/)
        .map(word => Array.from(word)[0] ?? '')
        .filter(isLetterOrDigit)
        .slice(0, 2)
        .join('')
        .toLocaleUpperCase();
};
