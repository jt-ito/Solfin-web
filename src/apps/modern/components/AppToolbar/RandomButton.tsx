import Casino from '@mui/icons-material/Casino';
import IconButton from '@mui/material/IconButton';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useCallback, useState } from 'react';

import toast from 'components/toast/toast';
import { useExtraFlag } from 'hooks/useExtraFlag';
import globalize from 'lib/globalize';
import { openRandomItem } from 'scripts/randomItem';

import type { ToolButtonProps } from './ToolButtons';

/** Opens a random title. Only shows for users who switched it on on the extras page. */
const RandomButton: FC<ToolButtonProps> = ({ variant = 'icon' }) => {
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

    if (variant === 'drawer') {
        return (
            <ListItem disablePadding>
                <ListItemButton disabled={busy} onClick={onClick}>
                    <ListItemIcon>
                        <Casino />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('RandomTitle')} />
                </ListItemButton>
            </ListItem>
        );
    }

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
