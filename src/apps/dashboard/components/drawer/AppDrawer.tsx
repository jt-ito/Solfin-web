import Box from '@mui/material/Box';
import ListItem from '@mui/material/ListItem';
import List from '@mui/material/List';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, FC, useCallback, useRef, useEffect, useState } from 'react';

import DrawerHeaderLink from 'apps/modern/components/drawers/DrawerHeaderLink';
import ResponsiveDrawer, { ResponsiveDrawerProps } from 'components/ResponsiveDrawer';
import { isSearching, SettingsSearchContext } from 'components/settingsSearch/settingsSearch';
import globalize from 'lib/globalize';

import SearchInput from '../SearchInput';

import ServerDrawerSection from './sections/ServerDrawerSection';
import PeopleDrawerSection from './sections/PeopleDrawerSection';
import MediaDrawerSection from './sections/MediaDrawerSection';
import AdvancedDrawerSection from './sections/AdvancedDrawerSection';
import PluginDrawerSection from './sections/PluginDrawerSection';

const AppDrawer: FC<ResponsiveDrawerProps> = ({
    open = false,
    onClose,
    onOpen
}) => {
    const [ query, setQuery ] = useState('');
    const [ isFound, setIsFound ] = useState(true);
    const menu = useRef<HTMLDivElement>(null);

    const onSearch = useCallback((e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setQuery(e.target.value);
    }, []);

    useEffect(() => {
        const match = menu.current?.querySelector('.settingsSearchMatch');
        setIsFound(!isSearching(query) || Boolean(match));
        match?.scrollIntoView({ block: 'center' });
    }, [ query ]);

    return (
        <ResponsiveDrawer
            open={open}
            onClose={onClose}
            onOpen={onOpen}
        >
            <Box className='drawerSearch' sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.paper' }}>
                <List disablePadding>
                    <ListItem disablePadding>
                        <DrawerHeaderLink />
                    </ListItem>
                </List>
                <Box sx={{ px: 2, pb: 1, '& input': { width: '100% !important' } }}>
                    <SearchInput label={globalize.translate('SettingsSearch')} type='search' value={query} onChange={onSearch} />
                    <Typography variant='caption' component='div' role='status' sx={{ pt: isFound ? 0 : 1 }}>
                        {!isFound && globalize.translate('SettingsSearchNone')}
                    </Typography>
                </Box>
            </Box>
            <SettingsSearchContext.Provider value={query}>
                <div ref={menu}>
                    <ServerDrawerSection />
                    <MediaDrawerSection />
                    <PeopleDrawerSection />
                    <PluginDrawerSection />
                    <AdvancedDrawerSection />
                </div>
            </SettingsSearchContext.Provider>
        </ResponsiveDrawer>
    );
};

export default AppDrawer;
