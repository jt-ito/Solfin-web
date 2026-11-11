import React, { type FC } from 'react';

import { getBadgeSettings } from './badgeSettings';
import { computeBadges, type BadgeItem, type BadgePlace } from './badges';

import './badges.scss';

const PLACES: BadgePlace[] = [ 'topLeft', 'bottomLeft', 'bottomRight' ];

interface CardBadgesProps {
    item: BadgeItem
}

/**
 * The tags on a poster in the React cards. The same tags are drawn into the older cards by getBadgesHtml.
 */
const CardBadges: FC<CardBadgesProps> = ({ item }) => {
    const badges = computeBadges(item, getBadgeSettings());
    if (!badges.length) return null;

    return (
        <div className='cardBadges' aria-hidden='true'>
            {PLACES.map(place => {
                const inPlace = badges.filter(badge => badge.place === place);
                if (!inPlace.length) return null;

                return (
                    <div key={place} className={`cardBadgeGroup cardBadgeGroup-${place}`}>
                        {inPlace.map(badge => (
                            <span key={`${badge.kind}-${badge.text}`} className={`cardBadge cardBadge-${badge.kind}`} title={badge.title}>
                                {badge.text}
                            </span>
                        ))}
                    </div>
                );
            })}
        </div>
    );
};

export default CardBadges;
