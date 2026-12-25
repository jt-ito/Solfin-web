const HOLD_LIMIT_MS = 15000;

/**
 * Keeps the picture on screen while a video element loads another stream, so changing the audio track does not flash black.
 * Call it before the source is changed; the still goes away as soon as the new stream plays.
 * @param {HTMLVideoElement} video
 */
export function holdFrame(video) {
    // Nothing on screen yet, for example on the first play
    if (!video.videoWidth || video.readyState < 2 || !video.parentNode) {
        return;
    }

    const still = document.createElement('canvas');
    still.className = 'videoHoldFrame';
    still.width = video.videoWidth;
    still.height = video.videoHeight;
    const context = still.getContext('2d');
    if (!context) {
        return;
    }

    context.drawImage(video, 0, 0);
    still.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none';
    still.style.objectFit = video.style.objectFit || 'contain';
    video.after(still);

    const release = () => {
        clearTimeout(timer);
        video.removeEventListener('playing', release);
        video.removeEventListener('error', release);
        still.remove();
    };
    const timer = setTimeout(release, HOLD_LIMIT_MS);
    video.addEventListener('playing', release);
    video.addEventListener('error', release);
}
