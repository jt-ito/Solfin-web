import Casino from '@mui/icons-material/Casino';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useCallback, useState } from 'react';

import toast from 'components/toast/toast';
import { useExtraFlag } from 'hooks/useExtraFlag';
import globalize from 'lib/globalize';
import { openRandomItem } from 'scripts/randomItem';

/** Opens a random title. Only shows for users who switched it on on the extras page. */
const RandomButton: FC = () => {
    const enabled = useExtraFlag('randomButton');
    const [ busy, setBusy ] = useState(false);

    const onClick = useCallback(() => {
        setBusy(true);
        openRandomItem()
            .then(found => {
                if (!found) toast(globalize.translate('RandomNothingFound'));
            })
            .catch(err => {
                console.error('[random] could not pick', err);
                toast(globalize.translate('ErrorDefault'));
            })
            .finally(() => setBusy(false));
    }, []);

    if (!enabled) return null;

    return (
        <Tooltip title={globalize.translate('RandomTitle')}>
            <span>
                <IconButton
                    size='large'
                    aria-label={globalize.translate('RandomTitle')}
                    color='inherit'
                    disabled={busy}
                    onClick={onClick}
                >
                    <Casino />
                </IconButton>
            </span>
        </Tooltip>
    );
};

export default RandomButton;
