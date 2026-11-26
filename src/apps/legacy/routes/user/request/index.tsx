import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import SeerrResults from 'apps/legacy/features/search/components/SeerrResults';
import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import { searchSeerr } from 'scripts/seerr';

const SEARCH_DELAY_MS = 400;

/** Search Seerr and request what the library does not have. */
const RequestPage: FC = () => {
    const { user } = useApi();
    const [ text, setText ] = useState('');
    const [ query, setQuery ] = useState('');
    const [ ready, setReady ] = useState<boolean>();

    // An empty search says whether Seerr is set up at all
    useEffect(() => {
        searchSeerr('')
            .then(search => setReady(search.Enabled))
            .catch(() => setReady(false));
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setQuery(text), SEARCH_DELAY_MS);
        return () => clearTimeout(timer);
    }, [ text ]);

    const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => setText(event.target.value), []);

    return (
        <Page
            id='requestPage'
            title={globalize.translate('Requests')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page'>
                <Stack spacing={3} sx={{ maxWidth: '50em', margin: '0 auto' }}>
                    <Typography variant='h2'>{globalize.translate('Requests')}</Typography>
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('RequestsHelp')}</Typography>

                    {ready === false && (
                        <>
                            <Typography>{globalize.translate('RequestsNotSetUp')}</Typography>
                            {user?.Policy?.IsAdministrator && (
                                <Button component={Link} to='/dashboard/settings' variant='outlined' sx={{ alignSelf: 'flex-start' }}>
                                    {globalize.translate('RequestsSetUp')}
                                </Button>
                            )}
                        </>
                    )}

                    {ready && (
                        <TextField
                            fullWidth
                            label={globalize.translate('RequestsSearch')}
                            value={text}
                            onChange={onChange}
                        />
                    )}
                </Stack>

                {ready && <SeerrResults query={query} />}
            </div>
        </Page>
    );
};

export default RequestPage;
