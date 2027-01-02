import ClearIcon from '@mui/icons-material/Clear';
import MovieIcon from '@mui/icons-material/Movie';
import SearchIcon from '@mui/icons-material/Search';
import TvIcon from '@mui/icons-material/Tv';
import WhatshotIcon from '@mui/icons-material/Whatshot';
import { type AlertColor } from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import SeerrResults from 'apps/legacy/features/search/components/SeerrResults';
import Page from 'components/Page';
import ModernToast from 'components/toast/ModernToast';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import { discoverSeerr, getSeerrGenres, requestOnSeerr, searchSeerr, type SeerrDiscoverCategory, type SeerrGenre } from 'scripts/seerr';
import { getOutcomeKey, getOutcomeSeverity, getPosterUrl, getStatusKey, isRequested, isSeerrBlocklisted, type SeerrResult } from 'scripts/seerrFormat';

const SEARCH_DELAY_MS = 350;

type DiscoverSortMode = 'trending' | 'popular' | 'upcoming';
type MediaTypeFilter = 'all' | 'movie' | 'tv';

interface ProviderOption {
    id: string
    label: string
    movieStudioId?: number
    tvNetworkId?: number
}

const SORT_MODES: { id: DiscoverSortMode; label: string; icon?: React.ReactNode }[] = [
    { id: 'trending', label: 'Trending', icon: <WhatshotIcon fontSize='small' /> },
    { id: 'popular', label: 'Popular' },
    { id: 'upcoming', label: 'Upcoming' }
];

const PROVIDER_OPTIONS: ProviderOption[] = [
    { id: 'disney', label: 'Disney', movieStudioId: 2, tvNetworkId: 2739 },
    { id: 'fox', label: 'Fox', movieStudioId: 25, tvNetworkId: 19 },
    { id: 'hbo', label: 'HBO', tvNetworkId: 49 },
    { id: 'netflix', label: 'Netflix', tvNetworkId: 213 },
    { id: 'apple', label: 'Apple TV+', tvNetworkId: 2552 },
    { id: 'prime', label: 'Prime Video', tvNetworkId: 1024 },
    { id: 'hulu', label: 'Hulu', tvNetworkId: 453 },
    { id: 'crunchyroll', label: 'Crunchyroll', tvNetworkId: 1112 },
    { id: 'marvel', label: 'Marvel Studios', movieStudioId: 420 },
    { id: 'pixar', label: 'Pixar', movieStudioId: 3 },
    { id: 'warner', label: 'Warner Bros.', movieStudioId: 174 },
    { id: 'universal', label: 'Universal', movieStudioId: 33 },
    { id: 'paramount', label: 'Paramount', movieStudioId: 4 },
    { id: 'columbia', label: 'Columbia Pictures', movieStudioId: 5 },
    { id: 'a24', label: 'A24', movieStudioId: 41077 },
    { id: 'ghibli', label: 'Studio Ghibli', movieStudioId: 10342 },
    { id: 'amc', label: 'AMC', tvNetworkId: 174 },
    { id: 'fx', label: 'FX', tvNetworkId: 88 },
    { id: 'showtime', label: 'Showtime', tvNetworkId: 67 },
    { id: 'bbc', label: 'BBC', tvNetworkId: 4 }
];

const resolveDiscoverCategory = (sortMode: DiscoverSortMode, mediaFilter: MediaTypeFilter): SeerrDiscoverCategory => {
    if (sortMode === 'upcoming') {
        return mediaFilter === 'tv' ? 'upcoming_tv' : 'upcoming_movies';
    }
    if (mediaFilter === 'movie') return 'movies';
    if (mediaFilter === 'tv') return 'tv';
    return sortMode === 'popular' ? 'movies' : 'trending';
};

const getSortOptions = (isTv: boolean): { value: string; label: string }[] => [
    { value: '', label: 'Default' },
    { value: 'popularity.desc', label: 'Popularity Descending' },
    { value: 'popularity.asc', label: 'Popularity Ascending' },
    { value: 'date.desc', label: isTv ? 'First Air Date Descending' : 'Release Date Descending' },
    { value: 'date.asc', label: isTv ? 'First Air Date Ascending' : 'Release Date Ascending' },
    { value: 'vote_average.desc', label: 'TMDB Rating Descending' },
    { value: 'vote_average.asc', label: 'TMDB Rating Ascending' },
    { value: 'title.asc', label: 'Title (A-Z) Ascending' },
    { value: 'title.desc', label: 'Title (Z-A) Descending' }
];

