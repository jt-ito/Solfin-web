import Dvr from '@mui/icons-material/Dvr';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import LibraryAdd from '@mui/icons-material/LibraryAdd';
import LiveTv from '@mui/icons-material/LiveTv';
import PlayCircle from '@mui/icons-material/PlayCircle';
import Collapse from '@mui/material/Collapse';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import React, { type MouseEvent, useCallback, useState, useContext } from 'react';
import { useLocation } from 'react-router-dom';

import ListItemLink from 'components/ListItemLink';
import { isSearching, searchPage, SettingsSearchContext } from 'components/settingsSearch/settingsSearch';
import globalize from 'lib/globalize';

const LIBRARY_PATHS = [
    '/dashboard/libraries',
    '/dashboard/libraries/display',
    '/dashboard/libraries/metadata',
    '/dashboard/libraries/nfo'
];

const PLAYBACK_PATHS = [
    '/dashboard/playback/transcoding',
    '/dashboard/playback/resume',
    '/dashboard/playback/streaming',
    '/dashboard/playback/trickplay',
    '/dashboard/playback/introskipper'
];

const MediaDrawerSection = () => {
    const location = useLocation();

    const [ isLibrarySectionOpen, setIsLibrarySectionOpen ] = useState(LIBRARY_PATHS.includes(location.pathname));
    const [ isPlaybackSectionOpen, setIsPlaybackSectionOpen ] = useState(PLAYBACK_PATHS.includes(location.pathname));

    // A search opens the group with what was found in it
    const query = useContext(SettingsSearchContext);
    const isInLibrarySection = LIBRARY_PATHS.some(path => searchPage(path, query).isMatch);
    const isInPlaybackSection = PLAYBACK_PATHS.some(path => searchPage(path, query).isMatch);
    const showLibrarySection = isLibrarySectionOpen || isInLibrarySection;
    const showPlaybackSection = isPlaybackSectionOpen || isInPlaybackSection;

    const onLibrarySectionClick = useCallback((e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsLibrarySectionOpen(isOpen => !isOpen);
    }, []);

    const onPlaybackSectionClick = useCallback((e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsPlaybackSectionOpen(isOpen => !isOpen);
    }, []);

    return (
        <List
            aria-labelledby='media-subheader'
            subheader={
                <ListSubheader component='div' id='media-subheader'>
                    {globalize.translate('DashboardGroupMedia')}
                </ListSubheader>
            }
        >
            <ListItem disablePadding>
                <ListItemButton onClick={onLibrarySectionClick} sx={{ opacity: isSearching(query) && !isInLibrarySection ? 0.35 : 1 }}>
                    <ListItemIcon>
                        <LibraryAdd />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderLibraries')} secondary={globalize.translate('DashboardHelpLibraryGroup')} />
                    {showLibrarySection ? <ExpandLess /> : <ExpandMore />}
                </ListItemButton>
            </ListItem>
            <Collapse in={showLibrarySection} timeout='auto' unmountOnExit>
                <List component='div' disablePadding>
                    <ListItemLink to='/dashboard/libraries' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('HeaderLibraries')} secondary={globalize.translate('DashboardHelpLibraries')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/libraries/display' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('Display')} secondary={globalize.translate('DashboardHelpLibraryDisplay')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/libraries/metadata' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('LabelMetadata')} secondary={globalize.translate('DashboardHelpMetadata')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/libraries/nfo' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('TabNfoSettings')} secondary={globalize.translate('DashboardHelpNfo')} />
                    </ListItemLink>
                </List>
            </Collapse>
            <ListItem disablePadding>
                <ListItemButton onClick={onPlaybackSectionClick} sx={{ opacity: isSearching(query) && !isInPlaybackSection ? 0.35 : 1 }}>
                    <ListItemIcon>
                        <PlayCircle />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('TitlePlayback')} secondary={globalize.translate('DashboardHelpPlaybackGroup')} />
                    {showPlaybackSection ? <ExpandLess /> : <ExpandMore />}
                </ListItemButton>
            </ListItem>
            <Collapse in={showPlaybackSection} timeout='auto' unmountOnExit>
                <List component='div' disablePadding>
                    <ListItemLink to='/dashboard/playback/transcoding' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('Transcoding')} secondary={globalize.translate('DashboardHelpTranscoding')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/playback/resume' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('ButtonResume')} secondary={globalize.translate('DashboardHelpResume')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/playback/streaming' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('TabStreaming')} secondary={globalize.translate('DashboardHelpStreaming')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/playback/trickplay' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('Trickplay')} secondary={globalize.translate('DashboardHelpTrickplay')} />
                    </ListItemLink>
                    <ListItemLink to='/dashboard/playback/introskipper' sx={{ pl: 4 }}>
                        <ListItemText inset primary={globalize.translate('IntroSkipper')} secondary={globalize.translate('DashboardHelpIntroSkipper')} />
                    </ListItemLink>
                </List>
            </Collapse>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/livetv'>
                    <ListItemIcon>
                        <LiveTv />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('LiveTV')} secondary={globalize.translate('DashboardHelpLiveTv')} />
                </ListItemLink>
            </ListItem>
            <ListItem disablePadding>
                <ListItemLink to='/dashboard/livetv/recordings'>
                    <ListItemIcon>
                        <Dvr />
                    </ListItemIcon>
                    <ListItemText primary={globalize.translate('HeaderDVR')} secondary={globalize.translate('DashboardHelpDvr')} />
                </ListItemLink>
            </ListItem>
        </List>
    );
};

export default MediaDrawerSection;
