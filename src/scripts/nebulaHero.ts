/**
 * The featured carousel of the Nebula theme: a big rotating banner on the home page with recent titles that have not
 * been watched yet. It is made only while the Nebula theme is on, as the theme is what styles it.
 *
 * Adapted from the carousel of Nebula, https://github.com/nemesbak/jellyfin-nebula (MIT, Copyright (c) 2026 nemesbak).
 */
import { chooseHeroLibraries, type HeroLibrary } from 'components/heroLibraries/heroLibraries';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { currentSettings } from './settings/userSettings';

import { overviewText } from './catchUpFormat';

const THEME_ID = 'nebula';
const COUNT = 8;
const INTERVAL_MS = 8000;
const RECENT_DAYS = 120;
const CACHE_MS = 10 * 60 * 1000;
const AUTOPLAY_KEY = 'nbAutoplay';
const DAY_MS = 24 * 60 * 60 * 1000;
const TICKS_PER_MINUTE = 6e8;
const SWIPE_PX = 50;

interface HeroItem {
    Id: string
    CollectionType?: string
    Name?: string
    Type?: string
    Overview?: string
    Genres?: string[]
    ProductionYear?: number
    CommunityRating?: number
    OfficialRating?: string
    RunTimeTicks?: number
    ChildCount?: number
    ImageTags?: { Logo?: string }
    BackdropImageTags?: string[]
}

interface Client {
    getUrl: (name: string, params?: Record<string, unknown>) => string
    getJSON: (url: string) => Promise<{ Items?: HeroItem[] }>
    serverId: () => string
    getCurrentUserId: () => string | undefined
}

const LIBRARIES_KEY = 'nebulaHeroLibraries';

/** The kinds of library whose titles can be in the carousel; a library of mixed content has no kind. */
const CAROUSEL_KINDS = new Set([ 'movies', 'tvshows' ]);

let cache: { key: string, at: number, items: HeroItem[] } | undefined;
let mounting = false;
let askedThisSession = false;

/** The libraries chosen for the carousel; undefined until the person has been asked. */
const getChosenLibraries = (): string[] | undefined => {
    const stored = currentSettings.get(LIBRARIES_KEY);
    if (!stored) return undefined;

    try {
        const parsed: unknown = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : undefined;
    } catch {
        return undefined;
    }
};

const setChosenLibraries = (ids: string[]) => currentSettings.set(LIBRARIES_KEY, JSON.stringify(ids));

/** Forgets what the carousel has, so that it is made again the next time the home page is opened. */
export const invalidateHero = () => {
    cache = undefined;
    document.querySelectorAll('.nbHero').forEach(element => {
        element.remove();
    });
};

const getLibraries = async (client: Client, userId: string): Promise<HeroLibrary[]> => {
    const views = await client.getJSON(client.getUrl(`Users/${userId}/Views`));
    return (views.Items ?? [])
        .filter(view => !view.CollectionType || CAROUSEL_KINDS.has(view.CollectionType))
        .map(view => ({ Id: view.Id, Name: view.Name ?? '' }));
};

/** Asks which libraries the carousel shows; true when something was chosen. */
export const pickHeroLibraries = async (): Promise<boolean> => {
    const client = getClient();
    const userId = client?.getCurrentUserId();
    if (!client || !userId) return false;

    const libraries = await getLibraries(client, userId);
    const known = getChosenLibraries();
    const chosen = await chooseHeroLibraries(libraries, known ?? libraries.map(library => library.Id));
    if (!chosen) return false;

    setChosenLibraries(chosen);
    invalidateHero();
    return true;
};

const getClient = () => ServerConnections.currentApiClient() as unknown as Client | undefined;

const isNebula = () => document.documentElement.getAttribute('data-theme') === THEME_ID;

