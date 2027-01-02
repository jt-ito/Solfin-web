/**
 * Emoji reactions of a SyncPlay group: a button to send one, the incoming ones floating up, and muting of all of them
 * or of one person's. Muting is only for this viewer. Hands are sent in the skin tone picked in the panel, which is saved
 * with the account; holding one offers the other tones for that one time.
 */
import { EventType } from '../../../constants/eventType';
import globalize from '../../../lib/globalize';
import * as userSettings from '../../../scripts/settings/userSettings';
import Events from '../../../utils/events';

import './reactions.scss';

const HEADER = 'SyncPlayReaction';
// The server refuses anything that is not on its own list, which is this one
const EMOJIS = ['👍', '👎', '👏', '💪', '🖕', '❤️', '🔥', '🎉', '😂', '😭', '😢', '😮', '😱', '🤬', '🥱', '😴'];
const HANDS = ['👍', '👎', '👏', '💪', '🖕'];
// None (yellow), then light to dark
const TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
const TONE_SETTING = 'reactionSkinTone';
const HOLD_MS = 450;
const PANEL_IDLE_MS = 5000;
const SHOWN_MS = 3500;

/*
 * The icons below are from Lucide (https://lucide.dev):
 *
 * ISC License
 *
 * Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.
 *
 * Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
const icon = paths => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const SMILE = icon('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>');
const VOLUME_ON = icon('<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>');
const VOLUME_OFF = icon('<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="m22 9-6 6M16 9l6 6"/>');

const muted = new Set();
let mutedAll = false;
let root = null;
let context = null;
let closeTones = null;
let closePanel = null;
let onOsdChanged = null;

const defaultTone = () => TONES[userSettings.get(TONE_SETTING)] || '';

function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
}

function muteRow(label, isMuted, onToggle) {
    const row = element('button', 'syncPlayReactionsMute');
    row.type = 'button';
    row.setAttribute('aria-pressed', String(isMuted));
    row.innerHTML = isMuted ? VOLUME_OFF : VOLUME_ON;
    row.append(element('span', '', label));
    row.addEventListener('click', onToggle);
    return row;
}

function send(emoji) {
    const apiClient = context.apiClient;
    apiClient.ajax({
        type: 'POST',
        url: apiClient.getUrl('SyncPlay/Reaction'),
        data: JSON.stringify({ Emoji: emoji }),
        contentType: 'application/json'
    }).catch(error => console.error('SyncPlay: could not send the reaction', error));
}

/** One button for each skin tone of a hand. */
function toneButtons(hand, onPick) {
    return TONES.map((tone, index) => {
        const button = element('button', '', hand + tone);
        button.type = 'button';
        button.addEventListener('click', () => onPick(index));
        return button;
    });
}

function swallowNextClick() {
    const swallow = e => {
        e.preventDefault();
        e.stopPropagation();
        clearTimeout(timer);
        window.removeEventListener('click', swallow, true);
    };
    window.addEventListener('click', swallow, true);
    const timer = setTimeout(() => window.removeEventListener('click', swallow, true), 400);
}

/** The menu over a hand that is held, to send it in another tone just once. */
function openTones(anchor, hand, onActivity, onSent) {
    closeTones?.();

    const menu = element('div', 'syncPlayReactionsTones');
    const onPointerDown = e => {
        if (!menu.contains(e.target)) {
            swallowNextClick();
            closeTones();
        }
    };
    const onKeyDown = e => {
        onActivity?.();
        if (e.key !== 'Escape') return;
        e.stopImmediatePropagation(); // it would leave the player
        closeTones();
        anchor.focus();
    };
    const onToneActivity = () => onActivity?.();
    closeTones = () => {
        menu.remove();
        window.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('keydown', onKeyDown, true);
        closeTones = null;
    };

    menu.append(...toneButtons(hand, index => {
        send(hand + TONES[index]);
        onSent?.();
    }));
    for (const name of ['pointerdown', 'pointermove', 'focusin']) {
        menu.addEventListener(name, onToneActivity, { passive: true });
    }
    root.append(menu);

    const at = anchor.getBoundingClientRect();
    const left = at.left + (at.width - menu.offsetWidth) / 2;
    const above = at.top - menu.offsetHeight - 6;
    menu.style.left = `${Math.max(8, Math.min(left, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${above >= 8 ? above : at.bottom + 6}px`;

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    onActivity?.();
    menu.firstChild.focus();
}

