import { describe, expect, it } from 'vitest';

import { HomeNavigationTracker } from './homeNavigation';

describe('HomeNavigationTracker', () => {
    it('tracks steps from home across pushes and pops', () => {
        const tracker = new HomeNavigationTracker({ key: 'k0', pathname: '/home', search: '' });
        expect(tracker.stepsFromHome()).toBe(0);

        tracker.record({ key: 'k1', pathname: '/movies', search: '' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(1);

        tracker.record({ key: 'k2', pathname: '/details', search: '?id=1' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(2);

        tracker.record({ key: 'k3', pathname: '/details', search: '?id=2' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(3);

        tracker.record({ key: 'k2', pathname: '/details', search: '?id=1' }, 'POP');
        expect(tracker.stepsFromHome()).toBe(2);

        tracker.record({ key: 'k1', pathname: '/movies', search: '' }, 'POP');
        expect(tracker.stepsFromHome()).toBe(1);

        tracker.record({ key: 'k0', pathname: '/home', search: '' }, 'POP');
        expect(tracker.stepsFromHome()).toBe(0);
    });

    it('resets distance when navigating to home from deep pages', () => {
        const tracker = new HomeNavigationTracker({ key: 'k0', pathname: '/home' });
        tracker.record({ key: 'k1', pathname: '/movies' }, 'PUSH');
        tracker.record({ key: 'k2', pathname: '/details', search: '?id=1' }, 'PUSH');
        tracker.record({ key: 'k3', pathname: '/details', search: '?id=2' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(3);

        tracker.record({ key: 'k4', pathname: '/home' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(0);

        tracker.record({ key: 'k5', pathname: '/tv' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(1);

        tracker.record({ key: 'k6', pathname: '/details', search: '?id=3' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(2);
    });

    it('handles replace, cold start on non-home, and duplicate records', () => {
        const tracker = new HomeNavigationTracker({ key: 'a', pathname: '/movies' });
        expect(tracker.stepsFromHome()).toBe(1);

        tracker.record({ key: 'a', pathname: '/movies' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(1);

        tracker.record({ key: 'b', pathname: '/details', search: '?id=1' }, 'PUSH');
        expect(tracker.stepsFromHome()).toBe(2);

        tracker.record({ key: 'c', pathname: '/details', search: '?id=2' }, 'REPLACE');
        expect(tracker.stepsFromHome()).toBe(2);

        tracker.record({ key: 'd', pathname: '/home' }, 'REPLACE');
        expect(tracker.stepsFromHome()).toBe(0);
    });
});
