import Settings from '@mui/icons-material/Settings';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import React, { type FC } from 'react';
import { Link, useLocation } from 'react-router-dom';

import globalize from 'lib/globalize';

/** Opens the user's settings without going through the profile menu. */
const SettingsButton: FC = () => {
    const location = useLocation();

    return (
        <Tooltip title={globalize.translate('Settings')}>
            <IconButton
                size='large'
                aria-label={globalize.translate('Settings')}
                color='inherit'
                component={Link}
                disabled={location.pathname === '/mypreferencesmenu'}
                to='/mypreferencesmenu'
            >
                <Settings />
            </IconButton>
        </Tooltip>
    );
};

export default SettingsButton;
