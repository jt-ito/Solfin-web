import { useEffect, useState } from 'react';

import { isFeatureEnabled, onFeaturesChange, type FeatureKey } from 'scripts/features';

/** Whether the administrator has a Toridame feature switched on; follows the server's answer once it arrives. */
export const useFeature = (name: FeatureKey): boolean => {
    const [ value, setValue ] = useState(() => isFeatureEnabled(name));

    useEffect(() => {
        setValue(isFeatureEnabled(name));
        return onFeaturesChange(() => setValue(isFeatureEnabled(name)));
    }, [ name ]);

    return value;
};