const getFilterChipSx = (active: boolean) => ({
    px: 0.5,
    fontWeight: 600,
    backgroundColor: active ? 'rgba(180, 165, 248, 0.2)' : '#14131c',
    color: active ? '#b4a5f8' : 'rgba(255, 255, 255, 0.8)',
    border: active ?
        '1px solid rgba(180, 165, 248, 0.55)' :
        '1px solid rgba(255, 255, 255, 0.09)',
    '& .MuiChip-icon': {
        color: active ? '#b4a5f8' : 'rgba(255, 255, 255, 0.65)'
    },
    '&:hover': {
        backgroundColor: active ? 'rgba(180, 165, 248, 0.26)' : '#1a1824'
    }
});

const getStatusStyle = (status?: string) => {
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

const mergeDiscoverItems = (prev: SeerrResult[], next: SeerrResult[], page: number): SeerrResult[] => {
    if (page === 1) return next;
    const seen = new Set(prev.map(item => `${item.MediaType}-${item.TmdbId}`));
    const fresh = next.filter(item => !seen.has(`${item.MediaType}-${item.TmdbId}`));
    return [ ...prev, ...fresh ];
};

interface SeerrDiscoverCardProps {
    item: SeerrResult;
    busy: boolean;
    onRequest: (item: SeerrResult) => void;
}

const SeerrDiscoverCard: FC<SeerrDiscoverCardProps> = ({ item, busy, onRequest }) => {
    const poster = getPosterUrl(item.PosterPath);
    const statusKey = getStatusKey(item.Status);
    const statusStyle = getStatusStyle(item.Status);

    const handleRequestClick = useCallback(() => {
        onRequest(item);
    }, [ item, onRequest ]);

    const detailTo = `/request/${item.MediaType}/${item.TmdbId}`;

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '14px',
                backgroundColor: '#14131c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
                transition: 'transform 0.16s ease, border-color 0.16s ease',
                '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: 'rgba(180, 165, 248, 0.35)'
                }
            }}
        >
            <Box
                component={Link}
                to={detailTo}
                sx={{ position: 'relative', aspectRatio: '2 / 3', backgroundColor: '#1a1824', display: 'block', textDecoration: 'none' }}
            >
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
                    <Box
                        sx={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'rgba(255, 255, 255, 0.25)'
                        }}
                    >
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
                        height: 22,
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: 'rgba(15, 15, 22, 0.82)',
                        color: '#f4f4f7',
                        backdropFilter: 'blur(6px)'
                    }}
                />
            </Box>

            <Stack spacing={1} sx={{ p: 1.5, flex: 1, justifyContent: 'space-between' }}>
                <Box>
                    <Typography
                        component={Link}
                        to={detailTo}
                        fontWeight={700}
                        fontSize='0.92rem'
                        sx={{
                            color: '#f4f4f7',
                            textDecoration: 'none',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            lineHeight: 1.3,
                            '&:hover': {
                                color: '#b4a5f8'
                            }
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

                {statusKey && statusStyle ? (
                    <Chip
                        size='small'
                        label={globalize.translate(statusKey)}
                        sx={{
                            alignSelf: 'flex-start',
                            fontWeight: 600,
                            fontSize: '0.74rem',
                            ...statusStyle
                        }}
                    />
                ) : (
                    <Button
                        variant='contained'
                        size='small'
                        fullWidth
                        disabled={busy}
                        onClick={handleRequestClick}
                        sx={{ fontWeight: 700 }}
                    >
                        {globalize.translate('SeerrRequest')}
                    </Button>
                )}
            </Stack>
        </Box>
    );
};

