import Analytics from '@mui/icons-material/Analytics';
import Devices from '@mui/icons-material/Devices';
import People from '@mui/icons-material/People';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import React from 'react';

import ListItemLink from 'components/ListItemLink';
import globalize from 'lib/globalize';

const PeopleDrawerSection = () => {
    return (
        <List
            aria-labelledby='people-subheader'
            subheader={
                <ListSubheader component='div' id='people-subheader'>
                    {globalize.translate('DashboardGroupPeople')}
                </ListSubheader>
            }
        >
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/users'>
                    <ListItemIcon>
                        <People />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderUsers')} secondary={globalize.translate('DashboardHelpUsers')} />
                </ListItemLink>
            </ListItem>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/devices'>
                    <ListItemIcon>
                        <Devices />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderDevices')} secondary={globalize.translate('DashboardHelpDevices')} />
                </ListItemLink>
            </ListItem>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/activity'>
                    <ListItemIcon>
                        <Analytics />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderActivity')} secondary={globalize.translate('DashboardHelpActivity')} />
                </ListItemLink>
            </ListItem>
        </List>
    );
};

export default PeopleDrawerSection;
