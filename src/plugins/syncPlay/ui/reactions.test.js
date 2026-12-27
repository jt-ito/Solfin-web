// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { mountReactions, showReaction, unmountReactions } from './reactions';

const settings = {};
vi.mock('../../../scripts/settings/userSettings', () => ({
    get: name => settings[name],
    set: (name, value) => {
        settings[name] = value;
    }
}));
vi.mock('../../../lib/globalize', () => ({ default: { translate: key => key } }));

const from = Sender => showReaction({ Header: 'SyncPlayReaction', Text: '👍', Sender });
const bubbles = () => document.querySelectorAll('.syncPlayReactionsBubble').length;
const press = index => document.querySelectorAll('.syncPlayReactionsMute')[index].click();

describe('SyncPlay reactions', () => {
    it('hides the muted, never your own, and leaves other messages alone', () => {
        mountReactions({ _currentUser: { Name: 'me' } }, () => ['me', 'ann', 'bo']);
        document.querySelector('.syncPlayReactionsToggle').click();
        expect(showReaction({ Header: 'Server', Text: 'hello' })).toBe(false);

        press(1); // ann
        from('ann');
        from('bo');
        expect(bubbles()).toBe(1);

        press(0); // everyone
        from('bo');
        from('me');
        expect(bubbles()).toBe(2);

        unmountReactions();
        expect(bubbles()).toBe(0);
    });

    it('sends hands in the default skin tone, and in another one just once after holding', () => {
        vi.useFakeTimers();
        const sent = [];
        const ajax = ({ data }) => {
            sent.push(JSON.parse(data).Emoji);
            return Promise.resolve();
        };
        mountReactions({ ajax, getUrl: url => url }, () => []);
        document.querySelector('.syncPlayReactionsToggle').click();
        const emoji = index => document.querySelectorAll('.syncPlayReactionsEmojis button')[index];

        document.querySelectorAll('.syncPlayReactionsDefaultTone button')[3].click();
        emoji(0).click();
        emoji(6).click();
        expect(sent).toEqual(['👍🏽', '🔥']);

        emoji(1).dispatchEvent(new Event('pointerdown'));
        vi.advanceTimersByTime(500);
        emoji(1).dispatchEvent(new Event('pointerup'));
        emoji(1).click(); // what letting go does
        expect(sent).toHaveLength(2);
        document.querySelectorAll('.syncPlayReactionsTones button')[5].click();
        expect(document.querySelector('.syncPlayReactionsTones')).toBeNull();

        emoji(1).click();
        expect(sent.slice(2)).toEqual(['👎🏿', '👎🏽']);

        unmountReactions();
        vi.useRealTimers();
    });
});
