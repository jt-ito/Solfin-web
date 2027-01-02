import escapeHtml from 'escape-html';

import dialogHelper from 'components/dialogHelper/dialogHelper';
import { playbackManager } from 'components/playback/playbackmanager';
import toast from 'components/toast/toast';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import Events from 'utils/events';
import {
    formatQueueItemSubtitle,
    formatQueueItemTitle,
    getMovableTargetIndex
} from './playerQueueUtils';

import './playerQueueDialog.scss';

function getItemThumbnailUrl(item) {
    if (!item?.Id) {
        return null;
    }

    const apiClient = ServerConnections.getApiClient(item.ServerId) || ServerConnections.currentApiClient();
    if (!apiClient) {
        return null;
    }

    let imageId = null;
    if (item.ImageTags?.Primary) {
        imageId = item.Id;
    } else if (item.SeriesPrimaryImageTag && item.SeriesId) {
        imageId = item.SeriesId;
    } else if (item.AlbumPrimaryImageTag && item.AlbumId) {
        imageId = item.AlbumId;
    }

    const tag = item.ImageTags?.Primary || item.SeriesPrimaryImageTag || item.AlbumPrimaryImageTag;

    if (!imageId || !tag) {
        return null;
    }

    return apiClient.getScaledImageUrl(imageId, {
        type: 'Primary',
        maxWidth: 160,
        quality: 90,
        tag
    });
}

