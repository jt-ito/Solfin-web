import Dashboard from '@mui/icons-material/Dashboard';
import Palette from '@mui/icons-material/Palette';
import Tune from '@mui/icons-material/Tune';
import Settings from '@mui/icons-material/Settings';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import React from 'react';

import ListItemLink from 'components/ListItemLink';
import globalize from 'lib/globalize';

const ServerDrawerSection = () => {
    return (
        <List
            aria-labelledby='server-subheader'
            subheader={
                <ListSubheader component='div' id='server-subheader'>
                    {globalize.translate('TabServer')}
                </ListSubheader>
            }
        >
            <ListItem disablePadding>
                <ListItemLink to='/dashboard'>
                    <ListItemIcon>
                        <Dashboard />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('TabDashboard')} secondary={globalize.translate('DashboardHelpHome')} />
                </ListItemLink>
            </ListItem>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/settings'>
                    <ListItemIcon>
                        <Settings />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('General')} secondary={globalize.translate('DashboardHelpGeneral')} />
                </ListItemLink>
            </ListItem>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/features'>
                    <ListItemIcon>
                        <Tune />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('TabFeatures')} secondary={globalize.translate('DashboardHelpFeatures')} />
                </ListItemLink>
            </ListItem>
            <ListItemLink to='/dashboard/branding'>
                <ListItemIcon>
                    <Palette />
                </ListItemIcon>
                <ListItemText primary={globalize.translate('HeaderBranding')} secondary={globalize.translate('DashboardHelpBranding')} />
            </ListItemLink>
        </List>
    );
};

export default ServerDrawerSection;
