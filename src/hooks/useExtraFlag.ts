import { useEffect, useState } from 'react';

import { getFlag, onExtrasChange, type ExtraFlag } from 'scripts/extras';
import { onFeaturesChange } from 'scripts/features';

/** Whether one of the extras is switched on for the signed in user; follows changes made on the extras page. */
export const useExtraFlag = (name: ExtraFlag): boolean => {
    const [ value, setValue ] = useState(() => getFlag(name));

    useEffect(() => {
        setValue(getFlag(name));
        // Some extras can be switched off by the server, which is only known once it has answered
        const update = () => setValue(getFlag(name));
        const stopExtras = onExtrasChange(update);
        const stopFeatures = onFeaturesChange(update);
        return () => {
            stopExtras();
            stopFeatures();
        };
    }, [ name ]);

    return value;
};
