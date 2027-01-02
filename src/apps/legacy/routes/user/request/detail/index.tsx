import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BlockIcon from '@mui/icons-material/Block';
import DownloadIcon from '@mui/icons-material/Download';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import MovieIcon from '@mui/icons-material/Movie';
import PersonIcon from '@mui/icons-material/Person';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import TuneIcon from '@mui/icons-material/Tune';
import TvIcon from '@mui/icons-material/Tv';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import Alert, { type AlertColor } from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type FC, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import Page from 'components/Page';
import ModernToast from 'components/toast/ModernToast';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import {
    getSeerrDetails,
    getSeerrRequestOptions,
    requestOnSeerr,
    type SeerrDetails,
    type SeerrRequestParams,
    type SeerrServiceServer
} from 'scripts/seerr';
import {
    getBackdropUrl,
    getOutcomeKey,
    getOutcomeSeverity,
    getPosterUrl,
    getStatusKey,
    isRequested,
    isSeerrBlocklisted,
    toggleSeerrBlocklist,
    type SeerrResult
} from 'scripts/seerrFormat';

const formatCurrency = (amount?: number) => {
    if (!amount || amount <= 0) return undefined;
    return `$${amount.toLocaleString('en-US')}`;
};

const formatFreeSpace = (bytes?: number) => {
    if (!bytes || bytes <= 0) return '';
    const tb = bytes / (1024 ** 4);
    if (tb >= 1) return ` (${tb.toFixed(2)} TB)`;
    const gb = bytes / (1024 ** 3);
    return ` (${gb.toFixed(1)} GB)`;
};

const buildMetaText = (details?: SeerrDetails): string => {
    if (!details) return '';
    const parts: string[] = [];
    if (details.RuntimeMinutes) parts.push(`${details.RuntimeMinutes} min`);
    if (details.Genres?.length) parts.push(details.Genres.join(', '));
    return parts.join(' • ');
};

const buildInfoRows = (details?: SeerrDetails): { label: string; value: string }[] => {
    if (!details) return [];
    const rows: { label: string; value: string }[] = [];
    const budgetText = formatCurrency(details.Budget);
    if (details.ReleaseStatus) rows.push({ label: 'Status', value: details.ReleaseStatus });
    if (details.ReleaseDate) rows.push({ label: 'Release Date', value: details.ReleaseDate });
    if (budgetText) rows.push({ label: 'Budget', value: budgetText });
    if (details.OriginalLanguage) rows.push({ label: 'Original Language', value: details.OriginalLanguage.toUpperCase() });
    if (details.Countries?.length) rows.push({ label: 'Production Country', value: details.Countries.join(', ') });
    if (details.Studios?.length) rows.push({ label: 'Studios', value: details.Studios.join(', ') });
    return rows;
};

interface SeerrTitleRowProps {
    title: string;
    items: SeerrResult[];
}

