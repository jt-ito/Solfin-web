export interface ContrastRegion {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}

const SAMPLE_WIDTH = 32;
const SAMPLE_HEIGHT = 18;
const MEAN_LUMINANCE_THRESHOLD = 120;
const BRIGHT_PIXEL_LUMINANCE = 165;
const BRIGHT_PIXEL_RATIO_THRESHOLD = 0.35;

const DESKTOP_REGION: ContrastRegion = { x0: 0.32, y0: 0.65, x1: 0.68, y1: 0.95 };
const MOBILE_REGION: ContrastRegion = { x0: 0.1, y0: 0.55, x1: 0.9, y1: 0.95 };

/**
 * Checks whether the RGBA pixel buffer inside a normalized region is bright or busy
 * enough to reduce text contrast on the item detail header.
 */
export function needsContrastBackdrop(
    pixels: Uint8ClampedArray,
    width: number,
    height: number,
    region: ContrastRegion
): boolean {
    if (width <= 0 || height <= 0 || pixels.length < width * height * 4) {
        return false;
    }

    const startX = Math.max(0, Math.floor(region.x0 * width));
    const endX = Math.min(width, Math.ceil(region.x1 * width));
    const startY = Math.max(0, Math.floor(region.y0 * height));
    const endY = Math.min(height, Math.ceil(region.y1 * height));

    let count = 0;
    let totalLuminance = 0;
    let brightCount = 0;

    for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
            const idx = (y * width + x) * 4;
            const lum = 0.2126 * pixels[idx] + 0.7152 * pixels[idx + 1] + 0.0722 * pixels[idx + 2];
            totalLuminance += lum;
            if (lum >= BRIGHT_PIXEL_LUMINANCE) {
                brightCount++;
            }
            count++;
        }
    }

    if (count === 0) return false;

    const meanLuminance = totalLuminance / count;
    const brightRatio = brightCount / count;

    return meanLuminance >= MEAN_LUMINANCE_THRESHOLD || brightRatio >= BRIGHT_PIXEL_RATIO_THRESHOLD;
}

/**
 * Loads a tiny backdrop image onto an offscreen canvas and reports whether the area
 * behind the detail ribbon text needs a frosted translucent backing box.
 */
export function detectBackdropNeedsContrast(imgUrl: string, isMobile: boolean): Promise<boolean> {
    return new Promise((resolve) => {
        if (!imgUrl || typeof Image === 'undefined' || typeof document === 'undefined') {
            resolve(false);
            return;
        }

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = SAMPLE_WIDTH;
                canvas.height = SAMPLE_HEIGHT;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(false);
                    return;
                }

                ctx.drawImage(img, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
                const data = ctx.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data;
                resolve(needsContrastBackdrop(data, SAMPLE_WIDTH, SAMPLE_HEIGHT, isMobile ? MOBILE_REGION : DESKTOP_REGION));
            } catch {
                resolve(false);
            }
        };

        img.onerror = () => resolve(false);
        img.src = imgUrl;
    });
}
