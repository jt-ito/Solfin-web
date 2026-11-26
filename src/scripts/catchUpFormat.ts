/** The pieces of Catch Up that need no server: which titles are left to go through, and what was dismissed. */

/** How many dismissed titles are remembered; the oldest are forgotten first. */
export const MAX_DISMISSED = 2000;

export const addDismissed = (list: string[], id: string): string[] => [ ...list.filter(x => x !== id), id ].slice(-MAX_DISMISSED);

export const removeDismissed = (list: string[], id: string): string[] => list.filter(x => x !== id);

/** The titles that are still to go through, in the order they came. */
export const filterQueue = <T extends { Id?: string | null }>(items: T[], dismissed: string[]): T[] => {
    const skip = new Set(dismissed);
    return items.filter(item => item.Id && !skip.has(item.Id));
};

/** An overview from the server may carry HTML (line breaks from some metadata sources); this shows only the text. */
export const overviewText = (html?: string): string => {
    const withBreaks = (html ?? '').split(/<br ?\/?>/i).join('\n');
    return (new DOMParser().parseFromString(withBreaks, 'text/html').body.textContent ?? '').trim();
};
