import { MediaError } from 'types/mediaError';

/**
 * Maps what a player failed to start with, such as a DOMException, to an equivalent {@link MediaError}.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/DOMException#error_names
 */
export function getMediaError(e?: DOMException | MediaError): MediaError {
    // The players reject with one of ours when they know what is wrong
    if (typeof e === 'string') return e;
    if (e?.name === 'NotSupportedError') return MediaError.MEDIA_NOT_SUPPORTED;
    return MediaError.PLAYER_ERROR;
}
