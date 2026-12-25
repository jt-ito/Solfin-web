import { describe, expect, it } from 'vitest';

import PlayQueueManager from './playqueuemanager';

describe('PlayQueueManager', () => {
    it('plays an item that is in the playlist twice only twice', () => {
        const queue = new PlayQueueManager();
        queue.setPlaylist([
            { Id: 'a', PlaylistItemId: '1' },
            { Id: 'b', PlaylistItemId: '2' },
            { Id: 'b', PlaylistItemId: '2' },
            { Id: 'c', PlaylistItemId: '3' }
        ]);
        queue.setPlaylistIndex(0);

        const played = ['a'];
        for (let next = queue.getNextItemInfo(); next && played.length < 10; next = queue.getNextItemInfo()) {
            played.push(next.item.Id);
            queue.setPlaylistState(next.item.PlaylistItemId);
        }

        expect(played).toEqual(['a', 'b', 'b', 'c']);
    });

    it('keeps ids unique when an item is queued again', () => {
        const queue = new PlayQueueManager();
        queue.setPlaylist([{ Id: 'a', PlaylistItemId: '1' }]);
        queue.queue([{ Id: 'a', PlaylistItemId: '1' }]);
        queue.queueNext([{ Id: 'a', PlaylistItemId: '1' }]);

        expect(new Set(queue.getPlaylist().map(item => item.PlaylistItemId)).size).toBe(3);
    });
});
