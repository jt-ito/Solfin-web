import type { TrickplayInfoDto } from '@jellyfin/sdk/lib/generated-client/models/trickplay-info-dto';

import { TICKS_PER_MILLISECOND } from 'constants/time';

/** Finds the sheet of images, and the place on it, that shows a position in the video. */
export function getTrickplayTile(info: Required<TrickplayInfoDto>, positionTicks: number) {
    const tilesPerSheet = info.TileWidth * info.TileHeight;
    // The last image stands for everything after it, the video can be a little longer
    const lastTile = Math.max(info.ThumbnailCount - 1, 0);
    const tile = Math.min(Math.floor(positionTicks / TICKS_PER_MILLISECOND / info.Interval), lastTile);
    const tileOffset = tile % tilesPerSheet;

    return {
        sheet: Math.floor(tile / tilesPerSheet),
        lastSheet: Math.floor(lastTile / tilesPerSheet),
        x: (tileOffset % info.TileWidth) * info.Width,
        y: Math.floor(tileOffset / info.TileWidth) * info.Height
    };
}
