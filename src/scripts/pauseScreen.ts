/**
 * A paused video shows the title and synopsis at the side of the picture, when an administrator has switched it on.
 * It never takes clicks, so the player's controls keep working, and goes away when playback goes on.
 */
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { getCustomization } from './customization';

import './pauseScreen.scss';

const DELAY_MS = 5000;
let timer: ReturnType<typeof setTimeout> | undefined;
let overlay: HTMLElement | undefined;

export const hidePauseScreen = () => {
    clearTimeout(timer);
    timer = undefined;
    overlay?.remove();
    overlay = undefined;
};

const show = (item: BaseItemDto) => {
    hidePauseScreen();

    const client = ServerConnections.getApiClient(item.ServerId ?? '') ?? ServerConnections.currentApiClient();
    const posterId = item.Type === 'Episode' ? (item.SeriesId ?? item.Id) : item.Id;

    overlay = document.createElement('div');
    overlay.className = 'pauseScreen';

    if (client && posterId) {
        const img = document.createElement('img');
        img.className = 'pauseScreenPoster';
        img.alt = '';
        img.src = client.getScaledImageUrl(posterId, { type: 'Primary', maxHeight: 400 });
        img.addEventListener('error', () => img.remove(), { once: true });
        overlay.append(img);
    }

    const text = document.createElement('div');
    text.className = 'pauseScreenText';

    // Everything is set as text, never as markup.
    const title = document.createElement('div');
    title.className = 'pauseScreenTitle';
    title.textContent = item.SeriesName ?? item.Name ?? '';
    text.append(title);

    const subtitle = [
        item.Type === 'Episode' && item.ParentIndexNumber != null && item.IndexNumber != null ?
            `S${item.ParentIndexNumber} E${item.IndexNumber}` :
            undefined,
        item.Type === 'Episode' ? item.Name : undefined,
        item.ProductionYear
    ].filter(Boolean).join(' · ');
    if (subtitle) {
        const sub = document.createElement('div');
        sub.className = 'pauseScreenSubtitle';
        sub.textContent = subtitle;
        text.append(sub);
    }

    if (item.Overview) {
        const overview = document.createElement('p');
        overview.className = 'pauseScreenOverview';
        overview.textContent = item.Overview;
        text.append(overview);
    }

    const hint = document.createElement('div');
    hint.className = 'pauseScreenSubtitle';
    hint.textContent = globalize.translate('PauseScreenHint');
    text.append(hint);

    overlay.append(text);
    document.body.append(overlay);
};

/** Call when the pause state changes; shows the overlay a few seconds after pausing and hides it when playing. */
export const updatePauseScreen = (paused: boolean, item: BaseItemDto | undefined) => {
    hidePauseScreen();
    if (!paused || !item) return;

    getCustomization()
        .then(customization => {
            if (!customization.PauseScreenEnabled) return;

            timer = setTimeout(() => show(item), DELAY_MS);
        })
        .catch(err => console.debug('[pauseScreen]', err));
};
