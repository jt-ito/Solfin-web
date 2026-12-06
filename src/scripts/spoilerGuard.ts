/**
 * Spoiler guard: unwatched episodes get a blurred picture and synopsis until the viewer reveals them
 * (hover with a mouse, tap on a touch screen). It is a per-user display setting and off by default.
 */
import * as userSettings from 'scripts/settings/userSettings';
import Events from 'utils/events';

import { isOwnPicture, isSpoilerGuarded } from './spoilerGuardFormat';

import './spoilerGuard.scss';

type GuardableItem = Parameters<typeof isSpoilerGuarded>[0];

/**
 * Whether the item is one the guard covers when it is on. Whether it is on is the class on the body (see below), not asked here:
 * a page drawn before the account's preferences arrived is covered as soon as they have.
 */
export const shouldGuardSpoilers = (item: GuardableItem): boolean => isSpoilerGuarded(item, true);

const syncSpoilerGuard = () => document.body.classList.toggle('spoilerGuardOn', Boolean(userSettings.spoilerGuard()));
syncSpoilerGuard();
Events.on(userSettings.currentSettings, 'displayPrefsLoaded', syncSpoilerGuard);
Events.on(userSettings.currentSettings, 'change', (_event: unknown, name?: string) => {
    if (!name || name === 'spoilerGuard') syncSpoilerGuard();
});

/** Adds the guard class to a list of css classes when the item needs it. */
export const withSpoilerClass = (item: GuardableItem, classes: string): string =>
    shouldGuardSpoilers(item) ? `${classes} spoilerGuarded` : classes;

/** The class for a picture the guard leaves alone, because it is not the item's own. */
export const pictureClass = (item: { Id?: string | null }, imgUrl: string | null | undefined): string =>
    isOwnPicture(item.Id, imgUrl) ? '' : ' spoilerSafeImage';

const COVERED = '.listItem-overview, .listItem-bottomoverview, .itemDetailPage .overview, .itemDetailPage .detailImageContainer';

let installed = false;

/** A tap on a covered picture or synopsis reveals it instead of doing what a tap normally does. */
export const installSpoilerReveal = () => {
    if (installed) return;
    installed = true;

    document.addEventListener('click', event => {
        if (!document.body.classList.contains('spoilerGuardOn')) return;

        const target = event.target as Element | null;
        const covered = target?.closest(COVERED);
        const guarded = covered?.closest('.spoilerGuarded:not(.spoilerRevealed), .spoilerGuardedPage:not(.spoilerRevealed)');
        if (!guarded || covered?.querySelector('.spoilerSafeImage')) return;

        guarded.classList.add('spoilerRevealed');
        event.preventDefault();
        event.stopPropagation();
    }, true);
};
