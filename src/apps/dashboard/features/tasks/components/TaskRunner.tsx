import { TaskState } from '@jellyfin/sdk/lib/generated-client/models/task-state';
import Button from '@mui/material/Button';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import React, { type FunctionComponent, useCallback } from 'react';

import confirm from 'components/confirm/confirm';

import { useStartTask } from '../api/useStartTask';
import useLiveTasks from '../hooks/useLiveTasks';
import TaskProgress from './TaskProgress';

interface TaskRunnerProps {
    taskKey: string
    /** Texts, already translated. */
    runText: string
    redoText: string
    help: string
    redoWarning: string
    /** Makes the next run do what is done already as well. */
    onRedo: () => Promise<unknown>
}

/** Buttons that run a task for what is not done yet, or for everything again. */
const TaskRunner: FunctionComponent<TaskRunnerProps> = ({ taskKey, runText, redoText, help, redoWarning, onRedo }) => {
    const { data: tasks } = useLiveTasks({ isHidden: false });
    const startTask = useStartTask();
    const task = tasks?.find(({ Key }) => Key === taskKey);
    const taskId = task?.Id;

    const onRun = useCallback(() => {
        if (taskId) startTask.mutate({ taskId });
    }, [ startTask, taskId ]);

    const onRunAll = useCallback(() => {
        confirm({ title: redoText, text: redoWarning, confirmText: redoText, primary: 'delete' })
            .then(onRedo)
            .then(onRun)
            .catch(() => { /* It was cancelled */ });
    }, [ onRedo, onRun, redoText, redoWarning ]);

    const isDisabled = !task || task.State !== TaskState.Idle;

    return (
        <div>
            <Stack direction='row' spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Button size='large' variant='outlined' onClick={onRun} disabled={isDisabled}>{runText}</Button>
                <Button size='large' variant='text' color='error' onClick={onRunAll} disabled={isDisabled}>{redoText}</Button>
                {task?.State === TaskState.Running && <TaskProgress task={task} />}
            </Stack>
            <FormHelperText>{help}</FormHelperText>
        </div>
    );
};

export default TaskRunner;
