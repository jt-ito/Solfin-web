import { TaskState } from '@jellyfin/sdk/lib/generated-client/models/task-state';
import { OutboundWebSocketMessageType } from '@jellyfin/sdk/lib/websocket';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import ConfirmDialog from 'components/ConfirmDialog';
import Page from 'components/Page';
import SavedToast from 'apps/dashboard/components/SavedToast';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

import ServerPathWidget from '../components/widgets/ServerPathWidget';
import ServerInfoWidget from '../components/widgets/ServerInfoWidget';
import ActivityLogWidget from '../components/widgets/ActivityLogWidget';
import AlertsLogWidget from '../components/widgets/AlertsLogWidget';
import useShutdownServer from '../features/system/api/useShutdownServer';
import useRestartServer from '../features/system/api/useRestartServer';
import useLiveTasks from '../features/tasks/hooks/useLiveTasks';
import RunningTasksWidget from '../components/widgets/RunningTasksWidget';
import DevicesWidget from '../components/widgets/DevicesWidget';
import { useStartTask } from '../features/tasks/api/useStartTask';
import ItemCountsWidget from '../components/widgets/ItemCountsWidget';

export const Component = () => {
    const { api, __legacyApiClient__ } = useApi();
    const [ isRestartConfirmDialogOpen, setIsRestartConfirmDialogOpen ] = useState(false);
    const [ isShutdownConfirmDialogOpen, setIsShutdownConfirmDialogOpen ] = useState(false);
    const [ restartStatus, setRestartStatus ] = useState<'idle' | 'restarting' | 'online'>('idle');
    const pollTimerRef = useRef<number | null>(null);
    const startTask = useStartTask();
    const restartServer = useRestartServer();
    const shutdownServer = useShutdownServer();
    const queryClient = useQueryClient();

    const { data: tasks } = useLiveTasks({ isHidden: false });

    const librariesTask = useMemo(() => (
        tasks?.find((value) => value.Key === 'RefreshLibrary')
    ), [ tasks ]);

    const promptRestart = useCallback(() => {
        setIsRestartConfirmDialogOpen(true);
    }, []);

    const closeRestartDialog = useCallback(() => {
        setIsRestartConfirmDialogOpen(false);
    }, []);

    const promptShutdown = useCallback(() => {
        setIsShutdownConfirmDialogOpen(true);
    }, []);

    const closeShutdownDialog = useCallback(() => {
        setIsShutdownConfirmDialogOpen(false);
    }, []);

    const onScanLibraries = useCallback(() => {
        const scanLibrariesTask = tasks?.find((value) => value.Key === 'RefreshLibrary');

        if (scanLibrariesTask?.Id) {
            startTask.mutate({
                taskId: scanLibrariesTask.Id
            });
        }
    }, [ startTask, tasks ]);

    const startRestartPolling = useCallback(() => {
        setRestartStatus('restarting');

        if (pollTimerRef.current !== null) {
            window.clearTimeout(pollTimerRef.current);
            pollTimerRef.current = null;
        }

        const pingUrl = __legacyApiClient__?.getUrl('System/Ping');
        if (!pingUrl) {
            return;
        }

        const startedAt = Date.now();
        let sawOffline = false;

        const checkServer = async () => {
            if (Date.now() - startedAt > 120000) {
                setRestartStatus('idle');
                return;
            }

            try {
                const res = await fetch(pingUrl, { cache: 'no-store' });
                if (res.ok && (sawOffline || Date.now() - startedAt > 5000)) {
                    setRestartStatus('online');
                    void queryClient.invalidateQueries();
                    pollTimerRef.current = window.setTimeout(() => {
                        setRestartStatus('idle');
                    }, 6000);
                    return;
                }
            } catch {
                sawOffline = true;
            }

            pollTimerRef.current = window.setTimeout(() => {
                void checkServer();
            }, 1500);
        };

        pollTimerRef.current = window.setTimeout(() => {
            void checkServer();
        }, 2500);
    }, [ __legacyApiClient__, queryClient ]);

    const onRestartConfirm = useCallback(() => {
        restartServer.mutate(undefined, {
            onSuccess: () => {
                startRestartPolling();
            }
        });
        setIsRestartConfirmDialogOpen(false);
    }, [ restartServer, startRestartPolling ]);

    const onShutdownConfirm = useCallback(() => {
        shutdownServer.mutate();
        setIsShutdownConfirmDialogOpen(false);
    }, [shutdownServer]);

    useEffect(() => {
        return () => {
            if (pollTimerRef.current !== null) {
                window.clearTimeout(pollTimerRef.current);
            }
        };
    }, []);

    // Clear the query client when the server restarts or shuts down
    useEffect(() => {
        return api?.subscribe([OutboundWebSocketMessageType.ServerRestarting, OutboundWebSocketMessageType.ServerShuttingDown], (message) => {
            queryClient.clear();
            if (message?.MessageType === OutboundWebSocketMessageType.ServerRestarting) {
                startRestartPolling();
            }
        });
    }, [ api, queryClient, startRestartPolling ]);

    return (
        <Page
            id='dashboardPage'
            title={globalize.translate('TabDashboard')}
            className='mainAnimatedPage type-interior'
        >
            <ConfirmDialog
                open={isRestartConfirmDialogOpen}
                title={globalize.translate('Restart')}
                text={globalize.translate('MessageConfirmRestart')}
                onConfirm={onRestartConfirm}
                onCancel={closeRestartDialog}
                confirmButtonText={globalize.translate('Restart')}
                confirmButtonColor='error'
            />
            <ConfirmDialog
                open={isShutdownConfirmDialogOpen}
                title={globalize.translate('ButtonShutdown')}
                text={globalize.translate('MessageConfirmShutdown')}
                onConfirm={onShutdownConfirm}
                onCancel={closeShutdownDialog}
                confirmButtonText={globalize.translate('ButtonShutdown')}
                confirmButtonColor='error'
            />
            <Box className='content-primary'>
                {restartStatus === 'restarting' && (
                    <Alert
                        severity='info'
                        icon={<CircularProgress size={18} sx={{ color: 'var(--nb-primary, #b4a5f8)' }} />}
                        sx={{
                            mb: 2.5,
                            borderRadius: '14px',
                            backgroundColor: 'rgba(180, 165, 248, 0.12)',
                            border: '1px solid rgba(180, 165, 248, 0.32)',
                            color: '#f4f4f7'
                        }}
                    >
                        Server is restarting… Waiting for it to come back online.
                    </Alert>
                )}
                <SavedToast
                    saved={restartStatus === 'online'}
                    isSubmitting={restartStatus === 'restarting'}
                    message='Server has finished restarting and is back online!'
                />
                <Grid container spacing={3}>
                    <Grid item xs={12} md={7} lg={7} xl={6}>
                        <Stack spacing={3}>
                            <ServerInfoWidget
                                onScanLibrariesClick={onScanLibraries}
                                onRestartClick={promptRestart}
                                onShutdownClick={promptShutdown}
                                isScanning={librariesTask?.State !== TaskState.Idle}
                                isRestarting={restartStatus === 'restarting'}
                            />
                            <ItemCountsWidget />
                            <RunningTasksWidget tasks={tasks} />
                            <DevicesWidget />
                        </Stack>
                    </Grid>
                    <Grid item xs={12} md={5} lg={5} xl={3}>
                        <ActivityLogWidget />
                    </Grid>
                    <Grid item xs={12} md={6} lg={12} xl={3}>
                        <Stack spacing={3}>
                            <AlertsLogWidget />
                            <ServerPathWidget />
                        </Stack>
                    </Grid>
                </Grid>
            </Box>
        </Page>
    );
};

Component.displayName = 'DashboardPage';