const SeerrTitleRow: FC<SeerrTitleRowProps> = ({ title, items }) => {
    if (!items.length) return null;

    return (
        <Box>
            <Typography variant='h2' sx={{ fontSize: '1.25rem', fontWeight: 700, mb: 1.5, mt: 0 }}>
                {title}
            </Typography>
            <Box
                sx={{
                    display: 'flex',
                    gap: 2,
                    overflowX: 'auto',
                    pb: 1.5
                }}
            >
                {items.map(item => {
                    const poster = getPosterUrl(item.PosterPath);
                    const to = `/request/${item.MediaType}/${item.TmdbId}`;
                    return (
                        <Box
                            key={`${item.MediaType}-${item.TmdbId}`}
                            component={Link}
                            to={to}
                            sx={{
                                width: 155,
                                flexShrink: 0,
                                textDecoration: 'none',
                                borderRadius: '14px',
                                backgroundColor: '#14131c',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                overflow: 'hidden',
                                transition: 'transform 0.16s ease, border-color 0.16s ease',
                                '&:hover': {
                                    transform: 'translateY(-2px)',
                                    borderColor: 'rgba(180, 165, 248, 0.45)'
                                }
                            }}
                        >
                            <Box sx={{ position: 'relative', aspectRatio: '2 / 3', backgroundColor: '#1a1824' }}>
                                {poster ? (
                                    <Box
                                        component='img'
                                        src={poster}
                                        alt={item.Title}
                                        loading='lazy'
                                        referrerPolicy='no-referrer'
                                        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                    />
                                ) : (
                                    <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.25)' }}>
                                        {item.MediaType === 'tv' ? <TvIcon fontSize='large' /> : <MovieIcon fontSize='large' />}
                                    </Box>
                                )}
                                <Chip
                                    size='small'
                                    label={globalize.translate(item.MediaType === 'tv' ? 'Series' : 'Movie')}
                                    sx={{
                                        position: 'absolute',
                                        top: 8,
                                        left: 8,
                                        height: 20,
                                        fontSize: '0.66rem',
                                        fontWeight: 700,
                                        backgroundColor: 'rgba(15, 15, 22, 0.84)',
                                        color: '#f4f4f7'
                                    }}
                                />
                            </Box>
                            <Box sx={{ p: 1.25 }}>
                                <Typography
                                    fontWeight={700}
                                    fontSize='0.86rem'
                                    sx={{
                                        color: '#f4f4f7',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden',
                                        lineHeight: 1.25
                                    }}
                                >
                                    {item.Title}
                                </Typography>
                                {item.Year && (
                                    <Typography variant='caption' color='text.secondary'>
                                        {item.Year}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    );
                })}
            </Box>
        </Box>
    );
};

const getStatusChipStyle = (status?: string) => {
    switch (status) {
        case 'Available':
            return { backgroundColor: 'rgba(74, 222, 128, 0.16)', color: '#4ade80', border: '1px solid rgba(74, 222, 128, 0.35)' };
        case 'Partial':
            return { backgroundColor: 'rgba(251, 191, 36, 0.16)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.35)' };
        case 'Requested':
            return { backgroundColor: 'rgba(180, 165, 248, 0.16)', color: '#b4a5f8', border: '1px solid rgba(180, 165, 248, 0.35)' };
        default:
            return null;
    }
};

interface SeerrAdvancedDialogProps {
    open: boolean
    mediaType: 'movie' | 'tv'
    title?: string
    loading: boolean
    submitting: boolean
    servers: SeerrServiceServer[]
    selectedServerId: number | ''
    selectedProfileId: number | ''
    selectedRootFolder: string
    onClose: () => void
    onServerChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    onProfileChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    onRootFolderChange: (event: React.ChangeEvent<HTMLInputElement>) => void
    onSubmit: () => void
}

const SeerrAdvancedDialog: FC<SeerrAdvancedDialogProps> = ({
    open,
    mediaType,
    title,
    loading,
    submitting,
    servers,
    selectedServerId,
    selectedProfileId,
    selectedRootFolder,
    onClose,
    onServerChange,
    onProfileChange,
    onRootFolderChange,
    onSubmit
}) => {
    const selectedServer = servers.find(s => s.Id === selectedServerId);

    return (
        <Dialog open={open} onClose={onClose} maxWidth='xs' fullWidth>
            <DialogTitle sx={{ pb: 0.5 }}>
                {mediaType === 'tv' ? 'Request Series' : 'Request Movie'}
                {title && (
                    <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5, fontWeight: 500 }}>
                        {title}
                    </Typography>
                )}
            </DialogTitle>
            <DialogContent>
                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                        <CircularProgress size={28} />
                    </Box>
                ) : (
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        <Alert severity='info' sx={{ borderRadius: '12px' }}>
                            {servers.length ?
                                'Choose the destination server, quality profile, and root folder in Seerr.' :
                                'No server choices for your Seerr account. The request uses the defaults.'}
                        </Alert>
                        <TextField
                            select
                            label='Destination Server'
                            value={selectedServerId}
                            onChange={onServerChange}
                            fullWidth
                            disabled={servers.length === 0}
                        >
                            {servers.map(server => (
                                <MenuItem key={server.Id} value={server.Id}>
                                    {server.Name}
                                    {server.IsDefault ? ' (Default)' : ''}
                                    {server.Is4k ? ' (4K)' : ''}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            label='Quality Profile'
                            value={selectedProfileId}
                            onChange={onProfileChange}
                            fullWidth
                            disabled={!selectedServer || selectedServer.Profiles.length === 0}
                        >
                            {(selectedServer?.Profiles ?? []).map(profile => (
                                <MenuItem key={profile.Id} value={profile.Id}>
                                    {profile.Name}
                                    {profile.Id === selectedServer?.ActiveProfileId ? ' (Default)' : ''}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            label='Root Folder'
                            value={selectedRootFolder}
                            onChange={onRootFolderChange}
                            fullWidth
                            disabled={!selectedServer || selectedServer.RootFolders.length === 0}
                        >
                            {(selectedServer?.RootFolders ?? []).map(folder => (
                                <MenuItem key={folder.Id} value={folder.Path}>
                                    {folder.Path}
                                    {formatFreeSpace(folder.FreeSpace)}
                                    {folder.Path === selectedServer?.ActiveDirectory ? ' (Default)' : ''}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Stack>
                )}
            </DialogContent>
            <DialogActions>
                <Button variant='text' onClick={onClose} disabled={submitting}>
                    {globalize.translate('ButtonCancel')}
                </Button>
                <Button
                    variant='contained'
                    onClick={onSubmit}
                    disabled={submitting || loading}
                    sx={{ fontWeight: 700 }}
                >
                    {globalize.translate('SeerrRequest')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

const SeerrDetailPage: FC = () => {
    const { mediaType = 'movie', tmdbId: rawTmdbId } = useParams();
    const tmdbId = Number.parseInt(rawTmdbId ?? '', 10);
    const { user } = useApi();

    const [ details, setDetails ] = useState<SeerrDetails>();
    const [ loading, setLoading ] = useState(true);
    const [ error, setError ] = useState(false);
    const [ requesting, setRequesting ] = useState(false);
    const [ blocklisted, setBlocklisted ] = useState(false);
    const [ requestMenuAnchor, setRequestMenuAnchor ] = useState<HTMLElement | null>(null);
    const [ advancedOpen, setAdvancedOpen ] = useState(false);
    const [ optionsLoading, setOptionsLoading ] = useState(false);
    const [ servers, setServers ] = useState<SeerrServiceServer[]>([]);
    const [ selectedServerId, setSelectedServerId ] = useState<number | ''>('');
    const [ selectedProfileId, setSelectedProfileId ] = useState<number | ''>('');
    const [ selectedRootFolder, setSelectedRootFolder ] = useState('');
    const [ toastState, setToastState ] = useState<{ open: boolean; message: string; severity: AlertColor }>({
        open: false,
        message: '',
        severity: 'success'
    });

    const closeToast = useCallback(() => {
        setToastState(prev => ({ ...prev, open: false }));
    }, []);

    useEffect(() => {
        if (!Number.isFinite(tmdbId) || tmdbId <= 0 || (mediaType !== 'movie' && mediaType !== 'tv')) {
            setError(true);
            setLoading(false);
            return;
        }

        setBlocklisted(isSeerrBlocklisted(user?.Id, mediaType, tmdbId));
        let cancelled = false;
        setLoading(true);
        setError(false);

        getSeerrDetails(mediaType, tmdbId)
            .then(data => {
                if (cancelled) return;
                if (!data.Enabled || !data.Title) {
                    setError(true);
                } else {
                    setDetails(data);
                }
            })
            .catch(() => {
                if (!cancelled) setError(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [ mediaType, tmdbId, user?.Id ]);

    const requestVersion = useCallback(async (params: SeerrRequestParams) => {
        if (!details || requesting) return;
        const is4k = Boolean(params.is4k);
        setRequesting(true);
        try {
            const outcome = await requestOnSeerr({
                MediaType: details.MediaType,
                TmdbId: details.TmdbId,
                Title: details.Title,
                Status: details.Status ?? 'None'
            }, params);
            const label = is4k ? `${details.Title} (4K)` : details.Title;
            setToastState({
                open: true,
                message: globalize.translate(getOutcomeKey(outcome), label),
                severity: getOutcomeSeverity(outcome)
            });
            if (isRequested(outcome)) {
                setDetails(prev => {
                    if (!prev) return prev;
                    return is4k ? { ...prev, Status4k: 'Requested' } : { ...prev, Status: 'Requested' };
                });
            }
        } catch {
            setToastState({
                open: true,
                message: globalize.translate('SeerrRequestFailed', is4k ? `${details.Title} (4K)` : details.Title),
                severity: 'error'
            });
        } finally {
            setRequesting(false);
        }
    }, [ details, requesting ]);

    const onRequestClick = useCallback(() => {
        void requestVersion({ is4k: false });
    }, [ requestVersion ]);

    const onRequest4kClick = useCallback(() => {
        setRequestMenuAnchor(null);
        void requestVersion({ is4k: true });
    }, [ requestVersion ]);

    const onOpenRequestMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
        setRequestMenuAnchor(event.currentTarget);
    }, []);

    const onCloseRequestMenu = useCallback(() => {
        setRequestMenuAnchor(null);
    }, []);

    const applyServerDefaults = useCallback((server?: SeerrServiceServer) => {
        if (!server) {
            setSelectedProfileId('');
            setSelectedRootFolder('');
            return;
        }
        const defaultProfile = server.ActiveProfileId ?? server.Profiles[0]?.Id ?? '';
        const defaultFolder = server.ActiveDirectory ?? server.RootFolders[0]?.Path ?? '';
        setSelectedProfileId(defaultProfile);
        setSelectedRootFolder(defaultFolder);
    }, []);

    const onOpenAdvanced = useCallback(() => {
        if (!details) return;
        setRequestMenuAnchor(null);
        setAdvancedOpen(true);
        setOptionsLoading(true);
        getSeerrRequestOptions(details.MediaType)
            .then(data => {
                const list = data.Servers ?? [];
                setServers(list);
                const preferred = list.find(s => s.IsDefault && !s.Is4k) ?? list[0];
                setSelectedServerId(preferred ? preferred.Id : '');
                applyServerDefaults(preferred);
            })
            .catch(() => {
                setServers([]);
            })
            .finally(() => setOptionsLoading(false));
    }, [ applyServerDefaults, details ]);

    const onCloseAdvanced = useCallback(() => {
        if (!requesting) setAdvancedOpen(false);
    }, [ requesting ]);

    const onServerChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const id = Number(event.target.value);
        setSelectedServerId(id);
        const match = servers.find(s => s.Id === id);
        applyServerDefaults(match);
    }, [ applyServerDefaults, servers ]);

    const onProfileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedProfileId(Number(event.target.value));
    }, []);

    const onRootFolderChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedRootFolder(event.target.value);
    }, []);

    const onSubmitAdvanced = useCallback(async () => {
        const selectedServer = servers.find(s => s.Id === selectedServerId);
        await requestVersion({
            is4k: Boolean(selectedServer?.Is4k),
            serverId: typeof selectedServerId === 'number' ? selectedServerId : undefined,
            profileId: typeof selectedProfileId === 'number' ? selectedProfileId : undefined,
            rootFolder: selectedRootFolder || undefined
        });
        setAdvancedOpen(false);
    }, [ requestVersion, selectedProfileId, selectedRootFolder, selectedServerId, servers ]);

    const onBlocklistClick = useCallback(() => {
        if (!details) return;
        const added = toggleSeerrBlocklist(user?.Id, details.MediaType, details.TmdbId);
        setBlocklisted(added);
        setToastState({
            open: true,
            message: added ? `${details.Title} added to your blocklist.` : `${details.Title} removed from your blocklist.`,
            severity: added ? 'info' : 'success'
        });
    }, [ details, user?.Id ]);

    const poster = getPosterUrl(details?.PosterPath);
    const backdrop = getBackdropUrl(details?.BackdropPath);
    const statusKey = details?.Status ? getStatusKey(details.Status) : undefined;
    const statusStyle = getStatusChipStyle(details?.Status);
    const status4kKey = details?.Status4k && details.Status4k !== 'None' ? getStatusKey(details.Status4k) : undefined;
    const status4kStyle = getStatusChipStyle(details?.Status4k);
    const metaText = buildMetaText(details);
    const infoRows = buildInfoRows(details);
    const hasRatings = Boolean(
        details?.RtCriticsScore || details?.RtAudienceScore || details?.ImdbRating || details?.VoteAverage
    );
    const fallbackIcon = details?.MediaType === 'tv' ? <TvIcon fontSize='large' /> : <MovieIcon fontSize='large' />;

    return (
        <Page
            id='seerrDetailPage'
            title={details?.Title || globalize.translate('Requests')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
        >
            <Box sx={{ boxSizing: 'border-box', maxWidth: 1360, width: '100%', mx: 'auto', px: { xs: 2, sm: 3 }, pb: 6 }}>
                <Box sx={{ pt: 1.5, pb: 1.5 }}>
                    <Button
                        component={Link}
                        to='/request'
                        startIcon={<ArrowBackIcon />}
                        size='small'
                        sx={{ color: 'rgba(255, 255, 255, 0.78)' }}
                    >
                        Back to Seerr
                    </Button>
                </Box>

                {loading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                        <CircularProgress />
                    </Box>
                )}

                {!loading && error && (
                    <Alert severity='error'>Could not load details from Seerr.</Alert>
                )}

                {!loading && !error && details && (
                    <Stack spacing={3}>
                        <Box
                            sx={{
                                position: 'relative',
                                borderRadius: '20px',
                                overflow: 'hidden',
                                border: '1px solid rgba(255, 255, 255, 0.09)',
                                backgroundColor: '#14131c',
                                minHeight: { xs: 280, md: 340 },
                                display: 'flex',
                                alignItems: 'flex-end'
                            }}
                        >
                            {backdrop && (
                                <Box
                                    component='img'
                                    src={backdrop}
                                    alt=''
                                    referrerPolicy='no-referrer'
                                    sx={{
                                        position: 'absolute',
                                        inset: 0,
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        opacity: 0.42
                                    }}
                                />
                            )}
                            <Box
                                sx={{
                                    position: 'absolute',
                                    inset: 0,
                                    background: 'linear-gradient(180deg, rgba(16,15,24,0.28) 0%, rgba(16,15,24,0.88) 65%, #14131c 100%)'
                                }}
                            />

                            <Stack
                                direction={{ xs: 'column', sm: 'row' }}
                                spacing={3}
                                alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
                                justifyContent='space-between'
                                sx={{ position: 'relative', zIndex: 1, width: '100%', p: { xs: 2.25, sm: 3.5 } }}
                            >
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ xs: 'flex-start', sm: 'flex-end' }}>
                                    <Box
                                        sx={{
                                            width: { xs: 115, sm: 150 },
                                            aspectRatio: '2 / 3',
                                            borderRadius: '12px',
                                            overflow: 'hidden',
                                            backgroundColor: '#1a1824',
                                            border: '1px solid rgba(255, 255, 255, 0.14)',
                                            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
                                            flexShrink: 0,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                        }}
                                    >
                                        {poster ? (
                                            <Box
                                                component='img'
                                                src={poster}
                                                alt={details.Title}
                                                referrerPolicy='no-referrer'
                                                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                            />
                                        ) : (
                                            fallbackIcon
                                        )}
                                    </Box>

                                    <Stack spacing={0.75}>
                                        <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap' useFlexGap>
                                            <Chip
                                                size='small'
                                                label={globalize.translate(details.MediaType === 'tv' ? 'Series' : 'Movie')}
                                                sx={{
                                                    height: 22,
                                                    fontSize: '0.72rem',
                                                    fontWeight: 700,
                                                    backgroundColor: 'rgba(180, 165, 248, 0.18)',
                                                    color: '#b4a5f8'
                                                }}
                                            />
                                            {statusKey && statusStyle && (
                                                <Chip
                                                    size='small'
                                                    label={globalize.translate(statusKey)}
                                                    sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, ...statusStyle }}
                                                />
                                            )}
                                            {status4kKey && status4kStyle && (
                                                <Chip
                                                    size='small'
                                                    label={`4K: ${globalize.translate(status4kKey)}`}
                                                    sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, ...status4kStyle }}
                                                />
                                            )}
                                            {blocklisted && (
                                                <Chip
                                                    size='small'
                                                    icon={<BlockIcon sx={{ fontSize: '0.85rem !important' }} />}
                                                    label='Blocklisted'
                                                    sx={{
                                                        height: 22,
                                                        fontSize: '0.72rem',
                                                        fontWeight: 700,
                                                        backgroundColor: 'rgba(239, 68, 68, 0.18)',
                                                        color: '#fca5a5',
                                                        border: '1px solid rgba(239, 68, 68, 0.35)'
                                                    }}
                                                />
                                            )}
                                        </Stack>

                                        <Typography variant='h1' sx={{ fontSize: { xs: '1.55rem', sm: '2.15rem' }, fontWeight: 800, m: 0, lineHeight: 1.15 }}>
                                            {details.Title}
                                            {details.Year && (
                                                <Box component='span' sx={{ fontWeight: 500, color: 'rgba(255, 255, 255, 0.65)', ml: 1 }}>
                                                    ({details.Year})
                                                </Box>
                                            )}
                                        </Typography>

                                        {metaText && (
                                            <Typography variant='body2' sx={{ color: 'rgba(255, 255, 255, 0.72)' }}>
                                                {metaText}
                                            </Typography>
                                        )}
                                    </Stack>
                                </Stack>

                                <Stack direction='row' spacing={1.25} flexWrap='wrap' useFlexGap sx={{ flexShrink: 0 }}>
                                    {details.JellyfinItemId && (
                                        <Button
                                            component={Link}
                                            to={`/details?id=${details.JellyfinItemId}`}
                                            variant='contained'
                                            startIcon={<PlayArrowIcon />}
                                            sx={{ fontWeight: 700 }}
                                        >
                                            Watch
                                        </Button>
                                    )}
                                    {!statusKey && (
                                        <>
                                            <ButtonGroup
                                                variant={details.JellyfinItemId ? 'outlined' : 'contained'}
                                                disabled={requesting}
                                                sx={{
                                                    borderRadius: '999px',
                                                    overflow: 'hidden',
                                                    '& .MuiButtonGroup-firstButton': {
                                                        borderTopRightRadius: '0 !important',
                                                        borderBottomRightRadius: '0 !important',
                                                        borderRight: details.JellyfinItemId ?
                                                            '1px solid rgba(180, 165, 248, 0.35) !important' :
                                                            '1px solid rgba(15, 14, 23, 0.28) !important'
                                                    },
                                                    '& .MuiButtonGroup-lastButton': {
                                                        borderTopLeftRadius: '0 !important',
                                                        borderBottomLeftRadius: '0 !important',
                                                        borderLeft: 'none !important'
                                                    },
                                                    '& .MuiButton-root': { fontWeight: 700 }
                                                }}
                                            >
                                                <Button startIcon={<DownloadIcon />} onClick={onRequestClick}>
                                                    {globalize.translate('SeerrRequest')}
                                                </Button>
                                                <Button
                                                    size='small'
                                                    aria-label='More request options'
                                                    aria-controls={requestMenuAnchor ? 'seerr-request-menu' : undefined}
                                                    aria-haspopup='true'
                                                    aria-expanded={requestMenuAnchor ? 'true' : undefined}
                                                    onClick={onOpenRequestMenu}
                                                    sx={{ px: 1, minWidth: 36 }}
                                                >
                                                    <KeyboardArrowDownIcon fontSize='small' />
                                                </Button>
                                            </ButtonGroup>
                                            <Menu
                                                id='seerr-request-menu'
                                                anchorEl={requestMenuAnchor}
                                                open={Boolean(requestMenuAnchor)}
                                                onClose={onCloseRequestMenu}
                                                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                                            >
                                                {details.Is4kEnabled && (
                                                    <MenuItem onClick={onRequest4kClick} disabled={requesting || Boolean(status4kKey)}>
                                                        <ListItemIcon>
                                                            <DownloadIcon fontSize='small' />
                                                        </ListItemIcon>
                                                        <ListItemText>
                                                            {status4kKey ? `4K: ${globalize.translate(status4kKey)}` : 'Request in 4K'}
                                                        </ListItemText>
                                                    </MenuItem>
                                                )}
                                                <MenuItem onClick={onOpenAdvanced} disabled={requesting}>
                                                    <ListItemIcon>
                                                        <TuneIcon fontSize='small' />
                                                    </ListItemIcon>
                                                    <ListItemText>Advanced options…</ListItemText>
                                                </MenuItem>
                                            </Menu>
                                        </>
                                    )}
                                    {statusKey && details.Is4kEnabled && !status4kKey && (
                                        <Button
                                            variant='outlined'
                                            startIcon={<DownloadIcon />}
                                            onClick={onRequest4kClick}
                                            disabled={requesting}
                                            sx={{ fontWeight: 700 }}
                                        >
                                            Request in 4K
                                        </Button>
                                    )}
                                    <Button
                                        variant='outlined'
                                        startIcon={<VisibilityOffIcon />}
                                        onClick={onBlocklistClick}
                                        sx={{
                                            fontWeight: 600,
                                            borderColor: blocklisted ? 'rgba(239, 68, 68, 0.5)' : 'rgba(255, 255, 255, 0.2)',
                                            color: blocklisted ? '#fca5a5' : 'rgba(255, 255, 255, 0.88)',
                                            backgroundColor: blocklisted ? 'rgba(239, 68, 68, 0.14)' : 'rgba(20, 19, 28, 0.7)'
                                        }}
                                    >
                                        {blocklisted ? 'Blocklisted' : 'Blocklist'}
                                    </Button>
                                </Stack>
                            </Stack>
                        </Box>

                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' },
                                gap: 3,
                                alignItems: 'start'
                            }}
                        >
                            <Stack spacing={3}>
                                {details.Tagline && (
                                    <Typography sx={{ fontStyle: 'italic', fontSize: '1.1rem', color: 'rgba(255, 255, 255, 0.72)' }}>
                                        {details.Tagline}
                                    </Typography>
                                )}

                                {details.Overview && (
                                    <Box
                                        sx={{
                                            p: 2.5,
                                            borderRadius: '16px',
                                            backgroundColor: '#14131c',
                                            border: '1px solid rgba(255, 255, 255, 0.08)'
                                        }}
                                    >
                                        <Typography variant='h2' sx={{ fontSize: '1.08rem', fontWeight: 700, mb: 1, mt: 0 }}>
                                            Overview
                                        </Typography>
                                        <Typography sx={{ color: 'rgba(255, 255, 255, 0.84)', lineHeight: 1.65 }}>
                                            {details.Overview}
                                        </Typography>
                                    </Box>
                                )}

                                {details.Crew.length > 0 && (
                                    <Box
                                        sx={{
                                            p: 2.5,
                                            borderRadius: '16px',
                                            backgroundColor: '#14131c',
                                            border: '1px solid rgba(255, 255, 255, 0.08)'
                                        }}
                                    >
                                        <Typography variant='h2' sx={{ fontSize: '1.08rem', fontWeight: 700, mb: 1.5, mt: 0 }}>
                                            Crew
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' },
                                                gap: 2
                                            }}
                                        >
                                            {details.Crew.map(member => (
                                                <Box key={`${member.Job}-${member.Name}`}>
                                                    <Typography fontSize='0.78rem' fontWeight={700} color='text.secondary'>
                                                        {member.Job}
                                                    </Typography>
                                                    <Typography fontSize='0.94rem' fontWeight={600} sx={{ color: '#f4f4f7' }}>
                                                        {member.Name}
                                                    </Typography>
                                                </Box>
                                            ))}
                                        </Box>
                                    </Box>
                                )}

                                {details.Tags.length > 0 && (
                                    <Box
                                        sx={{
                                            p: 2.5,
                                            borderRadius: '16px',
                                            backgroundColor: '#14131c',
                                            border: '1px solid rgba(255, 255, 255, 0.08)'
                                        }}
                                    >
                                        <Typography variant='h2' sx={{ fontSize: '1.08rem', fontWeight: 700, mb: 1.5, mt: 0 }}>
                                            Tags
                                        </Typography>
                                        <Stack direction='row' spacing={1} flexWrap='wrap' useFlexGap>
                                            {details.Tags.map(tag => (
                                                <Chip
                                                    key={tag}
                                                    size='small'
                                                    icon={<LocalOfferIcon sx={{ fontSize: '0.85rem !important' }} />}
                                                    label={tag}
                                                    sx={{
                                                        backgroundColor: '#1a1824',
                                                        color: 'rgba(244, 244, 247, 0.88)',
                                                        border: '1px solid rgba(255, 255, 255, 0.09)',
                                                        '& .MuiChip-icon': { color: '#b4a5f8' }
                                                    }}
                                                />
                                            ))}
                                        </Stack>
                                    </Box>
                                )}
                            </Stack>

                            <Box
                                sx={{
                                    p: 2.5,
                                    borderRadius: '16px',
                                    backgroundColor: '#14131c',
                                    border: '1px solid rgba(255, 255, 255, 0.08)'
                                }}
                            >
                                <Stack spacing={1.5}>
                                    {hasRatings && details && (
                                        <Stack
                                            direction='row'
                                            spacing={1.5}
                                            flexWrap='wrap'
                                            useFlexGap
                                            sx={{ pb: 1.5, borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
                                        >
                                            {typeof details.RtCriticsScore === 'number' && (
                                                <Chip size='small' label={`RT ${details.RtCriticsScore}%`} sx={{ fontWeight: 700, backgroundColor: '#1a1824' }} />
                                            )}
                                            {typeof details.RtAudienceScore === 'number' && (
                                                <Chip size='small' label={`Audience ${details.RtAudienceScore}%`} sx={{ fontWeight: 700, backgroundColor: '#1a1824' }} />
                                            )}
                                            {details.ImdbRating && (
                                                <Chip size='small' label={`IMDb ${details.ImdbRating}`} sx={{ fontWeight: 700, backgroundColor: 'rgba(251, 191, 36, 0.16)', color: '#fbbf24' }} />
                                            )}
                                            {details.VoteAverage && (
                                                <Chip size='small' label={`TMDb ${Math.round(details.VoteAverage * 10)}%`} sx={{ fontWeight: 700, backgroundColor: 'rgba(180, 165, 248, 0.16)', color: '#b4a5f8' }} />
                                            )}
                                        </Stack>
                                    )}

                                    <Stack divider={<Box sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }} />}>
                                        {infoRows.map(row => (
                                            <Stack key={row.label} direction='row' justifyContent='space-between' spacing={2} sx={{ py: 1 }}>
                                                <Typography fontSize='0.85rem' fontWeight={600} color='text.secondary'>
                                                    {row.label}
                                                </Typography>
                                                <Typography fontSize='0.85rem' fontWeight={600} sx={{ color: '#f4f4f7', textAlign: 'right' }}>
                                                    {row.value}
                                                </Typography>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Stack>
                            </Box>
                        </Box>

                        {details.Cast.length > 0 && (
                            <Box>
                                <Typography variant='h2' sx={{ fontSize: '1.25rem', fontWeight: 700, mb: 1.5, mt: 0 }}>
                                    Cast
                                </Typography>
                                <Box
                                    sx={{
                                        display: 'flex',
                                        gap: 2,
                                        overflowX: 'auto',
                                        pb: 1.5
                                    }}
                                >
                                    {details.Cast.map(person => {
                                        const avatar = getPosterUrl(person.ProfilePath);
                                        return (
                                            <Box
                                                key={`${person.Name}-${person.Character ?? ''}`}
                                                sx={{
                                                    width: 145,
                                                    flexShrink: 0,
                                                    p: 1.75,
                                                    borderRadius: '14px',
                                                    backgroundColor: '#14131c',
                                                    border: '1px solid rgba(255, 255, 255, 0.08)',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    textAlign: 'center',
                                                    gap: 1.25
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: 88,
                                                        height: 88,
                                                        borderRadius: '50%',
                                                        overflow: 'hidden',
                                                        backgroundColor: '#1a1824',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        color: 'rgba(255, 255, 255, 0.3)'
                                                    }}
                                                >
                                                    {avatar ? (
                                                        <Box
                                                            component='img'
                                                            src={avatar}
                                                            alt={person.Name}
                                                            loading='lazy'
                                                            referrerPolicy='no-referrer'
                                                            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                        />
                                                    ) : (
                                                        <PersonIcon fontSize='large' />
                                                    )}
                                                </Box>
                                                <Box sx={{ minWidth: 0, width: '100%' }}>
                                                    <Typography fontWeight={700} fontSize='0.86rem' noWrap sx={{ color: '#f4f4f7' }}>
                                                        {person.Name}
                                                    </Typography>
                                                    {person.Character && (
                                                        <Typography variant='caption' color='text.secondary' noWrap display='block'>
                                                            {person.Character}
                                                        </Typography>
                                                    )}
                                                </Box>
                                            </Box>
                                        );
                                    })}
                                </Box>
                            </Box>
                        )}

                        <SeerrTitleRow title='Recommendations' items={details.Recommendations} />
                        <SeerrTitleRow title='Similar Titles' items={details.Similar} />
                    </Stack>
                )}
            </Box>
            <SeerrAdvancedDialog
                open={advancedOpen}
                mediaType={details?.MediaType ?? 'movie'}
                title={details?.Title}
                loading={optionsLoading}
                submitting={requesting}
                servers={servers}
                selectedServerId={selectedServerId}
                selectedProfileId={selectedProfileId}
                selectedRootFolder={selectedRootFolder}
                onClose={onCloseAdvanced}
                onServerChange={onServerChange}
                onProfileChange={onProfileChange}
                onRootFolderChange={onRootFolderChange}
                onSubmit={onSubmitAdvanced}
            />
            <ModernToast
                open={toastState.open}
                message={toastState.message}
                severity={toastState.severity}
                onClose={closeToast}
            />
        </Page>
    );
};

export default SeerrDetailPage;
