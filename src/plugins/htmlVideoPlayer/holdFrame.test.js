import { describe, expect, it, vi } from 'vitest';

import { holdFrame } from './holdFrame';

function video(width) {
    const element = document.createElement('video');
    document.body.appendChild(element);
    Object.defineProperty(element, 'videoWidth', { value: width });
    Object.defineProperty(element, 'videoHeight', { value: 9 });
    Object.defineProperty(element, 'readyState', { value: width ? 4 : 0 });
    return element;
}

describe('holdFrame', () => {
    it('holds the picture until the new stream plays', () => {
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() });
        const element = video(16);

        holdFrame(element);
        expect(element.nextSibling?.className).toBe('videoHoldFrame');

        element.dispatchEvent(new Event('playing'));
        expect(document.querySelector('.videoHoldFrame')).toBeNull();
    });

    it('does nothing when nothing is on screen yet', () => {
        holdFrame(video(0));

        expect(document.querySelector('.videoHoldFrame')).toBeNull();
    });
});
