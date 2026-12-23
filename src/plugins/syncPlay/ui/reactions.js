/**
 * Emoji reactions of a SyncPlay group: a button to send one, the incoming ones floating up, and muting of all of them
 * or of one person's. Muting is only for this viewer.
 */
import globalize from '../../../lib/globalize';

import './reactions.scss';

const HEADER = 'SyncPlayReaction';
// The server refuses anything that is not on its own list, which is this one
const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '👏', '🔥', '🎉'];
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

function renderPanel(panel) {
    const emojis = element('div', 'syncPlayReactionsEmojis');
    for (const emoji of EMOJIS) {
        const button = element('button', '', emoji);
        button.type = 'button';
        button.addEventListener('click', () => {
            const apiClient = context.apiClient;
            apiClient.ajax({
                type: 'POST',
                url: apiClient.getUrl('SyncPlay/Reaction'),
                data: JSON.stringify({ Emoji: emoji }),
                contentType: 'application/json'
            }).catch(error => console.error('SyncPlay: could not send the reaction', error));
        });
        emojis.append(button);
    }

    const me = context.apiClient._currentUser?.Name;
    const others = (context.participants() || []).filter(name => name !== me);

    panel.textContent = '';
    panel.append(
        emojis,
        muteRow(globalize.translate('LabelMuteAllReactions'), mutedAll, () => {
            mutedAll = !mutedAll;
            renderPanel(panel);
        }),
        ...others.map(name => {
            const row = muteRow(name, mutedAll || muted.has(name), () => {
                if (!muted.delete(name)) muted.add(name);
                renderPanel(panel);
            });
            row.disabled = mutedAll; // nothing to choose while everyone is muted
            return row;
        })
    );
}

export function mountReactions(apiClient, participants) {
    unmountReactions();
    context = { apiClient, participants };

    root = element('div', 'syncPlayReactions');
    const bubbles = element('div', 'syncPlayReactionsBubbles');
    bubbles.setAttribute('aria-live', 'polite');
    const panel = element('div', 'syncPlayReactionsPanel hide');
    const toggle = element('button', 'syncPlayReactionsToggle');
    toggle.type = 'button';
    toggle.title = globalize.translate('LabelReact');
    toggle.setAttribute('aria-label', toggle.title);
    toggle.innerHTML = SMILE;
    toggle.addEventListener('click', () => {
        if (panel.classList.toggle('hide')) return;
        renderPanel(panel);
    });
    root.append(bubbles, panel, toggle);
    document.body.append(root);
}

export function unmountReactions() {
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
