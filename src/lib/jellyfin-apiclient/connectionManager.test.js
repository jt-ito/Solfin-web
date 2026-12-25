import { beforeEach, describe, expect, it, vi } from 'vitest';

const ajax = vi.fn();
vi.mock('utils/fetch', () => ({ ajax: (...args) => ajax(...args) }));
vi.mock('utils/jellyfin-apiclient/createApiClient', () => ({ createApiClient: vi.fn() }));
vi.mock('utils/jellyfin-apiclient/compat', () => ({ toApi: vi.fn(), updateApiClientSdk: vi.fn() }));

import ConnectionManager from './connectionManager';

const connectWithAuthError = async error => {
    ajax.mockImplementation(({ url }) => url.endsWith('/Public') ?
        Promise.resolve({ Id: 'server', Version: '12.4.1', ServerName: 'test' }) :
        Promise.reject(error));

    const server = { Id: 'server', ManualAddress: 'https://server', manualAddressOnly: true, UserId: 'user', AccessToken: 'token' };
    const credentialProvider = {
        credentials: () => ({ Servers: [server] }),
        addOrUpdateServer: vi.fn()
    };
    const manager = new ConnectionManager(credentialProvider, 'app', '1', 'device', 'id', {});
    // Only the outcome of the check matters here, so the client accepts any call
    const apiClient = new Proxy({}, { get: (_, name) => name === 'then' ? undefined : () => Promise.resolve({}) });
    manager._getOrAddApiClient = () => apiClient;
    await manager.connectToServer(server, {});

    return server;
};

describe('ConnectionManager', () => {
    beforeEach(() => {
        ajax.mockReset();
    });

    it.each([[{ status: 503 }], [undefined], [new Error('timeout')]])('keeps the user signed in when the check fails with %o', async error => {
        expect((await connectWithAuthError(error)).AccessToken).toBe('token');
    });

    it('signs the user out when the server refuses the token', async () => {
        expect((await connectWithAuthError({ status: 401 })).AccessToken).toBeNull();
    });
});
