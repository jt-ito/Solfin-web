/**
 * Ratings from other sites (IMDb, Letterboxd, Rotten Tomatoes, ...) on the page of a movie or series.
 * The server looks them up through MDBList, so this only works when an administrator has switched it on.
 */
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { sortRatings, formatRating, getSourceLabel, type ExternalRating } from './externalRatingsFormat';

import './externalRatings.scss';

export const fetchExternalRatings = async (itemId: string): Promise<ExternalRating[]> => {
    const client = ServerConnections.currentApiClient();
    if (!client) return [];

    const ratings: unknown = await client.ajax({
        type: 'GET',
        url: client.getUrl(`Items/${itemId}/ExternalRatings`),
        dataType: 'json'
    });

    return Array.isArray(ratings) ? sortRatings(ratings as ExternalRating[]) : [];
};

/** Fills the container with the ratings of the item; it stays hidden when there are none or the lookup fails. */
export const renderExternalRatings = async (container: HTMLElement, itemId: string, type: string) => {
    container.classList.add('hide');
    container.textContent = '';
    container.dataset.itemId = itemId;

    if (type !== 'Movie' && type !== 'Series') return;

    let ratings: ExternalRating[];
    try {
        ratings = await fetchExternalRatings(itemId);
    } catch (err) {
        console.debug('[externalRatings] lookup failed', err);
        return;
    }

    // The page may have moved on to another item while the answer was on its way.
    if (container.dataset.itemId !== itemId || !ratings.length) return;

    for (const rating of ratings) {
        const chip = document.createElement('span');
        chip.className = 'externalRating';
        chip.dataset.source = rating.Source;
        if (rating.Votes) chip.title = `${rating.Votes.toLocaleString()}`;

        const name = document.createElement('span');
        name.className = 'externalRatingName';
        name.textContent = getSourceLabel(rating.Source);

        const value = document.createElement('strong');
        value.textContent = formatRating(rating) ?? '';

        chip.append(name, value);
        container.append(chip);
    }

    container.classList.remove('hide');
};
