import Lock from '@mui/icons-material/Lock';
import LockOpen from '@mui/icons-material/LockOpen';
import IconButton from '@mui/material/IconButton';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC, useCallback, useEffect, useState } from 'react';

import toast from 'components/toast/toast';
import { useApi } from 'hooks/useApi';
import { useExtraFlag } from 'hooks/useExtraFlag';
import globalize from 'lib/globalize';
import { isLockedOut, isWrongPin, rememberPin } from 'scripts/hiddenContent';
import {
    askForPin,
    getPrivateStatus,
    hasUnlockedMarker,
    lockPrivateLibraries,
    reloadApp,
    setUnlockedMarker,
    unlockPrivateLibraries,
    type PrivateLibraryStatus
} from 'scripts/privateLibraries';

import type { ToolButtonProps } from './ToolButtons';

/**
 * Header lock for private libraries. It shows for everyone who switched the feature on, whether or not they have
 * any, so that its presence says nothing about what is hidden.
 */
const PrivateLibrariesButton: FC<ToolButtonProps> = ({ variant = 'icon' }) => {
    const { user } = useApi();
    const enabled = useExtraFlag('privateLibraries');
    const [ status, setStatus ] = useState<PrivateLibraryStatus>();

    useEffect(() => {
        if (!enabled || !user) return;

        getPrivateStatus()
            .then(result => {
                // They hid again while this device was away (time ran out): what it remembers must not show.
                if (!result.Unlocked && hasUnlockedMarker()) {
                    setUnlockedMarker(false);
                    reloadApp();
                    return;
                }

                setStatus(result);
            })
            .catch(err => console.debug('[privateLibraries]', err));
    }, [ enabled, user ]);

    // When the time is up, start over so that nothing private stays on the screen.
    useEffect(() => {
        if (!status?.Unlocked || !status.UnlockedUntil) return;

        const wait = new Date(status.UnlockedUntil).getTime() - Date.now();
        const timer = setTimeout(() => {
            setUnlockedMarker(false);
            reloadApp();
        }, Math.max(1000, wait));
        return () => clearTimeout(timer);
    }, [ status ]);

    const onClick = useCallback(() => {
        if (status?.Unlocked) {
            lockPrivateLibraries()
                .then(() => {
                    setUnlockedMarker(false);
                    reloadApp();
                })
                .catch(() => toast(globalize.translate('UnknownError')));
            return;
        }

        askForPin(globalize.translate('PrivateLibrariesUnlockTitle'))
            .then(async pin => {
                await unlockPrivateLibraries(pin);
                rememberPin(pin);
                setUnlockedMarker(true);
                reloadApp();
            })
            .catch((error: unknown) => {
                // Cancelling the dialog rejects with nothing.
                if (!error) return;

                if (isLockedOut(error)) {
                    toast(globalize.translate('HiddenContentLockedOut'));
                } else if (isWrongPin(error)) {
                    toast(globalize.translate('HiddenContentWrongPin'));
                } else {
                    toast(globalize.translate('UnknownError'));
                }
            });
    }, [ status ]);

    if (!enabled) return null;

    const unlocked = Boolean(status?.Unlocked);
    const label = globalize.translate(unlocked ? 'PrivateLibrariesLockNow' : 'PrivateLibrariesUnlock');

    if (variant === 'drawer') {
        return (
            <ListItem disablePadding>
                <ListItemButton onClick={onClick}>
                    <ListItemIcon>
                        {unlocked ? <LockOpen /> : <Lock />}
                    </ListItemIcon>
                    <ListItemText primary={label} />
                </ListItemButton>
            </ListItem>
        );
    }

    return (
        <Tooltip title={label}>
            <IconButton size='large' aria-label={label} color='inherit' onClick={onClick}>
                {unlocked ? <LockOpen /> : <Lock />}
            </IconButton>
        </Tooltip>
    );
};

export default PrivateLibrariesButton;
