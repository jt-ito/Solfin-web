import { useEffect, useState } from 'react';

import { getFlag, onExtrasChange, type ExtraFlag } from 'scripts/extras';

/** Whether one of the extras is switched on for the signed in user; follows changes made on the extras page. */
export const useExtraFlag = (name: ExtraFlag): boolean => {
    const [ value, setValue ] = useState(() => getFlag(name));

    useEffect(() => {
        setValue(getFlag(name));
        return onExtrasChange(() => setValue(getFlag(name)));
    }, [ name ]);

    return value;
};
