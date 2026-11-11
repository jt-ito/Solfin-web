/**
 * Accounts signed in to on this device, so the user can switch between them without typing a password again.
 *
 * Only the sign-in token the server issued is kept (the same thing the app already keeps for the current
 * account), never a password. It stays in this browser's local storage and is never sent anywhere.
 */
const STORAGE_KEY = 'toridame-saved-accounts';

export interface SavedAccount {
    serverId: string
    userId: string
    name: string
    accessToken: string
}

// The account that is signed in right now on each server, so that signing out can forget exactly that one.
const activeUsers = new Map<string, string>();

const isAccount = (value: unknown): value is SavedAccount => {
    const account = value as Partial<SavedAccount> | null;
    return !!account
        && typeof account.serverId === 'string'
        && typeof account.userId === 'string'
        && typeof account.name === 'string'
        && typeof account.accessToken === 'string'
        && account.accessToken.length > 0;
};

const readAll = (): SavedAccount[] => {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed.filter(isAccount) : [];
    } catch {
        return [];
    }
};

const writeAll = (accounts: SavedAccount[]) => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    } catch (err) {
        console.warn('[savedAccounts] could not save', err);
    }
};

export const getSavedAccounts = (serverId?: string): SavedAccount[] => {
    const all = readAll();
    return serverId ? all.filter(account => account.serverId === serverId) : all;
};

export const saveAccount = (account: SavedAccount) => {
    const others = readAll().filter(a => !(a.serverId === account.serverId && a.userId === account.userId));
    writeAll([ ...others, account ]);
};

export const removeAccount = (serverId: string, userId: string) => {
    writeAll(readAll().filter(a => !(a.serverId === serverId && a.userId === userId)));
};

export const setActiveUser = (serverId: string, userId: string) => {
    activeUsers.set(serverId, userId);
};

/** Forgets the account that was signed in on this server; used when the user signs out, as that ends its token. */
export const forgetActiveUser = (serverId: string) => {
    const userId = activeUsers.get(serverId);
    if (userId) removeAccount(serverId, userId);
    activeUsers.delete(serverId);
};
