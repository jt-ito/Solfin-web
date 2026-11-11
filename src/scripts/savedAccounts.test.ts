import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetActiveUser, getSavedAccounts, removeAccount, saveAccount, setActiveUser } from './savedAccounts';

const account = (userId: string, serverId = 's1') => ({ serverId, userId, name: `user-${userId}`, accessToken: `token-${userId}` });

describe('savedAccounts', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => {
                store.set(key, value);
            },
            clear: () => store.clear()
        });
    });

    it('saves accounts and replaces an existing one instead of duplicating it', () => {
        saveAccount(account('a'));
        saveAccount(account('b'));
        saveAccount({ ...account('a'), accessToken: 'newer' });

        const saved = getSavedAccounts();
        expect(saved).toHaveLength(2);
        expect(saved.find(a => a.userId === 'a')?.accessToken).toBe('newer');
    });

    it('lists only the accounts of the asked server', () => {
        saveAccount(account('a', 's1'));
        saveAccount(account('b', 's2'));

        expect(getSavedAccounts('s2').map(a => a.userId)).toEqual([ 'b' ]);
    });

    it('removes one account', () => {
        saveAccount(account('a'));
        saveAccount(account('b'));
        removeAccount('s1', 'a');

        expect(getSavedAccounts().map(a => a.userId)).toEqual([ 'b' ]);
    });

    it('forgets only the active account when signing out', () => {
        saveAccount(account('a'));
        saveAccount(account('b'));
        setActiveUser('s1', 'a');
        forgetActiveUser('s1');

        expect(getSavedAccounts().map(a => a.userId)).toEqual([ 'b' ]);
    });

    it('ignores damaged storage and entries without a token', () => {
        localStorage.setItem('toridame-saved-accounts', JSON.stringify([ { serverId: 's', userId: 'u', name: 'n', accessToken: '' }, 5 ]));
        expect(getSavedAccounts()).toEqual([]);

        localStorage.setItem('toridame-saved-accounts', '{not json');
        expect(getSavedAccounts()).toEqual([]);
    });
});
