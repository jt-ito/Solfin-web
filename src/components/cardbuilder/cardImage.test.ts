import { describe, expect, it, vi } from 'vitest';

import { buildCardImage } from './cardImage';
import { getCardImageUrl } from './utils/url';

vi.mock('lib/jellyfin-apiclient/ServerConnections', () => ({ default: { getApi: vi.fn() } }));
vi.mock('./cardBuilder', () => ({ getDefaultText: () => 'PLACEHOLDER' }));
vi.mock('scripts/spoilerGuard', () => ({ pictureClass: () => '' }));
vi.mock('./utils/url', () => ({ getCardImageUrl: vi.fn() }));

const build = (Type: string, imgUrl?: string) => {
    vi.mocked(getCardImageUrl).mockReturnValue({ imgUrl, blurhash: undefined } as ReturnType<typeof getCardImageUrl>);
    return buildCardImage({ serverId: () => 's' } as never, { Type } as never, {});
};

describe('card image placeholder', () => {
    it('shows the icon where there is no picture', () => {
        expect(build('Movie')).toContain('PLACEHOLDER');
        expect(build('TvChannel')).toContain('PLACEHOLDER');
    });

    it('puts none behind a transparent channel logo', () => {
        expect(build('TvChannel', 'logo.png')).not.toContain('PLACEHOLDER');
    });
});
