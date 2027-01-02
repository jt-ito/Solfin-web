import Stack from '@mui/material/Stack';
import type { Theme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import React, { type FC } from 'react';
import { useLocation } from 'react-router-dom';

import layoutManager from 'components/layoutManager';
import { appRouter, PUBLIC_PATHS } from 'components/router/appRouter';
import { hasSidebar } from 'components/featuresNav/featuresNav';
import BaseToolbar from 'components/toolbar/AppToolbar';
import ServerButton from 'components/toolbar/ServerButton';
import { useApi } from 'hooks/useApi';

import SettingsButton from './SettingsButton';
import SearchButton from './SearchButton';
import RemotePlayButton from './RemotePlayButton';
import ToolButtons from './ToolButtons';
import UserViewNav from './userViews/UserViewNav';

interface AppToolbarProps {
    isDrawerAvailable: boolean
    isDrawerOpen: boolean
    onDrawerButtonClick: (event: React.MouseEvent<HTMLElement>) => void
}

const AppToolbar: FC<AppToolbarProps> = ({
    isDrawerAvailable,
    isDrawerOpen,
    onDrawerButtonClick
}) => {
    const location = useLocation();
    const { user } = useApi();
    const hasRoom = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'));

    // The video osd does not show the standard toolbar
    if (location.pathname === '/video') return null;

    // Only show the back button in apps when appropriate
    const isBackButtonAvailable = window.NativeShell && appRouter.canGoBack(location.pathname);

    // Check if the current path is a public path to hide user content
    const isPublicPath = PUBLIC_PATHS.includes(location.pathname);

    // Show a Home button to the right of the back arrow on mobile when more than one step from Home
    const isMobile = !hasRoom || layoutManager.mobile;
    const isHomeButtonAvailable = Boolean(isMobile && !isPublicPath && isBackButtonAvailable && appRouter.stepsFromHome() > 1);

    // With the sidebar on screen, its buttons are there and not here
    const inSidebar = hasRoom && Boolean(user) && hasSidebar(location.pathname);
    // On a phone they are in the menu, but for casting, which stays here
    const inDrawer = !hasRoom && isDrawerAvailable && Boolean(user);

    return (
        <BaseToolbar
            buttons={!isPublicPath && (
                <>
                    {!inSidebar && (inDrawer ? <RemotePlayButton /> : <ToolButtons />)}
                    <SettingsButton />
                    <SearchButton />
                </>
            )}
            isDrawerAvailable={isDrawerAvailable}
            isDrawerOpen={isDrawerOpen}
            onDrawerButtonClick={onDrawerButtonClick}
            isBackButtonAvailable={isBackButtonAvailable}
            isHomeButtonAvailable={isHomeButtonAvailable}
            isUserMenuAvailable={!isPublicPath}
            className='padded-left padded-right'
        >
            {!isDrawerAvailable && (
                <Stack
                    direction='row'
                    spacing={0.25}
                >
                    <ServerButton />

                    {!isPublicPath && (
                        <UserViewNav />
                    )}
                </Stack>
            )}
        </BaseToolbar>
    );
};

export default AppToolbar;
