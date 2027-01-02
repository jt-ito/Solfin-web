import Badge from '@mui/material/Badge';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import LiveTv from '@mui/icons-material/LiveTv';
import React, { type FC, useCallback, useEffect, useState } from 'react';

import prompt from 'components/prompt/prompt';
import toast from 'components/toast/toast';
import { useApi } from 'hooks/useApi';
import { useExtraFlag } from 'hooks/useExtraFlag';
import globalize from 'lib/globalize';
import { getActiveStreams, sendMessage, type ActiveStream } from 'scripts/activeStreams';

import type { ToolButtonProps } from './ToolButtons';

const POLL_MS = 30_000;

/** Header icon for administrators: who is playing or paused, and a button to message them. */
const ActiveStreamsButton: FC<ToolButtonProps> = ({ variant = 'icon', onDrawerClose }) => {
    const { user } = useApi();
    const enabled = useExtraFlag('activeStreams') && Boolean(user?.Policy?.IsAdministrator);
    const [ streams, setStreams ] = useState<ActiveStream[]>([]);
    const [ anchor, setAnchor ] = useState<null | HTMLElement>(null);

    const refresh = useCallback(() => {
        getActiveStreams()
            .then(setStreams)
            .catch(err => console.debug('[activeStreams]', err));
    }, []);

    useEffect(() => {
        if (!enabled) return;

        refresh();
        const timer = setInterval(refresh, POLL_MS);
        return () => clearInterval(timer);
    }, [ enabled, refresh ]);

    const onOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
        event.stopPropagation();
        refresh();
        setAnchor(event.currentTarget);
    }, [ refresh ]);

    const onClose = useCallback(() => setAnchor(null), []);

    const stopPropagation = useCallback((event: React.SyntheticEvent) => {
        event.stopPropagation();
    }, []);

    const onBroadcast = useCallback(() => {
        setAnchor(null);
        onDrawerClose?.();
        // The dialog resolves with the typed text, and rejects when it is cancelled.
        prompt({ title: globalize.translate('ActiveStreamsMessage'), label: globalize.translate('ActiveStreamsMessageLabel') })
            .then((text: string) => {
                if (!text.trim()) return undefined;

                return sendMessage(streams.map(s => s.id), globalize.translate('ActiveStreamsMessageHeader'), text.trim())
                    .then(() => toast(globalize.translate('ActiveStreamsMessageSent', streams.length)));
            })
            .catch((err: unknown) => {
                if (err) console.error('[activeStreams] could not send', err);
            });
    }, [ onDrawerClose, streams ]);

    if (!enabled) return null;

    const icon = (
        <Badge badgeContent={streams.length} color='primary'>
            <LiveTv />
        </Badge>
    );

    const menu = (
        <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={onClose}>
            {streams.length === 0 && (
                <MenuItem disabled>{globalize.translate('ActiveStreamsNone')}</MenuItem>
            )}
            {streams.map(stream => (
                <MenuItem key={stream.id} disableRipple sx={{ cursor: 'default' }}>
                    <ListItemText
                        primary={stream.title}
                        secondary={`${stream.user} · ${stream.device} · ${globalize.translate(stream.paused ? 'ActiveStreamsPaused' : 'ActiveStreamsPlaying')}`}
                    />
                </MenuItem>
            ))}
            {streams.length > 0 && <Divider />}
            {streams.length > 0 && (
                <MenuItem onClick={onBroadcast}>{globalize.translate('ActiveStreamsMessage')}</MenuItem>
            )}
        </Menu>
    );

    if (variant === 'drawer') {
        return (
            <>
                <ListItem disablePadding>
                    <ListItemButton onClick={onOpen} onKeyDown={stopPropagation}>
                        <ListItemIcon>
                            {icon}
                        </ListItemIcon>
                        <ListItemText primary={globalize.translate('ActiveStreams')} />
                    </ListItemButton>
                </ListItem>
                <span role='presentation' onClick={stopPropagation} onKeyDown={stopPropagation}>
                    {menu}
                </span>
            </>
        );
    }

    return (
        <>
            <Tooltip title={globalize.translate('ActiveStreams')}>
                <IconButton
                    size='large'
                    aria-label={globalize.translate('ActiveStreams')}
                    color='inherit'
                    onClick={onOpen}
                >
                    {icon}
                </IconButton>
            </Tooltip>
            {menu}
        </>
    );
};

export default ActiveStreamsButton;
