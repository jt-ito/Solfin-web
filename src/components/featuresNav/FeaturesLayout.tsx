import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import Box from '@mui/material/Box';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Divider from '@mui/material/Divider';
import Icon from '@mui/material/Icon';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { type Theme, ThemeProvider } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import React, { type FC, type PropsWithChildren, type ReactNode, useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import ListItemLink from 'components/ListItemLink';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import { hasSidebar } from './featuresNav';
import { useFeatureNavItems } from './useFeatureNavItems';

import './featuresNav.scss';

const COLLAPSED_WIDTH = 72;
const EXPANDED_WIDTH = 260;

// The tools bring their own tooltips; those must not cover the button next to theirs
const withTooltips = (placement: 'right' | 'bottom') => (theme: Theme): Theme => ({
    ...theme,
    components: { ...theme.components, MuiTooltip: { ...theme.components?.MuiTooltip, defaultProps: { placement } } }
});
const withTooltipsBeside = withTooltips('right');
const withTooltipsBelow = withTooltips('bottom');

interface FeaturesSidebarProps {
    topOffset: string
    tools?: ReactNode
}

const FeaturesSidebar: FC<FeaturesSidebarProps> = ({ topOffset, tools }) => {
    const { pathname } = useLocation();
    const [ expanded, setExpanded ] = useState(false);
    const items = useFeatureNavItems();

    const toggle = useCallback(() => setExpanded(previous => !previous), []);
    const collapse = useCallback(() => setExpanded(false), []);

    // Choosing something, like on the TV, puts the sidebar away again
    useEffect(collapse, [ pathname, collapse ]);

    return (
        <>
            {/* What the page gives up for the folded in sidebar; opened, the sidebar lies over the page */}
            <Box sx={{ width: COLLAPSED_WIDTH, flexShrink: 0 }} />

            <ClickAwayListener onClickAway={collapse}>
                <Box
                    component='nav'
                    className={expanded ? 'featuresSidebar featuresSidebarExpanded' : 'featuresSidebar'}
                    aria-label={globalize.translate('Features')}
                    sx={{
                        // Fixed, so that it does not scroll away with the older pages, which scroll the window
                        position: 'fixed',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        zIndex: theme => theme.zIndex.appBar - 1,
                        width: expanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
                        overflowX: 'hidden',
                        overflowY: 'auto',
                        // Clear of the header, which the page behind sits under in the older layout
                        pt: `calc(${topOffset} + 8px)`,
                        pb: '4.2rem',
                        transition: 'width 0.15s, background-color 0.15s',
                        // The buttons from the header and the pages of the features look alike: same color, same size
                        '& .MuiIconButton-root, & .MuiListItemIcon-root': { color: 'text.secondary' },
                        '& .MuiIconButton-root:hover': { color: 'text.primary' },
                        '& .MuiSvgIcon-root, & .MuiIcon-root': { fontSize: '1.5rem', width: '1em', height: '1em' },
                        borderRight: 1,
                        borderColor: 'divider',
                        // Opened it is see-through, so the page shows behind it
                        backgroundColor: expanded ? 'rgba(16, 16, 16, 0.6)' : 'background.default',
                        backdropFilter: expanded ? 'blur(12px)' : 'none'
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: expanded ? 'flex-end' : 'center', px: 1 }}>
                        <Tooltip title={globalize.translate(expanded ? 'CollapseSidebar' : 'ExpandSidebar')} placement='right'>
                            <IconButton
                                size='small'
                                onClick={toggle}
                                aria-expanded={expanded}
                                aria-label={globalize.translate(expanded ? 'CollapseSidebar' : 'ExpandSidebar')}
                            >
                                {expanded ? <ChevronLeft /> : <ChevronRight />}
                            </IconButton>
                        </Tooltip>
                    </Box>

                    {tools && (
                        <>
                            <Box
                                sx={{
                                    display: 'flex',
                                    flexDirection: expanded ? 'row' : 'column',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: expanded ? 'flex-start' : 'center',
                                    px: expanded ? 1 : 0
                                }}
                            >
                                <ThemeProvider theme={expanded ? withTooltipsBelow : withTooltipsBeside}>{tools}</ThemeProvider>
                            </Box>
                            <Divider sx={{ my: 1 }} />
                        </>
                    )}

                    <List dense>
                        {items.map(item => (
                            <ListItem key={item.path} disablePadding>
                                <Tooltip title={expanded ? '' : globalize.translate(item.label)} placement='right'>
                                    <ListItemLink to={`/${item.path}`} sx={{ px: 1.5, justifyContent: expanded ? 'flex-start' : 'center' }}>
                                        <ListItemIcon sx={{ minWidth: expanded ? 40 : 0 }}>
                                            <Icon>{item.icon}</Icon>
                                        </ListItemIcon>
                                        {expanded && <ListItemText primary={globalize.translate(item.label)} />}
                                    </ListItemLink>
                                </Tooltip>
                            </ListItem>
                        ))}
                    </List>
                </Box>
            </ClickAwayListener>
        </>
    );
};

/** Puts the sidebar of the added features to the left of the pages, folded in to icons until it is opened. */
const FeaturesLayout: FC<PropsWithChildren<{ topOffset?: string, tools?: ReactNode }>> = ({ children, topOffset = '0px', tools }) => {
    const { pathname } = useLocation();
    const { user } = useApi();
    const hasRoom = useMediaQuery((theme: Theme) => theme.breakpoints.up('md'));

    if (!user || !hasRoom || !hasSidebar(pathname)) return <Box sx={{ display: 'contents' }}>{children}</Box>;

    return (
        // The older pages are drawn beside this layout, not inside it: nothing empty here may take their clicks
        <Box
            sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                pointerEvents: 'none',
                '& > *': { pointerEvents: 'auto' },
                '& > :last-child:empty': { pointerEvents: 'none' }
            }}
        >
            <FeaturesSidebar topOffset={topOffset} tools={tools} />
            <Box sx={{ position: 'relative', flexGrow: 1, minWidth: 0, overflowX: 'hidden', overflowY: 'auto' }}>
                {children}
            </Box>
        </Box>
    );
};

export default FeaturesLayout;