/** Discover trending/popular/upcoming titles or search Seerr and request missing media. */
const RequestPage: FC = () => {
    const { user } = useApi();
    const [ text, setText ] = useState('');
    const [ query, setQuery ] = useState('');
    const [ ready, setReady ] = useState<boolean>();
    const [ sortMode, setSortMode ] = useState<DiscoverSortMode>('trending');
    const [ mediaFilter, setMediaFilter ] = useState<MediaTypeFilter>('all');
    const [ genres, setGenres ] = useState<SeerrGenre[]>([]);
    const [ selectedGenre, setSelectedGenre ] = useState<number | ''>('');
    const [ selectedProvider, setSelectedProvider ] = useState('');
    const [ sortBy, setSortBy ] = useState('');
    const [ page, setPage ] = useState(1);
    const [ discoverItems, setDiscoverItems ] = useState<SeerrResult[]>([]);
    const [ isDiscoverLoading, setIsDiscoverLoading ] = useState(false);
    const [ toastState, setToastState ] = useState<{ open: boolean; message: string; severity: AlertColor }>({
        open: false,
        message: '',
        severity: 'success'
    });

    const closeToast = useCallback(() => {
        setToastState(prev => ({ ...prev, open: false }));
    }, []);
    const [ busyIds, setBusyIds ] = useState<Set<string>>(() => new Set());

    useEffect(() => {
        searchSeerr('')
            .then(search => setReady(search.Enabled))
            .catch(() => setReady(false));
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setQuery(text), SEARCH_DELAY_MS);
        return () => clearTimeout(timer);
    }, [ text ]);

    const activeProvider = PROVIDER_OPTIONS.find(p => p.id === selectedProvider);
    const compatibleProviders = PROVIDER_OPTIONS.filter(p => {
        if (mediaFilter === 'movie') return Boolean(p.movieStudioId);
        if (mediaFilter === 'tv') return Boolean(p.tvNetworkId);
        return true;
    });

    const genreMediaType: 'movie' | 'tv' = mediaFilter === 'tv' || (mediaFilter === 'all' && activeProvider?.tvNetworkId && !activeProvider.movieStudioId) ? 'tv' : 'movie';

    useEffect(() => {
        if (!ready) return;

        let cancelled = false;
        getSeerrGenres(genreMediaType)
            .then(list => {
                if (!cancelled) setGenres(list ?? []);
            })
            .catch(() => {
                if (!cancelled) setGenres([]);
            });

        return () => {
            cancelled = true;
        };
    }, [ ready, genreMediaType ]);

    useEffect(() => {
        if (!ready) return;

        let cancelled = false;
        setIsDiscoverLoading(true);
        const category = resolveDiscoverCategory(sortMode, mediaFilter);
        const studio = mediaFilter === 'tv' ? undefined : activeProvider?.movieStudioId;
        const network = mediaFilter === 'movie' ? undefined : activeProvider?.tvNetworkId;

        discoverSeerr(category, page, {
            genre: typeof selectedGenre === 'number' ? selectedGenre : undefined,
            studio,
            network,
            sortBy: sortBy || undefined
        })
            .then(res => {
                if (cancelled) return;
                setDiscoverItems(prev => mergeDiscoverItems(prev, res.Results, page));
            })
            .catch(err => console.debug('[seerr] discover failed', err))
            .finally(() => {
                if (!cancelled) setIsDiscoverLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [ ready, sortMode, mediaFilter, page, selectedGenre, activeProvider, sortBy ]);

    const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => setText(event.target.value), []);
    const onClear = useCallback(() => {
        setText('');
        setQuery('');
    }, []);

    const onSortModeClick = useCallback((event: React.MouseEvent<HTMLElement>) => {
        const next = event.currentTarget.dataset.sort as DiscoverSortMode | undefined;
        if (!next || next === sortMode) return;
        setSortMode(next);
        setPage(1);
        setDiscoverItems([]);
    }, [ sortMode ]);

    const onMediaToggle = useCallback((event: React.MouseEvent<HTMLElement>) => {
        const clicked = event.currentTarget.dataset.media as 'movie' | 'tv' | undefined;
        if (!clicked) return;
        const next: MediaTypeFilter = mediaFilter === clicked ? 'all' : clicked;
        const providerIncompatible = activeProvider && (
            (next === 'movie' && !activeProvider.movieStudioId)
            || (next === 'tv' && !activeProvider.tvNetworkId)
        );
        if (providerIncompatible) {
            setSelectedProvider('');
        }
        if (next !== mediaFilter) {
            setSelectedGenre('');
        }
        setMediaFilter(next);
        setPage(1);
        setDiscoverItems([]);
    }, [ activeProvider, mediaFilter ]);

    const onGenreChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        const raw = event.target.value;
        setSelectedGenre(raw === '' ? '' : Number(raw));
        setPage(1);
        setDiscoverItems([]);
    }, []);

    const onProviderChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        setSelectedProvider(event.target.value);
        setPage(1);
        setDiscoverItems([]);
    }, []);

    const onSortByChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        setSortBy(event.target.value);
        setPage(1);
        setDiscoverItems([]);
    }, []);

    const onLoadMore = useCallback(() => setPage(prev => prev + 1), []);

    const onRequest = useCallback(async (item: SeerrResult) => {
        const key = `${item.MediaType}-${item.TmdbId}`;
        setBusyIds(prev => new Set(prev).add(key));
        try {
            const outcome = await requestOnSeerr(item);
            setToastState({
                open: true,
                message: globalize.translate(getOutcomeKey(outcome), item.Title),
                severity: getOutcomeSeverity(outcome)
            });
            if (isRequested(outcome)) {
                setDiscoverItems(prev => prev.map(entry => (
                    entry.MediaType === item.MediaType && entry.TmdbId === item.TmdbId ?
                        { ...entry, Status: 'Requested' } :
                        entry
                )));
            }
        } catch (err) {
            console.error('[seerr] request failed', err);
            setToastState({
                open: true,
                message: globalize.translate('SeerrRequestFailed', item.Title),
                severity: 'error'
            });
        } finally {
            setBusyIds(prev => {
                const next = new Set(prev);
                next.delete(key);
                return next;
            });
        }
    }, []);

    const isSearching = query.trim().length > 0;

    return (
        <Page
            id='requestPage'
            title={globalize.translate('Requests')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <Box
                className='padded-left padded-right padded-bottom-page'
                sx={{ boxSizing: 'border-box', maxWidth: 1360, width: '100%', mx: 'auto', pt: { xs: 2, sm: 3 } }}
            >
                <Box
                    sx={{
                        p: { xs: 2, sm: 2.5 },
                        mb: 3,
                        borderRadius: '18px',
                        background: 'linear-gradient(135deg, rgba(180, 165, 248, 0.1) 0%, rgba(19, 19, 26, 0.92) 60%)',
                        border: '1px solid rgba(255, 255, 255, 0.09)'
                    }}
                >
                    <Stack spacing={2}>
                        <Box>
                            <Typography variant='h1' sx={{ fontSize: { xs: '1.5rem', sm: '1.8rem' }, fontWeight: 700, m: 0 }}>
                                {globalize.translate('Requests')}
                            </Typography>
                            <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5 }}>
                                {globalize.translate('RequestsHelp')}
                            </Typography>
                        </Box>

                        {ready === false && (
                            <Stack spacing={1.5}>
                                <Typography>{globalize.translate('RequestsNotSetUp')}</Typography>
                                {user?.Policy?.IsAdministrator && (
                                    <Button component={Link} to='/dashboard/settings' variant='outlined' sx={{ alignSelf: 'flex-start' }}>
                                        {globalize.translate('RequestsSetUp')}
                                    </Button>
                                )}
                            </Stack>
                        )}

                        {ready && (
                            <TextField
                                fullWidth
                                variant='outlined'
                                size='small'
                                placeholder={globalize.translate('RequestsSearch')}
                                value={text}
                                onChange={onChange}
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        minHeight: 46,
                                        alignItems: 'center',
                                        borderRadius: '12px'
                                    },
                                    '& .MuiOutlinedInput-input': {
                                        py: '11px !important',
                                        lineHeight: 1.4
                                    },
                                    '& .MuiInputAdornment-root': {
                                        marginTop: '0 !important'
                                    }
                                }}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position='start'>
                                                <SearchIcon sx={{ color: 'rgba(255, 255, 255, 0.55)' }} />
                                            </InputAdornment>
                                        ),
                                        endAdornment: text ? (
                                            <InputAdornment position='end'>
                                                <IconButton size='small' onClick={onClear} aria-label='Clear search'>
                                                    <ClearIcon fontSize='small' />
                                                </IconButton>
                                            </InputAdornment>
                                        ) : undefined
                                    }
                                }}
                            />
                        )}
                    </Stack>
                </Box>

                {ready && isSearching && <SeerrResults query={query} mediaTypeFilter={mediaFilter} />}

                {ready && !isSearching && (
                    <Stack spacing={2.5}>
                        <Stack
                            direction={{ xs: 'column', md: 'row' }}
                            spacing={1.5}
                            justifyContent='space-between'
                            alignItems={{ xs: 'stretch', md: 'center' }}
                        >
                            <Stack direction='row' spacing={1} flexWrap='wrap' useFlexGap alignItems='center'>
                                {SORT_MODES.map(mode => (
                                    <Chip
                                        key={mode.id}
                                        data-sort={mode.id}
                                        icon={mode.icon as React.ReactElement | undefined}
                                        label={mode.label}
                                        clickable
                                        onClick={onSortModeClick}
                                        sx={getFilterChipSx(mode.id === sortMode)}
                                    />
                                ))}
                                <Box sx={{ width: '1px', height: 22, backgroundColor: 'rgba(255, 255, 255, 0.12)', mx: 0.25 }} />
                                <Chip
                                    data-media='movie'
                                    icon={<MovieIcon fontSize='small' />}
                                    label='Movies'
                                    clickable
                                    onClick={onMediaToggle}
                                    sx={getFilterChipSx(mediaFilter === 'movie')}
                                />
                                <Chip
                                    data-media='tv'
                                    icon={<TvIcon fontSize='small' />}
                                    label='Series'
                                    clickable
                                    onClick={onMediaToggle}
                                    sx={getFilterChipSx(mediaFilter === 'tv')}
                                />
                            </Stack>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} flexWrap='wrap' useFlexGap>
                                <TextField
                                    select
                                    size='small'
                                    label='Sort By'
                                    value={sortBy}
                                    onChange={onSortByChange}
                                    sx={{ minWidth: { xs: '100%', sm: 210 } }}
                                >
                                    {getSortOptions(genreMediaType === 'tv').map(opt => (
                                        <MenuItem key={opt.value || 'default'} value={opt.value}>
                                            {opt.label}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                <TextField
                                    select
                                    size='small'
                                    label='Network / Studio'
                                    value={selectedProvider}
                                    onChange={onProviderChange}
                                    sx={{ minWidth: { xs: '100%', sm: 195 } }}
                                >
                                    <MenuItem value=''>All Networks &amp; Studios</MenuItem>
                                    {compatibleProviders.map(provider => (
                                        <MenuItem key={provider.id} value={provider.id}>
                                            {provider.label}
                                        </MenuItem>
                                    ))}
                                </TextField>
                                {genres.length > 0 && (
                                    <TextField
                                        select
                                        size='small'
                                        label='Genre'
                                        value={selectedGenre}
                                        onChange={onGenreChange}
                                        sx={{ minWidth: { xs: '100%', sm: 180 } }}
                                    >
                                        <MenuItem value=''>All Genres</MenuItem>
                                        {genres.map(genre => (
                                            <MenuItem key={genre.Id} value={genre.Id}>
                                                {genre.Name}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                )}
                            </Stack>
                        </Stack>

                        {isDiscoverLoading && discoverItems.length === 0 ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                                <CircularProgress />
                            </Box>
                        ) : (
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: {
                                        xs: 'repeat(auto-fill, minmax(150px, 1fr))',
                                        sm: 'repeat(auto-fill, minmax(185px, 1fr))'
                                    },
                                    gap: 2
                                }}
                            >
                                {discoverItems
                                    .filter(item => !isSeerrBlocklisted(user?.Id, item.MediaType, item.TmdbId))
                                    .map(item => {
                                        const key = `${item.MediaType}-${item.TmdbId}`;
                                        return (
                                            <SeerrDiscoverCard
                                                key={key}
                                                item={item}
                                                busy={busyIds.has(key)}
                                                onRequest={onRequest}
                                            />
                                        );
                                    })}
                            </Box>
                        )}

                        {discoverItems.length > 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
                                <Button
                                    variant='outlined'
                                    onClick={onLoadMore}
                                    disabled={isDiscoverLoading}
                                >
                                    {isDiscoverLoading ? 'Loading...' : 'Load more'}
                                </Button>
                            </Box>
                        )}
                    </Stack>
                )}
            </Box>
            <ModernToast
                open={toastState.open}
                message={toastState.message}
                severity={toastState.severity}
                onClose={closeToast}
            />
        </Page>
    );
};

export default RequestPage;
