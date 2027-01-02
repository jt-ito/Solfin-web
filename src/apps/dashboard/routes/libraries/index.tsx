import React, { useCallback, useMemo, useState } from 'react';
import Page from 'components/Page';
import globalize from 'lib/globalize';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useVirtualFolders } from 'apps/dashboard/features/libraries/api/useVirtualFolders';
import useLiveTasks from 'apps/dashboard/features/tasks/hooks/useLiveTasks';
import { useStartTask } from 'apps/dashboard/features/tasks/api/useStartTask';
import TaskProgress from 'apps/dashboard/features/tasks/components/TaskProgress';
import { TaskState } from '@jellyfin/sdk/lib/generated-client/models/task-state';
import Grid from '@mui/material/Grid';
import LibraryCard from 'apps/dashboard/features/libraries/components/LibraryCard';
import Loading from 'components/loading/LoadingComponent';
import MediaLibraryCreator from 'components/mediaLibraryCreator/mediaLibraryCreator';
import getCollectionTypeOptions from 'apps/dashboard/features/libraries/utils/collectionTypeOptions';
import RefreshIcon from '@mui/icons-material/Refresh';
import Add from '@mui/icons-material/Add';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import SearchIcon from '@mui/icons-material/Search';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import Alert from '@mui/material/Alert';
import { useApi } from 'hooks/useApi';
import { invalidateVirtualFolders } from 'apps/dashboard/features/libraries/api/invalidateVirtualFolders';

