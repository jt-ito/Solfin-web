import { useEffect, useReducer } from 'react';

import { useApi } from 'hooks/useApi';
import { isFeatureEnabled, onFeaturesChange } from 'scripts/features';

import { FEATURE_ITEMS } from './featuresNav';

/** The pages of the added features this user gets to see; updates when the administrator switches one. */
export const useFeatureNavItems = () => {
    const { user } = useApi();
    const [ , refresh ] = useReducer((count: number) => count + 1, 0);
    useEffect(() => onFeaturesChange(refresh), []);

    const isAdmin = Boolean(user?.Policy?.IsAdministrator);
    return FEATURE_ITEMS.filter(item => (!item.feature || isFeatureEnabled(item.feature)) && (!item.adminOnly || isAdmin));
};
