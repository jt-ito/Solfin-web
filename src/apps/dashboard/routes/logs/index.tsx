import React, { ChangeEvent, useCallback, useEffect, useState } from 'react';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { DashboardHeader, DashboardSection } from 'apps/dashboard/components/DashboardCard';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import SavedToast from 'apps/dashboard/components/SavedToast';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Checkbox from '@mui/material/Checkbox';
import TextField from '@mui/material/TextField';
import { type ActionFunctionArgs, Form, useActionData, useNavigation } from 'react-router-dom';
import { useServerLogs } from 'apps/dashboard/features/logs/api/useServerLogs';
import { useConfiguration } from 'hooks/useConfiguration';
import type { ServerConfiguration } from '@jellyfin/sdk/lib/generated-client/models/server-configuration';
import { ActionData } from 'types/actionData';
import LogItemList from 'apps/dashboard/features/logs/components/LogItemList';

export const action = async ({ request }: ActionFunctionArgs) => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');

    const formData = await request.formData();
    const { data: config } = await getSystemApi(api).getConfiguration();

    const enableWarningMessage = formData.get('EnableWarningMessage');
    config.EnableSlowResponseWarning = enableWarningMessage === 'on';

    const responseTime = formData.get('SlowResponseTime');
    if (responseTime) {
        config.SlowResponseThresholdMs = parseInt(responseTime.toString(), 10);
    }

    await getSystemApi(api)
        .updateConfiguration({ serverConfiguration: config });

    return {
        isSaved: true
    };
};

export const Component = () => {
    const navigation = useNavigation();
    const actionData = useActionData() as ActionData | undefined;
    const isSubmitting = navigation.state === 'submitting';

    const { isPending: isLogEntriesPending, data: logs } = useServerLogs();
    const { isPending: isConfigurationPending, data: defaultConfiguration } = useConfiguration();
    const [ loading, setLoading ] = useState(true);
    const [ configuration, setConfiguration ] = useState<ServerConfiguration>( {} );

    useEffect(() => {
        if (!isConfigurationPending && defaultConfiguration) {
            setConfiguration(defaultConfiguration);
            setLoading(false);
        }
    }, [isConfigurationPending, defaultConfiguration]);

    const setLogWarningMessage = useCallback((_: ChangeEvent<HTMLInputElement>, checked: boolean) => {
        setConfiguration({
            ...configuration,
            EnableSlowResponseWarning: checked
        });
    }, [configuration]);

    const onResponseTimeChange = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
        setConfiguration({
            ...configuration,
            SlowResponseThresholdMs: parseInt(event.target.value, 10)
        });
    }, [configuration]);

    if (isLogEntriesPending || isConfigurationPending || loading || !logs) {
        return <Loading />;
    }

    return (
        <Page
            id='logPage'
            title={globalize.translate('TabLogs')}
            className='mainAnimatedPage type-interior'
        >
            <Box className='content-primary' sx={{ maxWidth: 1040, width: '100%', mx: 'auto' }}>
                <Stack spacing={2.5}>
                    <Form method='POST'>
                        <Stack spacing={2.5}>
                            <DashboardHeader
                                title={globalize.translate('TabLogs')}
                                subtitle={globalize.translate('DashboardHelpLogs')}
                            />

                            <SavedToast saved={actionData?.isSaved} isSubmitting={isSubmitting} />

                            <DashboardSection>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={configuration?.EnableSlowResponseWarning}
                                            onChange={setLogWarningMessage}
                                            name={'EnableWarningMessage'}
                                        />
                                    }
                                    label={globalize.translate('LabelSlowResponseEnabled')}
                                />

                                <TextField
                                    fullWidth
                                    type='number'
                                    name='SlowResponseTime'
                                    label={globalize.translate('LabelSlowResponseTime')}
                                    value={configuration?.SlowResponseThresholdMs}
                                    disabled={!configuration?.EnableSlowResponseWarning}
                                    onChange={onResponseTimeChange}
                                />
                            </DashboardSection>

                            <Button
                                type='submit'
                                size='large'
                            >
                                {globalize.translate('Save')}
                            </Button>
                        </Stack>
                    </Form>
                    <DashboardSection>
                        <LogItemList logs={logs} />
                    </DashboardSection>
                </Stack>
            </Box>
        </Page>
    );
};

Component.displayName = 'LogsPage';
