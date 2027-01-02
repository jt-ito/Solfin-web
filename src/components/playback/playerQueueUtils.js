function formatRuntimeTicks(ticks) {
    const totalSeconds = Math.floor(ticks / 10000000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');

    return hours > 0 ?
        `${hours}:${pad(minutes)}:${pad(seconds)}` :
        `${minutes}:${pad(seconds)}`;
}

export function formatQueueItemTitle(item) {
    if (!item) {
        return '';
    }

    if (item.Type === 'Episode' && item.SeriesName) {
        return item.SeriesName;
    }

    return item.Name || '';
}

export function formatQueueItemSubtitle(item) {
    if (!item) {
        return '';
    }

    const parts = [];

    if (item.Type === 'Episode') {
        const s = item.ParentIndexNumber != null ? `S${item.ParentIndexNumber}` : '';
        const e = item.IndexNumber != null ? `E${item.IndexNumber}` : '';
        const epCode = `${s}${s && e ? ':' : ''}${e}`;
        if (epCode && item.Name) {
            parts.push(`${epCode} - ${item.Name}`);
        } else if (item.Name) {
            parts.push(item.Name);
        }
    } else if (item.Type === 'Audio') {
        const artist = item.AlbumArtist || item.Artists?.[0];
        if (artist) {
            parts.push(artist);
        }
        if (item.Album) {
            parts.push(item.Album);
        }
    } else if (item.ProductionYear) {
        parts.push(String(item.ProductionYear));
    }

    if (item.RunTimeTicks) {
        parts.push(formatRuntimeTicks(item.RunTimeTicks));
    }

    return parts.join(' • ');
}

export function getMovableTargetIndex(currentIndex, delta, totalLength) {
    if (currentIndex < 0 || currentIndex >= totalLength || totalLength <= 1) {
        return null;
    }

    const nextIndex = currentIndex + delta;
    if (nextIndex < 0 || nextIndex >= totalLength) {
        return null;
    }

    return nextIndex;
}
