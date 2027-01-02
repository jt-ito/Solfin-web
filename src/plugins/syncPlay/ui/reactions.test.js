// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

import { EventType } from '../../../constants/eventType';
import Events from '../../../utils/events';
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
const panel = () => document.querySelector('.syncPlayReactionsPanel');
const toggle = () => document.querySelector('.syncPlayReactionsToggle');
const isPanelHidden = () => panel().classList.contains('hide');

describe('SyncPlay reactions', () => {
    it('hides the muted, never your own, and leaves other messages alone', () => {
        mountReactions({ _currentUser: { Name: 'me' } }, () => ['me', 'ann', 'bo']);
        toggle().click();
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

    it('sends hands in the default skin tone, in another one just once after holding, and closes after sending', () => {
        vi.useFakeTimers();
        const sent = [];
        const ajax = ({ data }) => {
            sent.push(JSON.parse(data).Emoji);
            return Promise.resolve();
        };
        mountReactions({ ajax, getUrl: url => url }, () => []);
        const emoji = index => document.querySelectorAll('.syncPlayReactionsEmojis button')[index];

        toggle().click();
        document.querySelectorAll('.syncPlayReactionsDefaultTone button')[3].click();
        emoji(0).click();
        expect(isPanelHidden()).toBe(true);

        toggle().click();
        emoji(6).click();
        expect(isPanelHidden()).toBe(true);
        expect(sent).toEqual(['👍🏽', '🔥']);

        toggle().click();
        emoji(1).dispatchEvent(new Event('pointerdown'));
        vi.advanceTimersByTime(500);
        emoji(1).dispatchEvent(new Event('pointerup'));
        emoji(1).click(); // what letting go does
        expect(sent).toHaveLength(2);
        document.querySelectorAll('.syncPlayReactionsTones button')[5].click();
        expect(document.querySelector('.syncPlayReactionsTones')).toBeNull();
        expect(isPanelHidden()).toBe(true);

        toggle().click();
        emoji(1).click();
        expect(isPanelHidden()).toBe(true);
        expect(sent.slice(2)).toEqual(['👎🏿', '👎🏽']);

        unmountReactions();
        vi.useRealTimers();
    });

    it('closes the reactions panel after 5 seconds idle and resets the timer on interaction', () => {
        vi.useFakeTimers();
        mountReactions({ _currentUser: { Name: 'me' } }, () => []);
        toggle().click();
        expect(isPanelHidden()).toBe(false);

        vi.advanceTimersByTime(4000);
        panel().dispatchEvent(new Event('pointermove'));
        vi.advanceTimersByTime(4000);
        expect(isPanelHidden()).toBe(false);

        vi.advanceTimersByTime(1000);
        expect(isPanelHidden()).toBe(true);

        unmountReactions();
        vi.useRealTimers();
    });

    it('hides and shows the toggle button with the video OSD while keeping it visible when the panel is open', () => {
        mountReactions({ _currentUser: { Name: 'me' } }, () => []);
        const isToggleHidden = () => toggle().classList.contains('syncPlayReactionsToggle-hidden');

        expect(isToggleHidden()).toBe(false);
        Events.trigger(document, EventType.SHOW_VIDEO_OSD, [ false ]);
        expect(isToggleHidden()).toBe(true);

        Events.trigger(document, EventType.SHOW_VIDEO_OSD, [ true ]);
        expect(isToggleHidden()).toBe(false);

        toggle().click();
        Events.trigger(document, EventType.SHOW_VIDEO_OSD, [ false ]);
        expect(isToggleHidden()).toBe(false);

        toggle().click();
        expect(isToggleHidden()).toBe(true);

        Events.trigger(document, EventType.SHOW_VIDEO_OSD, [ true ]);
        expect(isToggleHidden()).toBe(false);

        unmountReactions();
    });

    it('swallows the click following an outside pointerdown so it does not hit the player underneath', () => {
        const video = document.createElement('div');
        const onVideoClick = vi.fn();
        video.addEventListener('click', onVideoClick);
        document.body.append(video);

        mountReactions({ _currentUser: { Name: 'me' } }, () => []);
        toggle().click();
        expect(isPanelHidden()).toBe(false);

        video.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        expect(isPanelHidden()).toBe(true);

        video.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
        expect(onVideoClick).not.toHaveBeenCalled();

        // Subsequent normal clicks reach the video again.
        video.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
        expect(onVideoClick).toHaveBeenCalledTimes(1);

        video.remove();
        unmountReactions();
    });
});
