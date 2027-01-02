import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import DownloadIcon from '@mui/icons-material/Download';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import SettingsIcon from '@mui/icons-material/Settings';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { FC, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import { getArrOverview, type ArrOverview } from 'scripts/arr';

import './arr.scss';

const getServiceBadgeStyle = (service: string) => {
    const isSonarr = service.toLowerCase() === 'sonarr';
    return isSonarr ?
        {
            backgroundColor: 'rgba(56, 189, 248, 0.14)',
            color: '#7dd3fc',
            border: '1px solid rgba(56, 189, 248, 0.32)'
        } :
        {
            backgroundColor: 'rgba(251, 191, 36, 0.14)',
            color: '#fcd34d',
            border: '1px solid rgba(251, 191, 36, 0.32)'
        };
};

const getQueueItemStyle = (status?: string, problem?: boolean) => {
    const isCompleted = status?.trim().toLowerCase() === 'completed';
    if (isCompleted) {
        return {
            isCompleted: true,
            isProblem: false,
            border: '1px solid rgba(74, 222, 128, 0.45)',
            accentColor: '#4ade80',
            barColor: '#4ade80',
            statusColor: '#4ade80'
        };
    }
    if (problem) {
        return {
            isCompleted: false,
            isProblem: true,
            border: '1px solid rgba(239, 68, 68, 0.45)',
            accentColor: '#fca5a5',
            barColor: '#f87171',
            statusColor: '#fca5a5'
        };
    }
    return {
        isCompleted: false,
        isProblem: false,
        border: '1px solid rgba(255, 255, 255, 0.06)',
        accentColor: '#b4a5f8',
        barColor: '#b4a5f8',
        statusColor: 'text.secondary'
    };
};

const ArrPage: FC = () => {
    const { user } = useApi();
    const [ overview, setOverview ] = useState<ArrOverview>();
    const [ failed, setFailed ] = useState(false);
    const [ refreshing, setRefreshing ] = useState(false);

    const loadOverview = useCallback(() => {
        setRefreshing(true);
        getArrOverview()
            .then(data => {
                setOverview(data);
                setFailed(false);
            })
            .catch(err => {
                console.error('[arr] could not load', err);
                setFailed(true);
            })
            .finally(() => setRefreshing(false));
    }, []);

    useEffect(() => {
        loadOverview();
    }, [ loadOverview ]);

    if (!overview && !failed) return <Loading />;

    const locale = globalize.getCurrentLocale();
    const isAdmin = Boolean(user?.Policy?.IsAdministrator);

    return (
        <Page
            id='arrPage'
            title={globalize.translate('ArrDownloads')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <Box sx={{ boxSizing: 'border-box', maxWidth: 1200, width: '100%', mx: 'auto', px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 }, pb: 6 }}>
                <Stack spacing={3}>
                    <Box
                        sx={{
                            p: { xs: 2, sm: 2.5 },
                            borderRadius: '18px',
                            background: 'linear-gradient(135deg, rgba(180, 165, 248, 0.1) 0%, rgba(19, 19, 26, 0.92) 60%)',
                            border: '1px solid rgba(255, 255, 255, 0.09)'
                        }}
                    >
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent='space-between'
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            spacing={2}
                        >
                            <Box>
                                <Typography variant='h1' sx={{ fontSize: { xs: '1.5rem', sm: '1.85rem' }, fontWeight: 700, m: 0 }}>
                                    {globalize.translate('ArrDownloads')}
                                </Typography>
                                <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5 }}>
                                    Active download queue and upcoming releases from Sonarr &amp; Radarr.
                                </Typography>
                            </Box>

                            <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap' useFlexGap>
                                {overview?.Enabled && (
                                    <>
                                        <Chip
                                            size='small'
                                            icon={<DownloadIcon sx={{ fontSize: '0.95rem !important' }} />}
                                            label={`${overview.Queue.length} Downloading`}
                                            sx={{
                                                fontWeight: 600,
                                                backgroundColor: 'rgba(180, 165, 248, 0.16)',
                                                color: '#b4a5f8',
                                                border: '1px solid rgba(180, 165, 248, 0.3)'
                                            }}
                                        />
                                        <Chip
                                            size='small'
                                            icon={<CalendarTodayIcon sx={{ fontSize: '0.9rem !important' }} />}
                                            label={`${overview.Upcoming.length} Upcoming`}
                                            sx={{
                                                fontWeight: 600,
                                                backgroundColor: '#14131c',
                                                color: 'rgba(244, 244, 247, 0.85)',
                                                border: '1px solid rgba(255, 255, 255, 0.1)'
                                            }}
                                        />
                                        <Button
                                            size='small'
                                            variant='outlined'
                                            startIcon={<RefreshIcon />}
                                            onClick={loadOverview}
                                            disabled={refreshing}
                                        >
                                            Refresh
                                        </Button>
                                    </>
                                )}
                                {isAdmin && (
                                    <Button
                                        component={Link}
                                        to='/dashboard/settings'
                                        size='small'
                                        variant='outlined'
                                        startIcon={<SettingsIcon />}
                                    >
                                        Settings
                                    </Button>
                                )}
                            </Stack>
                        </Stack>
                    </Box>

                    {(failed || !overview?.Enabled) && (
                        <Box
                            sx={{
                                p: { xs: 3, sm: 4 },
                                borderRadius: '16px',
                                backgroundColor: '#14131c',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                textAlign: 'center',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 2
                            }}
                        >
                            <Box
                                sx={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: '16px',
                                    backgroundColor: 'rgba(180, 165, 248, 0.14)',
                                    color: '#b4a5f8',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                <CloudDownloadIcon fontSize='large' />
                            </Box>
                            <Typography color='text.secondary' sx={{ maxWidth: 460 }}>
                                {globalize.translate('ArrOff')}
                            </Typography>
                            {isAdmin && (
                                <Button component={Link} to='/dashboard/settings' variant='contained' sx={{ fontWeight: 700 }}>
                                    Set up Sonarr &amp; Radarr
                                </Button>
                            )}
                        </Box>
                    )}

                    {overview?.Enabled && (
                        <>
                            {overview.Unreachable.map(name => (
                                <Alert key={name} severity='warning' sx={{ borderRadius: '14px' }}>
                                    {globalize.translate('ArrUnreachable', name)}
                                </Alert>
                            ))}

                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: { xs: '1fr', lg: '1.25fr 1fr' },
                                    gap: 2.5,
                                    alignItems: 'start'
                                }}
                            >
                                <Box
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '16px',
                                        backgroundColor: '#14131c',
                                        border: '1px solid rgba(255, 255, 255, 0.08)'
                                    }}
                                >
                                    <Stack direction='row' justifyContent='space-between' alignItems='center' mb={2}>
                                        <Stack direction='row' spacing={1} alignItems='center'>
                                            <DownloadIcon sx={{ color: '#b4a5f8' }} />
                                            <Typography variant='h2' sx={{ fontSize: '1.1rem', fontWeight: 700, m: 0 }}>
                                                {globalize.translate('ArrDownloading')}
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            size='small'
                                            label={overview.Queue.length}
                                            sx={{ fontWeight: 700, backgroundColor: '#1a1824', color: '#f4f4f7' }}
                                        />
                                    </Stack>

                                    {overview.Queue.length === 0 ? (
                                        <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                                            <Typography variant='body2'>{globalize.translate('ArrNothingDownloading')}</Typography>
                                        </Box>
                                    ) : (
                                        <Stack spacing={1.5}>
                                            {overview.Queue.map(item => {
                                                const pct = Math.min(100, Math.max(0, Math.round(item.Progress)));
                                                const itemStyle = getQueueItemStyle(item.Status, item.Problem);
                                                return (
                                                    <Box
                                                        key={`${item.Service}-${item.Title}`}
                                                        sx={{
                                                            p: 1.75,
                                                            borderRadius: '12px',
                                                            backgroundColor: '#1a1824',
                                                            border: itemStyle.border
                                                        }}
                                                    >
                                                        <Stack spacing={1}>
                                                            <Stack direction='row' justifyContent='space-between' alignItems='flex-start' spacing={1.5}>
                                                                <Box sx={{ minWidth: 0 }}>
                                                                    <Chip
                                                                        size='small'
                                                                        label={item.Service}
                                                                        sx={{
                                                                            height: 20,
                                                                            fontSize: '0.68rem',
                                                                            fontWeight: 700,
                                                                            mb: 0.6,
                                                                            ...getServiceBadgeStyle(item.Service)
                                                                        }}
                                                                    />
                                                                    <Typography fontWeight={600} fontSize='0.94rem' sx={{ color: '#f4f4f7', wordBreak: 'break-word' }}>
                                                                        {item.Title}
                                                                    </Typography>
                                                                </Box>
                                                                <Typography fontWeight={700} fontSize='0.88rem' sx={{ color: itemStyle.accentColor, flexShrink: 0 }}>
                                                                    {`${pct}%`}
                                                                </Typography>
                                                            </Stack>

                                                            <LinearProgress
                                                                variant='determinate'
                                                                value={pct}
                                                                sx={{
                                                                    height: 6,
                                                                    borderRadius: 999,
                                                                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                                                                    '& .MuiLinearProgress-bar': {
                                                                        borderRadius: 999,
                                                                        backgroundColor: itemStyle.barColor
                                                                    }
                                                                }}
                                                            />

                                                            <Stack direction='row' justifyContent='space-between' alignItems='center' spacing={1}>
                                                                <Stack direction='row' spacing={0.5} alignItems='center'>
                                                                    {itemStyle.isCompleted && <CheckCircleOutlineIcon sx={{ fontSize: '0.9rem', color: '#4ade80' }} />}
                                                                    {itemStyle.isProblem && <ErrorOutlineIcon sx={{ fontSize: '0.9rem', color: '#fca5a5' }} />}
                                                                    <Typography variant='caption' sx={{ color: itemStyle.statusColor }}>
                                                                        {item.Status}
                                                                    </Typography>
                                                                </Stack>
                                                                {item.TimeLeft && (
                                                                    <Stack direction='row' spacing={0.5} alignItems='center' sx={{ color: 'text.secondary' }}>
                                                                        <AccessTimeIcon sx={{ fontSize: '0.85rem' }} />
                                                                        <Typography variant='caption'>{item.TimeLeft}</Typography>
                                                                    </Stack>
                                                                )}
                                                            </Stack>
                                                        </Stack>
                                                    </Box>
                                                );
                                            })}
                                        </Stack>
                                    )}
                                </Box>

                                <Box
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '16px',
                                        backgroundColor: '#14131c',
                                        border: '1px solid rgba(255, 255, 255, 0.08)'
                                    }}
                                >
                                    <Stack direction='row' justifyContent='space-between' alignItems='center' mb={2}>
                                        <Stack direction='row' spacing={1} alignItems='center'>
                                            <CalendarTodayIcon sx={{ color: '#b4a5f8' }} />
                                            <Typography variant='h2' sx={{ fontSize: '1.1rem', fontWeight: 700, m: 0 }}>
                                                {globalize.translate('ArrUpcoming')}
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            size='small'
                                            label={overview.Upcoming.length}
                                            sx={{ fontWeight: 700, backgroundColor: '#1a1824', color: '#f4f4f7' }}
                                        />
                                    </Stack>

                                    {overview.Upcoming.length === 0 ? (
                                        <Box sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}>
                                            <Typography variant='body2'>{globalize.translate('ArrNothingUpcoming')}</Typography>
                                        </Box>
                                    ) : (
                                        <Stack divider={<Box sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }} />}>
                                            {overview.Upcoming.map(item => {
                                                const dateObj = new Date(item.Date);
                                                const month = dateObj.toLocaleDateString(locale, { month: 'short' });
                                                const day = dateObj.toLocaleDateString(locale, { day: 'numeric' });
                                                const weekday = dateObj.toLocaleDateString(locale, { weekday: 'short' });

                                                return (
                                                    <Stack
                                                        key={`${item.Service}-${item.Title}-${item.Date}`}
                                                        direction='row'
                                                        alignItems='center'
                                                        spacing={1.75}
                                                        sx={{ py: 1.25 }}
                                                    >
                                                        <Box
                                                            sx={{
                                                                width: 46,
                                                                height: 46,
                                                                borderRadius: '11px',
                                                                backgroundColor: '#1a1824',
                                                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                flexShrink: 0
                                                            }}
                                                        >
                                                            <Typography fontSize='0.64rem' fontWeight={700} sx={{ color: '#b4a5f8', textTransform: 'uppercase', lineHeight: 1 }}>
                                                                {month}
                                                            </Typography>
                                                            <Typography fontSize='0.98rem' fontWeight={800} sx={{ color: '#f4f4f7', lineHeight: 1.15 }}>
                                                                {day}
                                                            </Typography>
                                                        </Box>

                                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                                            <Typography fontWeight={600} fontSize='0.9rem' noWrap sx={{ color: '#f4f4f7' }} title={item.Title}>
                                                                {item.Title}
                                                            </Typography>
                                                            <Stack direction='row' spacing={1} alignItems='center' sx={{ mt: 0.35 }}>
                                                                <Chip
                                                                    size='small'
                                                                    label={item.Service}
                                                                    sx={{
                                                                        height: 18,
                                                                        fontSize: '0.66rem',
                                                                        fontWeight: 700,
                                                                        ...getServiceBadgeStyle(item.Service)
                                                                    }}
                                                                />
                                                                <Typography variant='caption' color='text.secondary'>
                                                                    {weekday}
                                                                </Typography>
                                                            </Stack>
                                                        </Box>
                                                    </Stack>
                                                );
                                            })}
                                        </Stack>
                                    )}
                                </Box>
                            </Box>
                        </>
                    )}
                </Stack>
            </Box>
        </Page>
    );
};

export default ArrPage;
