import escapeHtml from 'escape-html';

import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import Events from 'utils/events';

import { isInactiveKickCommand } from './inactiveKickUtils';

import './inactiveKickScreen.scss';

let activeOverlay: HTMLElement | null = null;
let listenerInitialized = false;
let lastShowAt = 0;

function removeOverlay() {
    activeOverlay?.remove();
    activeOverlay = null;
}

function tryUnlockOrientation() {
    try {
        // eslint-disable-next-line compat/compat
        window.screen?.orientation?.unlock?.();
    } catch {
        // Ignore unsupported orientation unlock
    }
}

function showInactiveKickOverlay(
    durationText: string,
    resumeItem: unknown,
    resumeItemId: string | null | undefined,
    startPositionTicks: number | undefined
) {
    // Prevent duplicate overlay if both DisplayMessage and PendingKick arrive together.
    if (activeOverlay || Date.now() - lastShowAt < 2000) {
        return;
    }

    lastShowAt = Date.now();
    tryUnlockOrientation();
    removeOverlay();

    // Exit the player before showing the inactive prompt screen.
    Promise.resolve(playbackManager.stop()).catch(() => undefined).finally(() => {
        if (window.location.hash.includes('/video')) {
            appRouter.goHome().catch(() => undefined);
        }
    });

    const overlay = document.createElement('div');
    overlay.className = 'inactiveKickScreen';
    overlay.innerHTML = `
        <div class="inactiveKickCard" role="dialog" aria-modal="true" aria-labelledby="inactiveKickMsg">
            <div class="inactiveKickIcon">
                <span class="material-icons pause_circle_outline" aria-hidden="true"></span>
            </div>
            <p id="inactiveKickMsg" class="inactiveKickMessage">You were inactive for ${escapeHtml(durationText)}, continue?</p>
            <div class="inactiveKickActions">
                <button type="button" class="inactiveKickContinueBtn" data-action="continue">Continue</button>
                <button type="button" class="inactiveKickHomeBtn" data-action="home">Return Home</button>
            </div>
        </div>
    `;

    overlay.querySelector('[data-action="continue"]')?.addEventListener('click', async () => {
        removeOverlay();
        try {
            let itemToPlay = resumeItem;
            if (!itemToPlay && resumeItemId) {
                const apiClient = ServerConnections.currentApiClient();
                if (apiClient) {
                    itemToPlay = await apiClient.getItem(apiClient.getCurrentUserId(), resumeItemId);
                }
            }

            if (itemToPlay) {
                await playbackManager.play({
                    items: [itemToPlay],
                    startPositionTicks
                });
                return;
            }
        } catch (err) {
            console.error('[InactiveKick] failed to resume playback', err);
        }

        appRouter.goHome().catch(() => undefined);
    });

    overlay.querySelector('[data-action="home"]')?.addEventListener('click', () => {
        removeOverlay();
        appRouter.goHome().catch(() => undefined);
    });

    document.body.appendChild(overlay);
    activeOverlay = overlay;
    (overlay.querySelector('[data-action="continue"]') as HTMLElement | null)?.focus();
}

export async function checkPendingInactiveKick(): Promise<void> {
    if (activeOverlay) {
        return;
    }

    const apiClient = ServerConnections.currentApiClient();
    if (!apiClient || !apiClient.isLoggedIn()) {
        return;
    }

    try {
        const pending = await apiClient.ajax({
            type: 'GET',
            url: apiClient.getUrl('Sessions/PendingKick'),
            dataType: 'json'
        });

        if (pending && pending.DurationText) {
            showInactiveKickOverlay(
                pending.DurationText,
                null,
                pending.ItemId || null,
                pending.PositionTicks ?? undefined
            );
        }
    } catch {
        // Ignore 204/empty or transient network errors
    }
}

export function initInactiveKickListener(): void {
    if (listenerInitialized) {
        return;
    }

    listenerInitialized = true;

    Events.on(playbackManager, 'playbackstop', () => {
        window.setTimeout(() => {
            checkPendingInactiveKick().catch(() => undefined);
        }, 250);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            checkPendingInactiveKick().catch(() => undefined);
        }
    });
}

export function handleInactiveKickCommand(args: Record<string, string> | null | undefined): boolean {
    if (!isInactiveKickCommand(args)) {
        return false;
    }

    const durationText = args?.Text || 'a while';
    const currentItem = playbackManager.currentItem();
    const currentTimeSeconds = playbackManager.currentTime() || 0;
    const startPositionTicks = currentTimeSeconds > 0 ? Math.floor(currentTimeSeconds * 10000000) : undefined;

    showInactiveKickOverlay(durationText, currentItem, currentItem?.Id, startPositionTicks);
    return true;
}
