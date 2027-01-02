interface LocationLike {
    key?: string
    pathname: string
    search?: string
}

interface HistoryEntry {
    key: string
    fullPath: string
    isHome: boolean
}

const normalizePath = (pathname: string) => pathname.replace(/^!/, '');

export const isHomePath = (pathname: string) => normalizePath(pathname).toLowerCase() === '/home';

const toEntry = (location: LocationLike): HistoryEntry => ({
    key: location.key || '',
    fullPath: normalizePath(location.pathname) + (location.search || ''),
    isHome: isHomePath(location.pathname)
});

/**
 * Tracks how many back navigations separate the current route from the home page.
 */
export class HomeNavigationTracker {
    private stack: HistoryEntry[];
    private index: number;

    constructor(initialLocation: LocationLike) {
        this.stack = [ toEntry(initialLocation) ];
        this.index = 0;
    }

    record(location: LocationLike, action: string = 'PUSH') {
        const next = toEntry(location);
        const current = this.stack[this.index];

        if (current && current.key === next.key && current.fullPath === next.fullPath) {
            return;
        }

        if (action === 'REPLACE') {
            this.stack[this.index] = next;
        } else if (action === 'POP') {
            this.goBackTo(next);
        } else {
            this.stack = this.stack.slice(0, this.index + 1);
            this.stack.push(next);
            this.index = this.stack.length - 1;
        }
    }

    private goBackTo(next: HistoryEntry) {
        const found = next.key ? this.stack.map(entry => entry.key).lastIndexOf(next.key) : -1;

        if (found >= 0) {
            this.index = found;
            this.stack[found] = next;
        } else {
            this.stack = [ next ];
            this.index = 0;
        }
    }

    stepsFromHome(): number {
        const current = this.stack[this.index];
        if (!current || current.isHome) {
            return 0;
        }

        for (let i = this.index - 1; i >= 0; i--) {
            if (this.stack[i].isHome) {
                return this.index - i;
            }
        }

        return this.index + 1;
    }
}
