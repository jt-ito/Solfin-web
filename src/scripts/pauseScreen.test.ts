import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hidePauseScreen, updatePauseScreen, wakePauseScreen } from './pauseScreen';

vi.mock('./customization', () => ({ getCustomization: () => Promise.resolve({ PauseScreenEnabled: true }) }));
vi.mock('lib/globalize', () => ({ default: { translate: (key: string) => key } }));
vi.mock('lib/jellyfin-apiclient', () => ({ ServerConnections: { getApiClient: () => undefined, currentApiClient: () => undefined } }));

const shown = () => !!document.querySelector('.pauseScreen');

describe('pause screen', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
        hidePauseScreen();
        vi.useRealTimers();
    });

    it('goes while the viewer moves and comes back once they are still', async () => {
        updatePauseScreen(true, { Id: 'a', Name: 'A' });
        await vi.advanceTimersByTimeAsync(5000);
        expect(shown()).toBe(true);

        wakePauseScreen();
        expect(shown()).toBe(false);
        await vi.advanceTimersByTimeAsync(5000);
        expect(shown()).toBe(true);
    });

    it('stays away once playback goes on, even right after pausing', async () => {
        updatePauseScreen(true, { Id: 'a', Name: 'A' });
        updatePauseScreen(false, { Id: 'a', Name: 'A' });
        wakePauseScreen();
        await vi.advanceTimersByTimeAsync(6000);
        expect(shown()).toBe(false);
    });
});