function onHold(button, action) {
    let timer;
    let held = false;
    const stop = () => clearTimeout(timer);

    button.addEventListener('pointerdown', e => {
        held = false;
        stop();
        if (e.button) return; // the right button has the event below
        timer = setTimeout(() => {
            held = true;
            action();
        }, HOLD_MS);
    });
    for (const name of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(name, stop);
    // Right click, the menu key, and a long press on Android
    button.addEventListener('contextmenu', e => {
        e.preventDefault();
        stop();
        if (!held) action();
    });
    // Letting go of a held button also counts as a click
    button.addEventListener('click', e => {
        if (held) e.stopImmediatePropagation();
        held = false;
    });
}

function renderPanel(panel, onActivity, onSent) {
    closeTones?.();
    const emojis = element('div', 'syncPlayReactionsEmojis');
    for (const emoji of EMOJIS) {
        const isHand = HANDS.includes(emoji);
        const text = isHand ? emoji + defaultTone() : emoji;
        const button = element('button', '', text);
        button.type = 'button';
        if (isHand) {
            button.title = globalize.translate('SkinToneHint');
            onHold(button, () => openTones(button, emoji, onActivity, onSent));
        }
        button.addEventListener('click', () => {
            send(text);
            onSent();
        });
        emojis.append(button);
    }

    const tones = element('div', 'syncPlayReactionsDefaultTone');
    tones.setAttribute('role', 'group');
    tones.setAttribute('aria-label', globalize.translate('LabelDefaultSkinTone'));
    tones.append(...toneButtons('👍', index => {
        userSettings.set(TONE_SETTING, String(index));
        renderPanel(panel, onActivity, onSent);
        onActivity();
    }));
    [...tones.children].forEach((button, index) => {
        button.setAttribute('aria-pressed', String(TONES[index] === defaultTone()));
    });

    const me = context.apiClient._currentUser?.Name;
    const others = (context.participants() || []).filter(name => name !== me);

    panel.textContent = '';
    panel.append(
        emojis,
        element('div', 'syncPlayReactionsLabel', globalize.translate('LabelDefaultSkinTone')),
        tones,
        muteRow(globalize.translate('LabelMuteAllReactions'), mutedAll, () => {
            mutedAll = !mutedAll;
            renderPanel(panel, onActivity, onSent);
            onActivity();
        }),
        ...others.map(name => {
            const row = muteRow(name, mutedAll || muted.has(name), () => {
                if (!muted.delete(name)) muted.add(name);
                renderPanel(panel, onActivity, onSent);
                onActivity();
            });
            row.disabled = mutedAll; // nothing to choose while everyone is muted
            return row;
        })
    );
}

export function mountReactions(apiClient, participants, canSend = () => true) {
    unmountReactions();
    context = { apiClient, participants, canSend };

    root = element('div', 'syncPlayReactions');
    root.addEventListener('click', e => e.stopPropagation());
    const bubbles = element('div', 'syncPlayReactionsBubbles');
    bubbles.setAttribute('aria-live', 'polite');
    const panel = element('div', 'syncPlayReactionsPanel hide');
    const toggle = element('button', 'syncPlayReactionsToggle');
    toggle.type = 'button';
    toggle.title = globalize.translate('LabelReact');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.innerHTML = SMILE;

    let osdVisible = !document.querySelector('.osdHeader-hidden, .videoOsdBottom-hidden');
    let panelIdleTimer = null;
    const isPanelOpen = () => !panel.classList.contains('hide');

    const syncUi = () => {
        const allowed = context?.canSend ? context.canSend() : true;
        if (!allowed && isPanelOpen()) {
            closePanel?.();
            return;
        }
        const open = allowed && isPanelOpen();
        root?.classList.toggle('syncPlayReactions-open', open);
        const hideToggle = !allowed || (!osdVisible && !open);
        toggle.classList.toggle('syncPlayReactionsToggle-hidden', hideToggle);
        toggle.tabIndex = hideToggle ? -1 : 0;
        toggle.setAttribute('aria-hidden', String(hideToggle));
    };

    const resetPanelIdle = () => {
        clearTimeout(panelIdleTimer);
        panelIdleTimer = isPanelOpen() ? setTimeout(() => closePanel?.(), PANEL_IDLE_MS) : null;
    };

    const onOutsidePointerDown = e => {
        if (!root?.contains(e.target)) {
            swallowNextClick();
            closePanel?.();
        }
    };

    closePanel = () => {
        closeTones?.();
        clearTimeout(panelIdleTimer);
        panelIdleTimer = null;
        panel.classList.add('hide');
        window.removeEventListener('pointerdown', onOutsidePointerDown, true);
        syncUi();
    };

    const openPanel = () => {
        panel.classList.remove('hide');
        renderPanel(panel, resetPanelIdle, () => closePanel?.());
        window.addEventListener('pointerdown', onOutsidePointerDown, true);
        resetPanelIdle();
        syncUi();
    };

    for (const name of ['pointerdown', 'pointermove', 'keydown', 'focusin', 'scroll']) {
        panel.addEventListener(name, resetPanelIdle, { passive: true });
    }

    toggle.addEventListener('click', () => {
        if (isPanelOpen()) {
            closePanel();
            return;
        }
        openPanel();
    });

    onOsdChanged = (_e, isShowing) => {
        osdVisible = Boolean(isShowing);
        syncUi();
    };
    Events.on(document, EventType.SHOW_VIDEO_OSD, onOsdChanged);
    context.syncUi = syncUi;

    root.append(bubbles, panel, toggle);
    document.body.append(root);
    syncUi();
}

export function updateReactionsPermissions() {
    context?.syncUi?.();
}

export function unmountReactions() {
    closePanel?.();
    closePanel = null;
    if (onOsdChanged) {
        Events.off(document, EventType.SHOW_VIDEO_OSD, onOsdChanged);
        onOsdChanged = null;
    }
    closeTones?.();
    root?.remove();
    root = null;
    muted.clear();
    mutedAll = false;
}

/** Shows the reaction a server message carries. False if the message is something else. */
export function showReaction({ Header, Text, Sender }) {
    if (Header !== HEADER) return false;

    const isOwn = Sender === context?.apiClient._currentUser?.Name;
    if (root && (isOwn || (!mutedAll && !muted.has(Sender)))) {
        const bubble = element('div', 'syncPlayReactionsBubble');
        bubble.append(element('span', 'syncPlayReactionsEmoji', Text), element('span', '', Sender));
        root.firstChild.append(bubble);
        setTimeout(() => bubble.remove(), SHOWN_MS);
    }

    return true;
}
