import { beforeEach, describe, expect, it, vi } from 'vitest';

import confirm from 'components/confirm/confirm';
import { getCustomization } from './customization';
import { deleteItem } from './deleteHelper';

vi.mock('components/alert', () => ({ default: vi.fn() }));
vi.mock('components/confirm/confirm', () => ({ default: vi.fn() }));
vi.mock('components/router/appRouter', () => ({ appRouter: {} }));
vi.mock('lib/globalize', () => ({ default: { translate: key => key } }));
vi.mock('lib/jellyfin-apiclient', () => ({
    ServerConnections: { getApiClient: () => ({ deleteItem: () => Promise.resolve() }) }
}));
vi.mock('./customization', () => ({ getCustomization: vi.fn() }));

const ask = async (item, archiveOnDelete) => {
    getCustomization.mockResolvedValue({ Features: { archiveOnDelete } });
    confirm.mockResolvedValue();
    await deleteItem({ item });
    return confirm.mock.lastCall[0].text;
};

describe('delete confirmation', () => {
    beforeEach(() => confirm.mockClear());

    it('says a video will be archived only when archiving is on', async () => {
        expect(await ask({ Type: 'Movie' }, true)).toBe('ConfirmArchiveItem');
        expect(await ask({ Type: 'Movie' }, false)).toBe('ConfirmDeleteItemByName');
    });

    it('says deleted for what is already archived and for what cannot be archived', async () => {
        expect(await ask({ Type: 'Movie', IsArchived: true }, true)).toBe('ConfirmDeleteItemByName');
        expect(await ask({ Type: 'Playlist' }, true)).toBe('ConfirmDeletePlaylist');
    });
});
