import React, { FC, useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { playbackManager } from 'components/playback/playbackmanager';
import LinkButton from 'elements/emby-button/LinkButton';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { renameBookmark } from 'scripts/bookmarksSection';
import { getAllBookmarks, removeBookmark, type Bookmark } from 'scripts/customization';
import { describeBookmark, formatBookmarkTime } from 'scripts/customizationFormat';

import 'scripts/bookmarksSection.scss';

const TICKS_PER_SECOND = 10_000_000;

interface ItemGroup {
    itemId: string
    title: string
    bookmarks: Bookmark[]
}

const groupByItem = (bookmarks: Bookmark[]): ItemGroup[] => {
    const groups = new Map<string, ItemGroup>();
    for (const bookmark of bookmarks) {
        if (!bookmark.ItemId) continue;

        let group = groups.get(bookmark.ItemId);
        if (!group) {
            group = {
                itemId: bookmark.ItemId,
                title: [ bookmark.SeriesName, bookmark.ItemName ].filter(Boolean).join(' - '),
                bookmarks: []
            };
            groups.set(bookmark.ItemId, group);
        }
        group.bookmarks.push(bookmark);
    }

    return [ ...groups.values() ];
};

const BookmarksPage: FC = () => {
    const [ bookmarks, setBookmarks ] = useState<Bookmark[]>();

    const load = useCallback(() => {
        getAllBookmarks()
            .then(result => setBookmarks(Array.isArray(result) ? result : []))
            .catch(err => {
                console.error('[bookmarks] could not load', err);
                setBookmarks([]);
            });
    }, []);

    useEffect(load, [ load ]);

    const onPlay = useCallback((itemId: string, seconds: number) => {
        const serverId = ServerConnections.currentApiClient()?.serverId();
        void playbackManager.play({ ids: [ itemId ], serverId, startPositionTicks: seconds * TICKS_PER_SECOND });
    }, []);

    const onRename = useCallback((itemId: string, bookmark: Bookmark) => {
        renameBookmark(itemId, bookmark)
            .then(saved => {
                if (saved) load();
            })
            .catch(err => console.error('[bookmarks] could not rename', err));
    }, [ load ]);

    const onRemove = useCallback((itemId: string, seconds: number) => {
        removeBookmark(itemId, seconds)
            .then(load)
            .catch(err => console.error('[bookmarks] could not remove', err));
    }, [ load ]);

    if (!bookmarks) return <Loading />;

    const groups = groupByItem(bookmarks);

    return (
        <Page
            id='bookmarksPage'
            title={globalize.translate('Bookmarks')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page bookmarksPage'>
                <h2 className='sectionTitle'>{globalize.translate('Bookmarks')}</h2>

                {groups.length === 0 && (
                    <div className='fieldDescription'>{globalize.translate('BookmarksEmpty')}</div>
                )}

                {groups.map(group => (
                    <div key={group.itemId} className='verticalSection'>
                        <LinkButton href={`#/details?id=${group.itemId}`}>{group.title}</LinkButton>
                        {group.bookmarks.map(bookmark => (
                            <div key={bookmark.Seconds} className='bookmarkRow'>
                                <button
                                    type='button'
                                    className='bookmarkPlay'
                                    // eslint-disable-next-line react/jsx-no-bind
                                    onClick={() => onPlay(group.itemId, bookmark.Seconds)}
                                >
                                    {describeBookmark(bookmark.Seconds, bookmark.Label, globalize.translate('BookmarkPlayFrom', '{time}'))}
                                </button>
                                <button
                                    type='button'
                                    className='bookmarkRemove'
                                    title={globalize.translate('BookmarkName')}
                                    aria-label={globalize.translate('BookmarkName')}
                                    // eslint-disable-next-line react/jsx-no-bind
                                    onClick={() => onRename(group.itemId, bookmark)}
                                >
                                    ✎
                                </button>
                                <button
                                    type='button'
                                    className='bookmarkRemove'
                                    title={globalize.translate('BookmarkRemove')}
                                    aria-label={`${globalize.translate('BookmarkRemove')} ${formatBookmarkTime(bookmark.Seconds)}`}
                                    // eslint-disable-next-line react/jsx-no-bind
                                    onClick={() => onRemove(group.itemId, bookmark.Seconds)}
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </Page>
    );
};

export default BookmarksPage;