const isHome = () => !/[?&]tab=[1-9]/.test(window.location.hash) && (/^#\/home(\.html)?(\?|$)/.test(window.location.hash) || window.location.hash === '' || window.location.hash === '#/');

const imageUrl = (client: Client, id: string, type: 'Backdrop' | 'Logo') =>
    client.getUrl(`Items/${id}/Images/${type}${type === 'Backdrop' ? '/0' : ''}`, { quality: 90, maxWidth: type === 'Logo' ? 700 : 1920 });

const formatRuntime = (ticks?: number) => {
    if (!ticks) return '';
    const minutes = Math.round(ticks / TICKS_PER_MINUTE);
    return minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
};

const load = async (client: Client, userId: string, libraryIds: string[]): Promise<HeroItem[]> => {
    const key = `${userId}:${libraryIds.join(',')}`;
    if (cache && cache.key === key && Date.now() - cache.at < CACHE_MS) return cache.items;

    const query = {
        Recursive: true,
        IncludeItemTypes: 'Movie,Series',
        ImageTypes: 'Backdrop,Logo',
        Fields: 'Overview,Genres,ProductionYear,CommunityRating,OfficialRating,RunTimeTicks,ChildCount,ImageTags,BackdropImageTags,UserData',
        HasOverview: true,
        Limit: 40,
        SortBy: 'DateCreated',
        SortOrder: 'Descending',
        IsPlayed: false,
        MinDateLastSaved: new Date(Date.now() - RECENT_DAYS * DAY_MS).toISOString()
    };

    // The server leaves out what the person hid; asking library by library keeps to the ones they chose
    const results = await Promise.all(libraryIds.map(id => client.getJSON(client.getUrl(`Users/${userId}/Items`, { ...query, ParentId: id }))));

    const items = results
        .flatMap(result => result.Items ?? [])
        .filter(item => item.BackdropImageTags?.length && item.ImageTags?.Logo)
        // The ones people rate higher a little ahead, and a shuffle so that it is not always the same
        .sort((a, b) => (b.CommunityRating ?? 0) - (a.CommunityRating ?? 0) + ((Math.random() - 0.5) * 3))
        .slice(0, COUNT);

    cache = { key, at: Date.now(), items };
    return items;
};

const span = (text: string, className?: string) => {
    const element = document.createElement('span');
    if (className) element.className = className;
    element.textContent = text;
    return element;
};

const button = (className: string, icon: string, label: string, href: string, playId?: string) => {
    const link = document.createElement('a');
    link.className = className;
    link.href = href;
    if (playId) {
        // Playing goes to the page of the title and presses its play button once, as there is nowhere else to start it from
        link.addEventListener('click', () => {
            try {
                sessionStorage.setItem(AUTOPLAY_KEY, playId);
            } catch {
                // Without it the page of the title opens, which is fine
            }
        });
    }
    const glyph = document.createElement('span');
    glyph.className = 'material-icons';
    glyph.textContent = icon;
    link.append(glyph, label);
    return link;
};

const buildSlide = (client: Client, item: HeroItem, first: boolean) => {
    const slide = document.createElement('article');
    slide.className = first ? 'nbHero-slide is-active' : 'nbHero-slide';

    const background = document.createElement('div');
    background.className = 'nbHero-bg';
    background.style.backgroundImage = `url("${imageUrl(client, item.Id, 'Backdrop')}")`;

    const shade = document.createElement('div');
    shade.className = 'nbHero-shade';

    const body = document.createElement('div');
    body.className = 'nbHero-body';

    const logo = document.createElement('img');
    logo.className = 'nbHero-logo';
    logo.alt = item.Name ?? '';
    logo.src = imageUrl(client, item.Id, 'Logo');

    const meta = document.createElement('div');
    meta.className = 'nbHero-meta';
    const facts = [
        item.ProductionYear ? String(item.ProductionYear) : '',
        item.Type === 'Series' ? globalize.translate('Series') : formatRuntime(item.RunTimeTicks),
        item.OfficialRating ?? ''
    ].filter(Boolean);
    meta.append(...facts.map(fact => span(fact)));
    if (item.CommunityRating) meta.append(span(`★ ${item.CommunityRating.toFixed(1)}`, 'nbHero-star'));

    const genres = document.createElement('div');
    genres.className = 'nbHero-genres';
    genres.append(...(item.Genres ?? []).slice(0, 3).map(genre => span(genre, 'nbHero-chip')));

    const overview = document.createElement('p');
    overview.className = 'nbHero-overview';
    overview.textContent = overviewText(item.Overview);

    const href = `#/details?id=${item.Id}&serverId=${client.serverId()}`;
    const actions = document.createElement('div');
    actions.className = 'nbHero-actions';
    actions.append(
        button('nbHero-btn nbHero-btn--main', 'play_arrow', globalize.translate('Play'), href, item.Id),
        button('nbHero-btn', 'info_outline', globalize.translate('ButtonInfo'), href)
    );

    body.append(logo, meta, genres, overview, actions);
    slide.append(background, shade, body);
    return slide;
};

const arrow = (className: string, icon: string, label: string) => {
    const element = document.createElement('button');
    element.className = `nbHero-nav ${className}`;
    element.setAttribute('aria-label', label);
    const glyph = document.createElement('span');
    glyph.className = 'material-icons';
    glyph.textContent = icon;
    element.append(glyph);
    return element;
};

const build = (client: Client, items: HeroItem[]) => {
    const element = document.createElement('section');
    element.className = 'nbHero';

    const slidesBox = document.createElement('div');
    slidesBox.className = 'nbHero-slides';
    slidesBox.append(...items.map((item, index) => buildSlide(client, item, index === 0)));

    const previous = arrow('nbHero-prev', 'chevron_left', globalize.translate('Previous'));
    const next = arrow('nbHero-next', 'chevron_right', globalize.translate('Next'));

    const dotsBox = document.createElement('div');
    dotsBox.className = 'nbHero-dots';
    items.forEach((_, index) => {
        const dot = document.createElement('button');
        dot.className = index === 0 ? 'nbHero-dot is-active' : 'nbHero-dot';
        dot.setAttribute('aria-label', String(index + 1));
        dot.append(document.createElement('i'));
        dotsBox.append(dot);
    });

    element.append(slidesBox, previous, next, dotsBox);
    element.style.setProperty('--nb-int', `${INTERVAL_MS}ms`);

    const slides = Array.from(element.querySelectorAll('.nbHero-slide'));
    const dots = Array.from(element.querySelectorAll<HTMLElement>('.nbHero-dot'));
    let current = 0;
    let timer: ReturnType<typeof setInterval> | undefined;

    const go = (index: number) => {
        const target = (index + slides.length) % slides.length;
        slides[current].classList.remove('is-active');
        dots[current].classList.remove('is-active');
        current = target;
        slides[current].classList.add('is-active');
        // Putting the class back a frame later starts the progress of the dot over
        const dot = dots[current];
        requestAnimationFrame(() => dot.classList.add('is-active'));
    };

    const stop = () => {
        clearInterval(timer);
        timer = undefined;
    };

    const play = () => {
        stop();
        timer = setInterval(() => {
            if (!document.body.contains(element)) stop();
            else if (document.visibilityState === 'visible') go(current + 1);
        }, INTERVAL_MS);
        element.classList.remove('is-paused');
    };

    previous.addEventListener('click', () => {
        go(current - 1);
        play();
    });
    next.addEventListener('click', () => {
        go(current + 1);
        play();
    });
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            go(index);
            play();
        });
    });
    element.addEventListener('mouseenter', () => {
        stop();
        element.classList.add('is-paused');
    });
    element.addEventListener('mouseleave', play);

    let touchStart: number | undefined;
    element.addEventListener('touchstart', event => {
        touchStart = event.touches[0].clientX;
    }, { passive: true });
    element.addEventListener('touchend', event => {
        if (touchStart === undefined) return;
        const distance = event.changedTouches[0].clientX - touchStart;
        if (Math.abs(distance) > SWIPE_PX) {
            go(current + (distance < 0 ? 1 : -1));
            play();
        }
        touchStart = undefined;
    });

    play();
    return element;
};

