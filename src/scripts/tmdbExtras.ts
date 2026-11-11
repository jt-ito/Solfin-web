/**
 * Where to watch a title elsewhere, and what people wrote about it, on the page of a movie or series.
 * The server asks TMDb, so this only works when an administrator has switched it on and given a TMDb key.
 */
import { ServerConnections } from 'lib/jellyfin-apiclient';
import globalize from 'lib/globalize';

import { formatReviewRating, getElsewhereRows, getLogoUrl, isTmdbLink, type Elsewhere, type Review } from './tmdbExtrasFormat';

import './tmdbExtras.scss';

const isSupported = (type: string) => type === 'Movie' || type === 'Series';

const get = async <T>(itemId: string, what: string): Promise<T | undefined> => {
    const client = ServerConnections.currentApiClient();
    if (!client) return undefined;

    // The server answers 204 (no body) when there is nothing to show.
    const result: T | undefined = await client.ajax({ type: 'GET', url: client.getUrl(`Items/${itemId}/${what}`), dataType: 'json' });
    return result || undefined;
};

const clear = (container: HTMLElement, itemId: string) => {
    container.classList.add('hide');
    container.textContent = '';
    container.dataset.itemId = itemId;
};

/** Everything below is built with textContent, never innerHTML: names and review texts come from other people. */
export const renderElsewhere = async (container: HTMLElement, itemId: string, type: string) => {
    clear(container, itemId);
    if (!isSupported(type)) return;

    let elsewhere: Elsewhere | undefined;
    try {
        elsewhere = await get<Elsewhere>(itemId, 'Elsewhere');
    } catch (err) {
        console.debug('[elsewhere] lookup failed', err);
        return;
    }

    if (container.dataset.itemId !== itemId || !elsewhere) return;
    const rows = getElsewhereRows(elsewhere);
    if (!rows.length) return;

    const heading = document.createElement('div');
    heading.className = 'elsewhereHeading';
    heading.textContent = globalize.translate('ElsewhereHeader', elsewhere.Country);
    container.append(heading);

    for (const row of rows) {
        const line = document.createElement('div');
        line.className = 'elsewhereRow';

        const label = document.createElement('span');
        label.className = 'elsewhereLabel';
        label.textContent = globalize.translate(row.label);
        line.append(label);

        for (const provider of row.providers) {
            const logo = getLogoUrl(provider.LogoPath);
            if (logo) {
                const img = document.createElement('img');
                img.className = 'elsewhereLogo';
                img.src = logo;
                img.alt = provider.Name;
                img.title = provider.Name;
                img.loading = 'lazy';
                img.referrerPolicy = 'no-referrer';
                // A logo that does not load falls back to the name.
                img.addEventListener('error', () => {
                    const name = document.createElement('span');
                    name.className = 'elsewhereName';
                    name.textContent = provider.Name;
                    img.replaceWith(name);
                }, { once: true });
                line.append(img);
            } else {
                const name = document.createElement('span');
                name.className = 'elsewhereName';
                name.textContent = provider.Name;
                line.append(name);
            }
        }

        container.append(line);
    }

    // TMDb asks for this credit; the data comes from JustWatch.
    const credit = document.createElement('div');
    credit.className = 'elsewhereCredit';
    credit.append(globalize.translate('ElsewhereCredit') + ' ');
    if (isTmdbLink(elsewhere.Link)) {
        const link = document.createElement('a');
        link.href = elsewhere.Link;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'TMDb';
        credit.append(link);
    }
    container.append(credit);

    container.classList.remove('hide');
};

export const renderReviews = async (container: HTMLElement, itemId: string, type: string) => {
    clear(container, itemId);
    if (!isSupported(type)) return;

    let reviews: Review[] | undefined;
    try {
        reviews = await get<Review[]>(itemId, 'Reviews');
    } catch (err) {
        console.debug('[reviews] lookup failed', err);
        return;
    }

    if (container.dataset.itemId !== itemId || !Array.isArray(reviews) || !reviews.length) return;

    const title = document.createElement('h2');
    title.className = 'sectionTitle';
    title.textContent = globalize.translate('ReviewsHeader', reviews.length);
    container.append(title);

    // Native <details>: collapsed until the viewer opens one, no script needed.
    for (const review of reviews) {
        const details = document.createElement('details');
        details.className = 'tmdbReview';

        const summary = document.createElement('summary');
        const rating = formatReviewRating(review.Rating);
        summary.textContent = [ review.Author || globalize.translate('ReviewsAnonymous'), rating, review.Date ].filter(Boolean).join(' · ');
        details.append(summary);

        const text = document.createElement('p');
        text.className = 'tmdbReviewText';
        text.textContent = review.Content;
        details.append(text);

        if (isTmdbLink(review.Url)) {
            const link = document.createElement('a');
            link.href = review.Url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = globalize.translate('ReviewsReadOnTmdb');
            details.append(link);
        }

        container.append(details);
    }

    const credit = document.createElement('div');
    credit.className = 'elsewhereCredit';
    credit.textContent = globalize.translate('ReviewsCredit');
    container.append(credit);

    container.classList.remove('hide');
};
