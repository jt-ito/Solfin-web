/**
 * Tells people about maintenance: a small notice with a live countdown (on the sign in page too), a reminder when
 * playback starts shortly before or during it, and, when users are locked out, a screen in place of the app.
 */
import toast from 'components/toast/toast';
import { playbackManager } from 'components/playback/playbackmanager';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import Dashboard from 'utils/dashboard';
import Events from 'utils/events';

import {
    PLAYBACK_REMINDER_MS,
    fetchMaintenanceStatus,
    formatRemaining,
    getRelevantStatus,
    type MaintenanceStatus
} from './maintenance';

import './maintenanceBanner.scss';

const POLL_MS = 30_000;
const MIN_REPOLL_MS = 3_000;

let status: MaintenanceStatus | undefined;
let lastPolled = 0;
let signedInAsAdmin: boolean | undefined;
let dismissedKey: string | undefined;
let remindedKey: string | undefined;
let banner: HTMLElement | undefined;
let overlay: HTMLElement | undefined;
let started = false;
let lockScreenShown = false;

const t = (key: string, ...args: string[]) => globalize.translate(key, ...args);

const getServerAddress = (): string | undefined => {
    const client = ServerConnections.currentApiClient() ?? ServerConnections.getApiClients()[0];
    return client?.serverAddress();
};

const poll = async () => {
    const address = getServerAddress();
    if (!address) return;

    lastPolled = Date.now();
    status = await fetchMaintenanceStatus(address);
    render();
};

/**
 * One line about the maintenance, for the notice and for the reminder.
 * On the screen that replaces the app the title already says what is going on, so the line leaves that out.
 */
const describe = (kind: 'active' | 'upcoming', targetMs: number | undefined, now: number, onLockScreen = false): string => {
    const parts: string[] = [];
    const message = status?.Message;

    if (kind === 'upcoming') {
        parts.push(t('MaintenanceStartsIn', formatRemaining((targetMs ?? now) - now)));
    } else {
        if (!onLockScreen) parts.push(t('MaintenanceInProgress'));
        if (targetMs !== undefined) {
            const back = t('MaintenanceBackIn', formatRemaining(targetMs - now));
            parts.push(onLockScreen ? back.charAt(0).toUpperCase() + back.slice(1) : back);
        }
    }

    if (message) parts.push(message);
    if (status?.LocksOutUsers) {
        parts.push(t(signedInAsAdmin !== undefined || onLockScreen ? 'MaintenanceAdminsStillIn' : 'MaintenanceAdminsOnly'));
    }

    return parts.join(onLockScreen ? '\n' : ' \u00b7 ');
};

const ensureBanner = () => {
    if (banner) return banner;

    banner = document.createElement('div');
    banner.className = 'maintenanceBanner hide';
    banner.setAttribute('role', 'status');

    const text = document.createElement('span');
    text.className = 'maintenanceBannerText';

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'maintenanceBannerClose';
    close.textContent = '×';
    close.title = t('ButtonClose');
    close.addEventListener('click', () => {
        const relevant = getRelevantStatus(status, Date.now());
        dismissedKey = relevant ? `${relevant.kind}-${relevant.targetMs ?? ''}` : undefined;
        render();
    });

    banner.append(text, close);
    document.body.append(banner);
    return banner;
};

const ensureOverlay = () => {
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.className = 'maintenanceOverlay hide';

    const card = document.createElement('div');
    card.className = 'maintenanceOverlayCard';

    const title = document.createElement('h2');
    title.textContent = t('MaintenanceInProgress');

    const body = document.createElement('p');
    body.className = 'maintenanceOverlayText';

    const signOut = document.createElement('button');
    signOut.type = 'button';
    signOut.className = 'emby-button raised maintenanceOverlaySignOut';
    signOut.textContent = t('ButtonSignOut');
    signOut.addEventListener('click', () => Dashboard.logout());

    card.append(title, body, signOut);
    overlay.append(card);
    document.body.append(overlay);
    return overlay;
};

type Relevant = ReturnType<typeof getRelevantStatus>;

/** Sets the text of an element, only when it changed, so the countdown does not make the page work every second. */
const setText = (element: Element | null, text: string) => {
    if (element && element.textContent !== text) element.textContent = text;
};

const renderBanner = (relevant: Relevant, show: boolean, now: number) => {
    const element = ensureBanner();
    element.classList.toggle('hide', !show);
    element.classList.toggle('maintenanceBanner-active', relevant?.kind === 'active');

    if (show && relevant) {
        setText(element.querySelector('.maintenanceBannerText'), describe(relevant.kind, relevant.targetMs, now));
    }
};

const renderLockScreen = (relevant: Relevant, locked: boolean, now: number) => {
    const element = ensureOverlay();
    element.classList.toggle('hide', !locked);

    // A remote or keyboard has to land on the button, or Enter would act on the app underneath.
    if (locked && !lockScreenShown) {
        element.querySelector<HTMLElement>('.maintenanceOverlaySignOut')?.focus();
    }

    lockScreenShown = locked;

    if (locked && relevant) {
        setText(element.querySelector('.maintenanceOverlayText'), describe('active', relevant.targetMs, now, true));
    }
};

const render = () => {
    const now = Date.now();
    const relevant = getRelevantStatus(status, now);
    const key = relevant ? `${relevant.kind}-${relevant.targetMs ?? ''}` : undefined;

    // The end has passed but the server has not said so yet: ask again rather than show a zero.
    if (relevant?.kind === 'active' && relevant.targetMs !== undefined && relevant.targetMs <= now && now - lastPolled > MIN_REPOLL_MS) {
        poll().catch(err => console.debug('[maintenance] poll failed', err));
    }

    // A signed in user who is locked out sees a screen in place of the app, and that says it all.
    const locked = relevant?.kind === 'active' && !!status?.LocksOutUsers && signedInAsAdmin === false;

    renderBanner(relevant, !!relevant && key !== dismissedKey && !locked, now);
    renderLockScreen(relevant, locked, now);
};

const onPlaybackStart = () => {
    const now = Date.now();
    const relevant = getRelevantStatus(status, now, PLAYBACK_REMINDER_MS);
    if (!relevant) return;

    // Once for each maintenance, not for every item that plays.
    const key = `${relevant.kind}-${relevant.targetMs ?? ''}`;
    if (key === remindedKey) return;
    remindedKey = key;

    toast(describe(relevant.kind, relevant.targetMs, now));
};

/**
 * Starts watching for maintenance. Call once, after the connections to the server exist.
 */
export const startMaintenanceBanner = () => {
    if (started) return;
    started = true;

    Events.on(ServerConnections, 'localusersignedin', (_e: unknown, user: { Policy?: { IsAdministrator?: boolean } }) => {
        signedInAsAdmin = !!user?.Policy?.IsAdministrator;
        poll().catch(err => console.debug('[maintenance] poll failed', err));
    });
    Events.on(ServerConnections, 'localusersignedout', () => {
        signedInAsAdmin = undefined;
        render();
    });
    Events.on(playbackManager, 'playbackstart', onPlaybackStart);

    poll().catch(err => console.debug('[maintenance] poll failed', err));
    setInterval(() => {
        poll().catch(err => console.debug('[maintenance] poll failed', err));
    }, POLL_MS);
    // Redraws every second so the countdown moves between polls.
    setInterval(render, 1000);
};
