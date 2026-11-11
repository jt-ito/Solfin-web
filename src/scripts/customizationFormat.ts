/** Pure helpers for the customization features, kept apart from the code that talks to the server so they can be tested. */

export interface MenuLinkData {
    Name: string
    Url: string
    Icon: string
}

/** "2:03" or "1:02:03" for a position in seconds. */
export const formatBookmarkTime = (seconds: number): string => {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

/** The server only passes on web addresses; checked again here since the text is data. */
export const toMenuLink = (link: MenuLinkData) => ({
    name: link.Name,
    url: link.Url,
    icon: link.Icon || 'link'
});

export const isWebLink = (url?: string | null): boolean => /^https?:\/\//i.test(url ?? '');

/** "Play from 2:05" or "Play from 2:05 - The chase"; the template has {time} where the time goes. */
export const describeBookmark = (seconds: number, label: string | null | undefined, template: string): string => {
    const text = template.replace('{time}', formatBookmarkTime(seconds));
    return label ? `${text} - ${label}` : text;
};
