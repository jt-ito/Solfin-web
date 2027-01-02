import Alert from '@mui/material/Alert/Alert';
import AlertTitle from '@mui/material/AlertTitle/AlertTitle';
import Box from '@mui/material/Box/Box';
import Button from '@mui/material/Button/Button';
import Paper from '@mui/material/Paper/Paper';
import Typography from '@mui/material/Typography/Typography';
import classNames from 'classnames';
import React, { type FC, useCallback, useEffect } from 'react';
import { useRouteError } from 'react-router-dom';

import loading from 'components/loading/loading';
import Page from 'components/Page';

const CHUNK_RELOAD_KEY = 'solfin-chunk-reload-ts';

const isChunkLoadError = (error?: Error) => {
    if (!error) return false;
    return error.name === 'ChunkLoadError'
        || /loading (?:css )?chunk [\w-]+ failed/i.test(error.message)
        || /failed to fetch dynamically imported module/i.test(error.message);
};

interface ErrorBoundaryParams {
    pageClasses?: string[]
}

const ErrorBoundary: FC<ErrorBoundaryParams> = ({
    pageClasses = [ 'libraryPage' ]
}) => {
    const error = useRouteError() as Error;
    const isChunkError = isChunkLoadError(error);

    useEffect(() => {
        loading.hide();
        if (!isChunkError) return;

        try {
            const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
            if (Date.now() - lastReload > 15000) {
                sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
                window.location.reload();
            }
        } catch {
            // Ignore sessionStorage restrictions in private browsing.
        }
    }, [ isChunkError ]);

    const onReload = useCallback(() => {
        window.location.reload();
    }, []);

    return (
        <Page
            id='errorBoundary'
            className={classNames('mainAnimatedPage', pageClasses)}
        >
            <Box className='content-primary'>
                <Alert
                    severity='error'
                    action={isChunkError ? (
                        <Button color='inherit' size='small' onClick={onReload}>
                            Reload
                        </Button>
                    ) : undefined}
                >
                    <AlertTitle>
                        {isChunkError ? 'Page could not be loaded' : error?.name || 'Something went wrong'}
                    </AlertTitle>

                    <Typography>
                        {isChunkError ?
                            'A required app file failed to load (the server may have just updated or restarted). Click Reload to refresh and load the latest version.' :
                            error?.message}
                    </Typography>

                    {!isChunkError && error?.stack && (
                        <Paper
                            variant='outlined'
                            sx={{
                                marginTop: 1,
                                backgroundColor: 'transparent'
                            }}
                        >
                            <Box
                                component='pre'
                                sx={{
                                    overflow: 'auto',
                                    margin: 2,
                                    maxHeight: '25rem' // 20 lines
                                }}
                            >
                                {error.stack}
                            </Box>
                        </Paper>
                    )}
                </Alert>
            </Box>
        </Page>
    );
};

export default ErrorBoundary;