const mount = () => {
    const client = getClient();
    const userId = client?.getCurrentUserId();
    if (!client || !userId || !isNebula() || !isHome()) return;

    const page = document.querySelector('.homePage:not(.hide)');
    const container = page?.querySelector('.homeSectionsContainer');
    if (!page || !container || page.querySelector('.nbHero') || mounting) return;

    const libraryIds = getChosenLibraries();
    if (!libraryIds) {
        // First time: ask which libraries, once a session at most (closing the dialog without saving asks again next time)
        if (!askedThisSession) {
            askedThisSession = true;
            pickHeroLibraries().catch(err => console.warn('[nebulaHero] could not ask', err));
        }
        return;
    }

    const placeholder = document.createElement('div');
    placeholder.className = 'nbHero nbHero--placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    container.before(placeholder);

    mounting = true;
    load(client, userId, libraryIds)
        .then(items => {
            if (items.length > 0) {
                const hero = build(client, items);
                if (placeholder.isConnected) {
                    placeholder.replaceWith(hero);
                } else if (!page.querySelector('.nbHero')) {
                    container.before(hero);
                }
            } else {
                placeholder.remove();
            }
        })
        .catch(err => {
            placeholder.remove();
            console.warn('[nebulaHero] could not load', err);
        })
        .finally(() => {
            mounting = false;
        });
};

// After "Play" on the carousel, the page of the title is open: press its play button, once
const playAfterOpening = () => {
    let id: string | null = null;
    try {
        id = sessionStorage.getItem(AUTOPLAY_KEY);
    } catch {
        return;
    }
    if (!id || !window.location.hash.includes(`id=${id}`)) return;

    // The page keeps the buttons of the last title until the new one is there, so look whose they are
    const buttons = document.querySelector<HTMLElement>('.itemDetailPage:not(.hide) .mainDetailButtons');
    const playButton = buttons?.querySelector<HTMLElement>('.btnPlay:not(.hide)');
    if (!playButton || !buttons?.querySelector(`[data-id="${id}"]`)) return;

    try {
        sessionStorage.removeItem(AUTOPLAY_KEY);
    } catch {
        // Nothing to undo
    }
    playButton.click();
};

export const startNebulaHero = () => {
    let pending = false;

    new MutationObserver(() => {
        if (pending) return;
        pending = true;

        // In the background there are no frames to wait for
        // eslint-disable-next-line compat/compat
        const later = document.visibilityState === 'hidden' ? (callback: () => void) => setTimeout(callback, 50) : requestAnimationFrame;
        later(() => {
            pending = false;
            if (!isNebula()) return;
            if (isHome()) mount();
            else playAfterOpening();
        });
    }).observe(document.documentElement, { childList: true, subtree: true });
};