export const Component = () => {
    const { user } = useApi();
    const { data: virtualFolders, isPending: isVirtualFoldersPending, isError: isVirtualFoldersError } = useVirtualFolders();
    const startTask = useStartTask();
    const { data: tasks, isPending: isLiveTasksPending } = useLiveTasks({ isHidden: false });
    const [ searchQuery, setSearchQuery ] = useState('');

    const librariesTask = useMemo(() => (
        tasks?.find((value) => value.Key === 'RefreshLibrary')
    ), [ tasks ]);

    const totalLocations = useMemo(() => (
        (virtualFolders || []).reduce((sum, folder) => sum + (folder.Locations?.length || 0), 0)
    ), [ virtualFolders ]);

    const filteredFolders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) {
            return virtualFolders || [];
        }

        return (virtualFolders || []).filter((folder) => {
            const nameMatch = (folder.Name || '').toLowerCase().includes(q);
            const pathMatch = (folder.Locations || []).some((loc) => loc.toLowerCase().includes(q));
            return nameMatch || pathMatch;
        });
    }, [ searchQuery, virtualFolders ]);

    const showMediaLibraryCreator = useCallback(() => {
        const mediaLibraryCreator = new MediaLibraryCreator({
            collectionTypeOptions: getCollectionTypeOptions(),
            refresh: true
        }) as Promise<boolean>;

        void mediaLibraryCreator.then((hasChanges: boolean) => {
            if (hasChanges) invalidateVirtualFolders(user);
        });
    }, [ user ]);

    const onScanLibraries = useCallback(() => {
        if (librariesTask?.Id) {
            startTask.mutate({
                taskId: librariesTask.Id
            });
        }
    }, [ startTask, librariesTask ]);

    const onSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
    }, []);

    if (isVirtualFoldersPending || isLiveTasksPending) return <Loading />;

    const isScanning = Boolean(librariesTask && librariesTask.State !== TaskState.Idle);

    return (
        <Page
            id='mediaLibraryPage'
            title={globalize.translate('HeaderLibraries')}
            className='mainAnimatedPage type-interior'
        >
            <Box className='content-primary' sx={{ maxWidth: 1200, width: '100%', mx: 'auto' }}>
                {isVirtualFoldersError ? (
                    <Alert severity='error'>{globalize.translate('LibrariesLoadError')}</Alert>
                ) : (
                    <Stack spacing={3} mt={2}>
                        <Box
                            sx={{
                                p: { xs: 2.25, sm: 3 },
                                borderRadius: '18px',
                                background: 'linear-gradient(135deg, rgba(180, 165, 248, 0.1) 0%, rgba(19, 19, 26, 0.92) 60%)',
                                border: '1px solid rgba(255, 255, 255, 0.09)',
                                backdropFilter: 'blur(18px)'
                            }}
                        >
                            <Stack
                                direction={{ xs: 'column', md: 'row' }}
                                justifyContent='space-between'
                                alignItems={{ xs: 'flex-start', md: 'center' }}
                                spacing={2}
                            >
                                <Box>
                                    <Stack direction='row' alignItems='center' spacing={1.25} flexWrap='wrap'>
                                        <Typography variant='h1' sx={{ fontSize: { xs: '1.6rem', sm: '1.9rem' }, fontWeight: 700, m: 0 }}>
                                            {globalize.translate('HeaderLibraries')}
                                        </Typography>
                                        <Chip
                                            size='small'
                                            icon={<VideoLibraryIcon sx={{ fontSize: '0.95rem !important' }} />}
                                            label={`${virtualFolders?.length || 0} Libraries`}
                                            sx={{
                                                bgcolor: 'rgba(180, 165, 248, 0.16)',
                                                color: 'var(--nb-primary, #b4a5f8)',
                                                border: '1px solid rgba(180, 165, 248, 0.28)',
                                                fontWeight: 600
                                            }}
                                        />
                                        <Chip
                                            size='small'
                                            icon={<FolderOpenIcon sx={{ fontSize: '0.95rem !important' }} />}
                                            label={`${totalLocations} Folders`}
                                            sx={{
                                                bgcolor: 'rgba(255, 255, 255, 0.06)',
                                                color: 'rgba(255, 255, 255, 0.82)',
                                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                                fontWeight: 500
                                            }}
                                        />
                                    </Stack>
                                    <Typography color='text.secondary' sx={{ mt: 0.75, fontSize: '0.92rem' }}>
                                        {globalize.translate('DashboardHelpLibraries')}
                                    </Typography>
                                </Box>

                                <Stack direction='row' alignItems='center' spacing={1.25} flexWrap='wrap'>
                                    <Button
                                        variant='contained'
                                        startIcon={<Add />}
                                        onClick={showMediaLibraryCreator}
                                        sx={{
                                            justifyContent: 'center',
                                            borderRadius: '999px',
                                            px: 2.25,
                                            fontWeight: 700,
                                            textTransform: 'none',
                                            '& .MuiButton-startIcon': { mr: 0.75, ml: 0 }
                                        }}
                                    >
                                        {globalize.translate('ButtonAddMediaLibrary')}
                                    </Button>
                                    <Button
                                        onClick={onScanLibraries}
                                        startIcon={<RefreshIcon />}
                                        loading={isScanning}
                                        loadingPosition='start'
                                        variant='outlined'
                                        sx={{
                                            justifyContent: 'center',
                                            borderRadius: '999px',
                                            px: 2,
                                            fontWeight: 600,
                                            textTransform: 'none',
                                            '& .MuiButton-startIcon': { mr: 0.75, ml: 0 }
                                        }}
                                    >
                                        {globalize.translate('ButtonScanAllLibraries')}
                                    </Button>
                                </Stack>
                            </Stack>

                            {(librariesTask && librariesTask.State == TaskState.Running) && (
                                <Box sx={{ mt: 2 }}>
                                    <TaskProgress task={librariesTask} />
                                </Box>
                            )}

                            {(virtualFolders?.length || 0) > 1 && (
                                <Box sx={{ mt: 2.25, maxWidth: 360 }}>
                                    <TextField
                                        variant='outlined'
                                        size='small'
                                        fullWidth
                                        hiddenLabel
                                        value={searchQuery}
                                        onChange={onSearchChange}
                                        placeholder='Filter libraries or folder paths...'
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <InputAdornment position='start'>
                                                        <SearchIcon sx={{ fontSize: '1.1rem', color: 'rgba(255, 255, 255, 0.5)' }} />
                                                    </InputAdornment>
                                                )
                                            }
                                        }}
                                    />
                                </Box>
                            )}
                        </Box>

                        <Box>
                            <Grid container spacing={2.25}>
                                {filteredFolders.map(virtualFolder => (
                                    <Grid
                                        key={virtualFolder?.ItemId}
                                        item
                                        xs={12}
                                        sm={6}
                                        md={4}
                                        lg={3}
                                    >
                                        <LibraryCard
                                            virtualFolder={virtualFolder}
                                        />
                                    </Grid>
                                ))}
                            </Grid>
                        </Box>
                    </Stack>
                )}
            </Box>
        </Page>
    );
};

Component.displayName = 'LibrariesPage';
