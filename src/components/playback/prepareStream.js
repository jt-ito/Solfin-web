const PREPARE_LIMIT_MS = 15000;

/**
 * Finds what plays at a position in an HLS playlist.
 * @param {string} playlist
 * @param {number} seconds
 * @returns {string | null} The address as written in the playlist.
 */
export function findSegment(playlist, seconds) {
    let end = 0;
    let address = null;

    for (const line of playlist.split('\n').map(l => l.trim())) {
        if (line.startsWith('#EXTINF:')) end += parseFloat(line.slice('#EXTINF:'.length)) || 0;
        if (!line || line.startsWith('#')) continue;
        address = line;
        if (end > seconds) break;
    }

    return address;
}

/**
 * Waits until the server has a converted stream ready at a position, so the stream that plays now can go on until then.
 * Asking for a piece of the video makes the server start converting there; it answers when that piece is done.
 * Never fails: when this does not work out the player just has to wait for the stream itself.
 * @param {string} url
 * @param {number} seconds
 */
export async function prepareStream(url, seconds) {
    if (!url.split('?')[0].endsWith('.m3u8')) return;

    let timer;
    const limit = new Promise(resolve => {
        timer = setTimeout(resolve, PREPARE_LIMIT_MS);
    });

    try {
        await Promise.race([requestSegmentAt(url, seconds), limit]);
    } catch (err) {
        console.warn('[prepareStream] could not prepare the stream, switching without', err);
    } finally {
        clearTimeout(timer);
    }
}

async function requestSegmentAt(url, seconds) {
    const masterUrl = new URL(url, window.location.href);
    const variant = findSegment(await (await request(masterUrl)).text(), 0);
    if (!variant) return;

    const playlistUrl = new URL(variant, masterUrl);
    const segment = findSegment(await (await request(playlistUrl)).text(), seconds);
    if (!segment) return;

    const response = await request(new URL(segment, playlistUrl));
    // Only the answer matters, the player downloads the piece itself
    void response.body?.cancel();
}

async function request(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status}`);
    return response;
}
