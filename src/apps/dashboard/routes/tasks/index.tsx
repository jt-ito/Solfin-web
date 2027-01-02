import { TaskState } from '@jellyfin/sdk/lib/generated-client/models/task-state';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import React, { useCallback, useState } from 'react';
import Page from 'components/Page';
import globalize from 'lib/globalize';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { getCategories, getTasksByCategory } from '../../features/tasks/utils/tasks';
import Loading from 'components/loading/LoadingComponent';
import Tasks from '../../features/tasks/components/Tasks';
import { DashboardHeader, DashboardSection } from 'apps/dashboard/components/DashboardCard';
import useLiveTasks from 'apps/dashboard/features/tasks/hooks/useLiveTasks';
import { useStartTask } from 'apps/dashboard/features/tasks/api/useStartTask';

export const Component = () => {
    const { data: tasks, isPending } = useLiveTasks({ isHidden: false });
    const startTask = useStartTask();
    const [ isStartingAll, setIsStartingAll ] = useState(false);

    const idleTasks = (tasks ?? []).filter(task => task.Id && task.State === TaskState.Idle);

    const onStartAllClick = useCallback(async () => {
        if (!idleTasks.length || isStartingAll) {
            return;
        }

        setIsStartingAll(true);
        try {
            await Promise.allSettled(
                idleTasks.map(task => startTask.mutateAsync({ taskId: task.Id! }))
            );
        } finally {
            setIsStartingAll(false);
        }
    }, [ idleTasks, isStartingAll, startTask ]);

    if (isPending || !tasks) {
        return <Loading />;
    }

    const categories = getCategories(tasks);

    return (
        <Page
            id='scheduledTasksPage'
            title={globalize.translate('TabScheduledTasks')}
            className='mainAnimatedPage type-interior'
        >
            <Box className='content-primary' sx={{ maxWidth: 1040, width: '100%', mx: 'auto' }}>
                <Stack spacing={2.5} mt={1}>
                    <DashboardHeader
                        title={globalize.translate('TabScheduledTasks')}
                        subtitle={globalize.translate('DashboardHelpTasks')}
                        action={(
                            <Button
                                variant='contained'
                                startIcon={<PlayArrowIcon />}
                                onClick={onStartAllClick}
                                disabled={idleTasks.length === 0 || isStartingAll}
                                loading={isStartingAll}
                                loadingPosition='start'
                                sx={{ flexShrink: 0, fontWeight: 'bold' }}
                            >
                                Start All
                            </Button>
                        )}
                    />
                    {categories.map(category => (
                        <DashboardSection key={category}>
                            <Tasks
                                category={category}
                                tasks={getTasksByCategory(tasks, category)}
                            />
                        </DashboardSection>
                    ))}
                </Stack>
            </Box>
        </Page>
    );
};

Component.displayName = 'TasksPage';
