// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { mountReactions, showReaction, unmountReactions } from './reactions';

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
});