export async function showPlayerQueueDialog(player) {
    const dlg = dialogHelper.createDialog({
        removeOnClose: true,
        size: 'small',
        autoFocus: false
    });

    dlg.classList.add('playerQueueDialog');

    let isAddMode = false;
    let isSelectMode = false;
    let playlist = [];
    let currentPlaylistItemId = null;
    const selectedIds = new Set();
    let searchResults = [];
    let searchDebounceTimer = null;
    let dragSourceId = null;

    dlg.innerHTML = `
        <div class="pq-header">
            <div class="pq-titleWrap">
                <span class="material-icons pq-titleIcon queue_music" aria-hidden="true"></span>
                <h2 class="pq-title">Play Queue</h2>
                <span class="pq-countBadge" data-role="count">0</span>
            </div>
            <div class="pq-headerActions">
                <button type="button" class="pq-pillBtn" data-action="toggle-add">
                    <span class="material-icons add" style="font-size:1rem;" aria-hidden="true"></span>
                    <span>Add</span>
                </button>
                <button type="button" class="pq-pillBtn" data-action="toggle-select">Select</button>
                <button type="button" class="pq-pillBtn" data-action="clear-upcoming" title="Clear upcoming items">Clear</button>
                <button type="button" class="pq-iconBtn" data-action="close" aria-label="Close">
                    <span class="material-icons close" aria-hidden="true"></span>
                </button>
            </div>
        </div>
        <div class="pq-bulkBar hide" data-role="bulk-bar">
            <div class="pq-bulkGroup">
                <button type="button" class="pq-pillBtn" data-action="select-all">Select All</button>
                <button type="button" class="pq-pillBtn" data-action="deselect-all">None</button>
            </div>
            <button type="button" class="pq-pillBtn pq-pillBtn-danger" data-action="remove-selected" disabled>
                Remove (<span data-role="selected-count">0</span>)
            </button>
        </div>
        <div class="pq-searchBar hide" data-role="search-bar">
            <input type="search" class="pq-searchInput" data-role="search-input" placeholder="Search movies, episodes, music to add..." />
        </div>
        <div class="pq-body" data-role="body"></div>
    `;

    const countEl = dlg.querySelector('[data-role="count"]');
    const bulkBarEl = dlg.querySelector('[data-role="bulk-bar"]');
    const selectedCountEl = dlg.querySelector('[data-role="selected-count"]');
    const removeSelectedBtn = dlg.querySelector('[data-action="remove-selected"]');
    const toggleAddBtn = dlg.querySelector('[data-action="toggle-add"]');
    const toggleSelectBtn = dlg.querySelector('[data-action="toggle-select"]');
    const clearUpcomingBtn = dlg.querySelector('[data-action="clear-upcoming"]');
    const searchBarEl = dlg.querySelector('[data-role="search-bar"]');
    const searchInputEl = dlg.querySelector('[data-role="search-input"]');
    const bodyEl = dlg.querySelector('[data-role="body"]');

    function syncBulkBar() {
        selectedCountEl.textContent = String(selectedIds.size);
        removeSelectedBtn.disabled = selectedIds.size === 0;
        bulkBarEl.classList.toggle('hide', isAddMode || !isSelectMode);
        toggleSelectBtn.classList.toggle('is-active', isSelectMode && !isAddMode);
        toggleSelectBtn.classList.toggle('hide', isAddMode);
        clearUpcomingBtn.classList.toggle('hide', isAddMode || playlist.length <= 1);
        toggleAddBtn.classList.toggle('is-active', isAddMode);
        searchBarEl.classList.toggle('hide', !isAddMode);
    }

    function renderQueueList() {
        countEl.textContent = String(playlist.length);
        syncBulkBar();

        if (!playlist.length) {
            bodyEl.innerHTML = '<div class="pq-empty">Your queue is empty. Click <strong>Add</strong> to queue items.</div>';
            return;
        }

        const rowsHtml = playlist.map((item, idx) => {
            const pid = item.PlaylistItemId;
            const isCurrent = pid === currentPlaylistItemId;
            const isSelected = selectedIds.has(pid);
            const thumbUrl = getItemThumbnailUrl(item);
            const isSquare = item.Type === 'Audio' || item.Type === 'MusicAlbum';
            const title = formatQueueItemTitle(item);
            const subtitle = formatQueueItemSubtitle(item);

            const checkedAttr = isSelected ? 'checked' : '';
            const leadingHtml = isSelectMode ?
                `<input type="checkbox" class="pq-checkbox" data-action="select-item" data-pid="${escapeHtml(pid)}" ${checkedAttr} />` :
                '<span class="pq-dragHandle material-icons drag_indicator" aria-hidden="true"></span>';

            const fallbackIcon = isSquare ? 'audiotrack' : 'movie';
            const thumbHtml = thumbUrl ?
                `<img src="${escapeHtml(thumbUrl)}" alt="" loading="lazy" />` :
                `<span class="material-icons ${fallbackIcon}" aria-hidden="true"></span>`;

            let subPrefix = '';
            if (isCurrent) {
                subPrefix = subtitle ? 'Now Playing • ' : 'Now Playing';
            }

            const upDisabledAttr = idx === 0 ? 'disabled' : '';
            const downDisabledAttr = idx === playlist.length - 1 ? 'disabled' : '';
            const actionsHtml = isSelectMode ?
                '' :
                `
                    <div class="pq-itemActions">
                        <button type="button" class="pq-iconBtn" data-action="move-up" data-pid="${escapeHtml(pid)}" title="Move up" ${upDisabledAttr}>
                            <span class="material-icons arrow_upward" style="font-size:1.05rem;" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="pq-iconBtn" data-action="move-down" data-pid="${escapeHtml(pid)}" title="Move down" ${downDisabledAttr}>
                            <span class="material-icons arrow_downward" style="font-size:1.05rem;" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="pq-iconBtn" data-action="remove-one" data-pid="${escapeHtml(pid)}" title="Remove from queue">
                            <span class="material-icons close" style="font-size:1.05rem;" aria-hidden="true"></span>
                        </button>
                    </div>
                `;

            return `
                <div class="pq-item${isCurrent ? ' is-current' : ''}${isSelected ? ' is-selected' : ''}"
                     data-pid="${escapeHtml(pid)}"
                     data-index="${idx}"
                     draggable="${!isSelectMode}">
                    ${leadingHtml}
                    <div class="pq-thumb${isSquare ? ' is-square' : ''}">${thumbHtml}</div>
                    <div class="pq-meta">
                        <div class="pq-itemTitle">${escapeHtml(title)}</div>
                        <div class="pq-itemSub">${subPrefix}${escapeHtml(subtitle)}</div>
                    </div>
                    ${actionsHtml}
                </div>
            `;
        }).join('');

        bodyEl.innerHTML = `<div class="pq-list">${rowsHtml}</div>`;
    }

    function renderAddResults(label) {
        syncBulkBar();

        if (!searchResults.length) {
            bodyEl.innerHTML = '<div class="pq-empty">No matching items found.</div>';
            return;
        }

        const rowsHtml = searchResults.map((item) => {
            const thumbUrl = getItemThumbnailUrl(item);
            const isSquare = item.Type === 'Audio' || item.Type === 'MusicAlbum';
            const title = formatQueueItemTitle(item);
            const subtitle = formatQueueItemSubtitle(item);

            const fallbackIcon = isSquare ? 'audiotrack' : 'movie';
            const thumbHtml = thumbUrl ?
                `<img src="${escapeHtml(thumbUrl)}" alt="" loading="lazy" />` :
                `<span class="material-icons ${fallbackIcon}" aria-hidden="true"></span>`;

            return `
                <div class="pq-item" data-add-id="${escapeHtml(item.Id)}">
                    <div class="pq-thumb${isSquare ? ' is-square' : ''}">${thumbHtml}</div>
                    <div class="pq-meta">
                        <div class="pq-itemTitle">${escapeHtml(title)}</div>
                        <div class="pq-itemSub">${escapeHtml(subtitle)}</div>
                    </div>
                    <div class="pq-itemActions">
                        <button type="button" class="pq-pillBtn" data-action="queue-next" data-item-id="${escapeHtml(item.Id)}" title="Play Next">Next</button>
                        <button type="button" class="pq-pillBtn pq-pillBtn-primary" data-action="queue-end" data-item-id="${escapeHtml(item.Id)}" title="Add to Queue">+ Queue</button>
                    </div>
                </div>
            `;
        }).join('');

        bodyEl.innerHTML = `<div class="pq-sectionLabel">${escapeHtml(label)}</div><div class="pq-list">${rowsHtml}</div>`;
    }

    async function refreshQueue() {
        const items = await playbackManager.getPlaylist(player);
        playlist = Array.isArray(items) ? items : [];
        currentPlaylistItemId = playbackManager.getCurrentPlaylistItemId(player);

        // Drop any selected IDs that are no longer in the queue
        const validIds = new Set(playlist.map((i) => i.PlaylistItemId));
        for (const id of [...selectedIds]) {
            if (!validIds.has(id)) {
                selectedIds.delete(id);
            }
        }

        if (!isAddMode) {
            renderQueueList();
        } else {
            countEl.textContent = String(playlist.length);
        }
    }

    async function loadSuggestionsOrSearch(term) {
        const apiClient = ServerConnections.currentApiClient();
        if (!apiClient) {
            return;
        }

        const userId = apiClient.getCurrentUserId();
        const trimmed = (term || '').trim();

        if (!trimmed) {
            const res = await apiClient.getItems(userId, {
                IncludeItemTypes: 'Movie,Episode,Audio,MusicVideo',
                Recursive: true,
                SortBy: 'DateCreated',
                SortOrder: 'Descending',
                Limit: 25,
                Fields: 'PrimaryImageAspectRatio'
            });
            searchResults = res?.Items || [];
            renderAddResults('Recently Added');
            return;
        }

        const res = await apiClient.getItems(userId, {
            SearchTerm: trimmed,
            IncludeItemTypes: 'Movie,Episode,Audio,MusicVideo',
            Recursive: true,
            Limit: 25,
            Fields: 'PrimaryImageAspectRatio'
        });
        searchResults = res?.Items || [];
        renderAddResults(`Results for "${trimmed}"`);
    }

    dlg.addEventListener('click', async (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
            const action = actionBtn.dataset.action;

            if (action === 'close') {
                dialogHelper.close(dlg);
                return;
            }

            if (action === 'toggle-add') {
                isAddMode = !isAddMode;
                if (isAddMode) {
                    isSelectMode = false;
                    selectedIds.clear();
                    await loadSuggestionsOrSearch(searchInputEl.value);
                    searchInputEl.focus();
                } else {
                    renderQueueList();
                }
                return;
            }

            if (action === 'toggle-select') {
                isSelectMode = !isSelectMode;
                if (!isSelectMode) {
                    selectedIds.clear();
                }
                renderQueueList();
                return;
            }

            if (action === 'select-all') {
                for (const item of playlist) {
                    selectedIds.add(item.PlaylistItemId);
                }
                renderQueueList();
                return;
            }

            if (action === 'deselect-all') {
                selectedIds.clear();
                renderQueueList();
                return;
            }

            if (action === 'remove-selected') {
                const ids = [...selectedIds];
                if (ids.length) {
                    await playbackManager.removeFromPlaylist(ids, player);
                    selectedIds.clear();
                    isSelectMode = false;
                    await refreshQueue();
                }
                return;
            }

            if (action === 'clear-upcoming') {
                const idsToRemove = playlist
                    .filter((item) => item.PlaylistItemId !== currentPlaylistItemId)
                    .map((item) => item.PlaylistItemId);
                if (idsToRemove.length) {
                    await playbackManager.removeFromPlaylist(idsToRemove, player);
                    await refreshQueue();
                    toast('Cleared upcoming items from queue');
                }
                return;
            }

            if (action === 'remove-one') {
                const pid = actionBtn.dataset.pid;
                if (pid) {
                    await playbackManager.removeFromPlaylist([pid], player);
                    await refreshQueue();
                }
                return;
            }

            if (action === 'move-up' || action === 'move-down') {
                const pid = actionBtn.dataset.pid;
                const currentIndex = playlist.findIndex((i) => i.PlaylistItemId === pid);
                const targetIndex = getMovableTargetIndex(currentIndex, action === 'move-up' ? -1 : 1, playlist.length);
                if (targetIndex != null) {
                    await playbackManager.movePlaylistItem(pid, targetIndex, player);
                    await refreshQueue();
                }
                return;
            }

            if (action === 'select-item') {
                const pid = actionBtn.dataset.pid;
                if (pid) {
                    if (actionBtn.checked) {
                        selectedIds.add(pid);
                    } else {
                        selectedIds.delete(pid);
                    }
                    syncBulkBar();
                    actionBtn.closest('.pq-item')?.classList.toggle('is-selected', actionBtn.checked);
                }
                return;
            }

            if (action === 'queue-next' || action === 'queue-end') {
                const itemId = actionBtn.dataset.itemId;
                const found = searchResults.find((i) => i.Id === itemId);
                if (found) {
                    if (action === 'queue-next') {
                        await playbackManager.queueNext({ items: [found] }, player);
                        toast(`Playing next: ${found.Name}`);
                    } else {
                        await playbackManager.queue({ items: [found] }, player);
                        toast(`Added to queue: ${found.Name}`);
                    }
                    await refreshQueue();
                }
                return;
            }
        }

        const row = e.target.closest('.pq-item[data-pid]');
        if (row && !isAddMode) {
            const pid = row.dataset.pid;
            if (isSelectMode) {
                if (selectedIds.has(pid)) {
                    selectedIds.delete(pid);
                } else {
                    selectedIds.add(pid);
                }
                renderQueueList();
            } else if (pid && pid !== currentPlaylistItemId) {
                await playbackManager.setCurrentPlaylistItem(pid, player);
                await refreshQueue();
            }
        }
    });

    searchInputEl.addEventListener('input', () => {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            loadSuggestionsOrSearch(searchInputEl.value).catch((err) => {
                console.error('[PlayerQueueDialog] search failed', err);
            });
        }, 250);
    });

    bodyEl.addEventListener('dragstart', (e) => {
        const row = e.target.closest('.pq-item[data-pid]');
        if (!row || isSelectMode || isAddMode) {
            return;
        }
        dragSourceId = row.dataset.pid;
        row.classList.add('is-dragging');
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', dragSourceId);
        }
    });

    bodyEl.addEventListener('dragover', (e) => {
        if (!dragSourceId) {
            return;
        }
        const row = e.target.closest('.pq-item[data-pid]');
        if (!row || row.dataset.pid === dragSourceId) {
            return;
        }
        e.preventDefault();
        bodyEl.querySelectorAll('.pq-item.is-dragOver').forEach((el) => {
            el.classList.remove('is-dragOver');
        });
        row.classList.add('is-dragOver');
    });

    bodyEl.addEventListener('drop', async (e) => {
        if (!dragSourceId) {
            return;
        }
        e.preventDefault();
        const row = e.target.closest('.pq-item[data-pid]');
        const targetIndex = row ? Number(row.dataset.index) : -1;
        const sourceId = dragSourceId;
        dragSourceId = null;
        bodyEl.querySelectorAll('.pq-item.is-dragOver, .pq-item.is-dragging').forEach((el) => {
            el.classList.remove('is-dragOver', 'is-dragging');
        });
        if (targetIndex >= 0) {
            await playbackManager.movePlaylistItem(sourceId, targetIndex, player);
            await refreshQueue();
        }
    });

    bodyEl.addEventListener('dragend', () => {
        dragSourceId = null;
        bodyEl.querySelectorAll('.pq-item.is-dragOver, .pq-item.is-dragging').forEach((el) => {
            el.classList.remove('is-dragOver', 'is-dragging');
        });
    });

    const onQueueChanged = () => {
        refreshQueue().catch((err) => console.error('[PlayerQueueDialog] refresh failed', err));
    };

    Events.on(playbackManager, 'playlistchange', onQueueChanged);
    Events.on(playbackManager, 'playbackstart', onQueueChanged);

    dlg.addEventListener('close', () => {
        clearTimeout(searchDebounceTimer);
        Events.off(playbackManager, 'playlistchange', onQueueChanged);
        Events.off(playbackManager, 'playbackstart', onQueueChanged);
    });

    await refreshQueue();
    return dialogHelper.open(dlg);
}
