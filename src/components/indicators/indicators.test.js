import { describe, expect, it, vi } from 'vitest';

import { getArchivedIndicator } from './indicators';

vi.mock('lib/globalize', () => ({ default: { translate: key => key } }));
vi.mock('../../elements/emby-progressbar/emby-progressbar', () => ({}));
vi.mock('../itemHelper', () => ({ default: {} }));

describe('archived indicator', () => {
    it('marks only archived items', () => {
        expect(getArchivedIndicator({ IsArchived: true })).toContain('LabelArchived');
        expect(getArchivedIndicator({})).toBe('');
    });
});
