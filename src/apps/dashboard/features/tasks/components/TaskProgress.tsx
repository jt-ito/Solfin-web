import React, { FunctionComponent } from 'react';
import { TaskProps } from '../types/taskProps';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { formatDistance } from 'date-fns';

import { useLocale } from 'hooks/useLocale';
import globalize from 'lib/globalize';

const TICKS_PER_MS = 10000;

const TaskProgress: FunctionComponent<TaskProps> = ({ task }: TaskProps) => {
    const { dateFnsLocale } = useLocale();
    const progress = task.CurrentProgressPercentage;
    // Not in the SDK: the estimate is an addition of our server
    const remaining = (task as { EstimatedRemainingTicks?: number | null }).EstimatedRemainingTicks;
    const timeLeft = remaining == null ?
        globalize.translate('ProgressEstimating') :
        globalize.translate('ProgressRemaining', formatDistance(0, remaining / TICKS_PER_MS, { locale: dateFnsLocale }));

    return (
        <Box
            sx={{
                display: 'flex',
                alignItems: 'center',
                height: '1.2rem',
                mr: 2,
                minWidth: '170px'
            }}
        >
            {progress != null ? (
                <>
                    <Box sx={{ width: '100%', mr: 1 }}>
                        <LinearProgress variant='determinate' value={progress} />
                    </Box>
                    <Box>
                        <Typography
                            variant='body1'
                            noWrap
                        >
                            {`${Math.round(progress)}%`}
                            {` · ${timeLeft}`}
                        </Typography>
                    </Box>
                </>
            ) : (
                <>
                    <Box sx={{ width: '100%', mr: 1 }}>
                        <LinearProgress />
                    </Box>
                    <Typography variant='body1' noWrap>{timeLeft}</Typography>
                </>
            )}
        </Box>
    );
};

export default TaskProgress;
