/** The signed in user's bookmarks in a video, on its page: tap one to play from there, name it, or remove it. */
import prompt from 'components/prompt/prompt';
import globalize from 'lib/globalize';

import { addBookmark, getBookmarks, removeBookmark, type Bookmark } from './customization';
import { describeBookmark } from './customizationFormat';

import './bookmarksSection.scss';

const PLAYABLE = new Set([ 'Movie', 'Episode', 'Video', 'MusicVideo', 'Recording' ]);

/** Asks for a label and saves it on the bookmark; resolves true when it was saved. */
export const renameBookmark = async (itemId: string, bookmark: Bookmark): Promise<boolean> => {
    let label: string;
    try {
        label = await prompt({
            title: globalize.translate('BookmarkName'),
            label: globalize.translate('BookmarkNameLabel'),
            value: bookmark.Label ?? ''
        });
    } catch {
        // The dialog was cancelled.
        return false;
    }

    await addBookmark(itemId, bookmark.Seconds, label.trim());
    return true;
};

export const renderBookmarks = async (container: HTMLElement, itemId: string, type: string, onPlay: (seconds: number) => void) => {
    container.classList.add('hide');
    container.textContent = '';
    container.dataset.itemId = itemId;
    if (!PLAYABLE.has(type)) return;

    let bookmarks: Bookmark[];
    try {
        bookmarks = await getBookmarks(itemId);
    } catch (err) {
        console.debug('[bookmarks] lookup failed', err);
        return;
    }

    // The page may have moved on to another item while the answer was on its way.
    if (container.dataset.itemId !== itemId || !Array.isArray(bookmarks) || !bookmarks.length) return;

    const title = document.createElement('h2');
    title.className = 'sectionTitle';
    title.textContent = globalize.translate('Bookmarks');
    container.append(title);

    for (const bookmark of bookmarks) {
        const row = document.createElement('div');
        row.className = 'bookmarkRow';

        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'bookmarkPlay';
        play.textContent = describeBookmark(bookmark.Seconds, bookmark.Label, globalize.translate('BookmarkPlayFrom', '{time}'));
        play.addEventListener('click', () => onPlay(bookmark.Seconds));

        const rename = document.createElement('button');
        rename.type = 'button';
        rename.className = 'bookmarkRemove';
        rename.title = globalize.translate('BookmarkName');
        rename.setAttribute('aria-label', globalize.translate('BookmarkName'));
        rename.textContent = '✎';
        rename.addEventListener('click', () => {
            renameBookmark(itemId, bookmark)
                .then(saved => {
                    if (saved) return renderBookmarks(container, itemId, type, onPlay);
                    return undefined;
                })
                .catch(err => console.error('[bookmarks] could not rename', err));
        });

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'bookmarkRemove';
        remove.title = globalize.translate('BookmarkRemove');
        remove.setAttribute('aria-label', globalize.translate('BookmarkRemove'));
        remove.textContent = '✕';
        remove.addEventListener('click', () => {
            removeBookmark(itemId, bookmark.Seconds)
                .then(() => {
                    row.remove();
                    if (!container.querySelector('.bookmarkRow')) container.classList.add('hide');
                })
                .catch(err => console.error('[bookmarks] could not remove', err));
        });

        row.append(play, rename, remove);
        container.append(row);
    }

    container.classList.remove('hide');
};
