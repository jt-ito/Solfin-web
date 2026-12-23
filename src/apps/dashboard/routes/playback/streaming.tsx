import React from 'react';
import Page from 'components/Page';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { type ActionFunctionArgs, Form, useActionData, useNavigation } from 'react-router-dom';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { QUERY_KEY, useConfiguration } from 'hooks/useConfiguration';
import Loading from 'components/loading/LoadingComponent';
import { ActionData } from 'types/actionData';
import { queryClient } from 'utils/query/queryClient';

// Kept on the server configuration; the SDK types do not know it yet
type AdaptiveBitrate = Record<string, number | boolean> & { Enabled: boolean };

const DEVICES = [
    ['Tv', 'LabelAdaptiveTv'],
    ['Tablet', 'LabelAdaptiveTablet'],
    ['Phone', 'LabelAdaptivePhone'],
    ['Web', 'LabelAdaptiveWeb']
] as const;

export const action = async ({ request }: ActionFunctionArgs) => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');

    const { data: config } = await getSystemApi(api).getConfiguration();
    const formData = await request.formData();

    const bitrateLimit = formData.get('StreamingBitrateLimit')?.toString();
    config.RemoteClientBitrateLimit = Math.trunc(1e6 * parseFloat(bitrateLimit || '0'));

    const adaptive = (config as { AdaptiveBitrate?: AdaptiveBitrate }).AdaptiveBitrate;
    if (adaptive) {
        adaptive.Enabled = formData.get('AdaptiveEnabled') === 'on';
        for (const key of Object.keys(adaptive).filter(name => name !== 'Enabled')) {
            const value = parseFloat(formData.get(`Adaptive${key}`)?.toString() || '');
            if (!Number.isNaN(value)) {
                adaptive[key] = key === 'ReservePercent' ? Math.round(value) : value;
            }
        }
    }

    await getSystemApi(api)
        .updateConfiguration({ serverConfiguration: config });

    void queryClient.invalidateQueries({
        queryKey: [ QUERY_KEY ]
    });

    return {
        isSaved: true
    };
};

export const Component = () => {
    const navigation = useNavigation();
    const actionData = useActionData() as ActionData | undefined;
    const isSubmitting = navigation.state === 'submitting';

    const { isPending: isConfigurationPending, isError: isConfigurationError, data: defaultConfiguration } = useConfiguration();

    if (isConfigurationPending) {
        return <Loading />;
    }

    const adaptive = (defaultConfiguration as { AdaptiveBitrate?: AdaptiveBitrate } | undefined)?.AdaptiveBitrate;
    const number = (key: string, label: string, max: number, help?: string) => (
        <TextField
            type='number'
            name={`Adaptive${key}`}
            label={label}
            helperText={help}
            defaultValue={adaptive?.[key] || ''}
            fullWidth
            slotProps={{ htmlInput: { min: 0, max, step: 'any' } }}
        />
    );

    return (
        <Page
            id='streamingSettingsPage'
            title={globalize.translate('TabStreaming')}
            className='mainAnimatedPage type-interior'
        >
            <Box className='content-primary'>
                <Form method='POST'>
                    {isConfigurationError ? (
                        <Alert severity='error'>{globalize.translate('StreamingLoadError')}</Alert>
                    ) : (
                        <Stack spacing={3}>
                            <Typography variant='h1'>
                                {globalize.translate('TabStreaming')}
                            </Typography>
                            <Typography color='text.secondary'>
                                {globalize.translate('DashboardHelpStreaming')}
                            </Typography>

                            {!isSubmitting && actionData?.isSaved && (
                                <Alert severity='success'>
                                    {globalize.translate('SettingsSaved')}
                                </Alert>
                            )}

                            <TextField
                                type='number'
                                inputMode='decimal'
                                name='StreamingBitrateLimit'
                                label={globalize.translate('LabelRemoteClientBitrateLimit')}
                                helperText={globalize.translate('LabelRemoteClientBitrateLimitHelp')}
                                defaultValue={defaultConfiguration.RemoteClientBitrateLimit ? defaultConfiguration.RemoteClientBitrateLimit / 1e6 : ''}
                                slotProps={{
                                    htmlInput: {
                                        min: 0,
                                        step: 0.25,
                                        max: 2147.25
                                    }
                                }}
                            />
                            {adaptive && (
                                <>
                                    <Typography variant='h2'>
                                        {globalize.translate('HeaderAdaptiveBitrate')}
                                    </Typography>
                                    <Typography color='text.secondary'>
                                        {globalize.translate('AdaptiveBitrateHelp')}
                                    </Typography>
                                    <FormControlLabel
                                        control={<Checkbox name='AdaptiveEnabled' defaultChecked={adaptive.Enabled} />}
                                        label={globalize.translate('LabelAdaptiveEnabled')}
                                    />
                                    {number('UploadMbps', globalize.translate('LabelAdaptiveUpload'), 100000, globalize.translate('LabelAdaptiveUploadHelp'))}
                                    {number('ReservePercent', globalize.translate('LabelAdaptiveReserve'), 90)}
                                    {DEVICES.map(([ key, label ]) => (
                                        <Stack key={key} direction='row' spacing={2}>
                                            {number(`${key}MaxMbps`, globalize.translate('LabelAdaptiveMax', globalize.translate(label)), 1000)}
                                            {number(`${key}MinMbps`, globalize.translate('LabelAdaptiveMin', globalize.translate(label)), 1000)}
                                        </Stack>
                                    ))}
                                </>
                            )}

                            <Button
                                type='submit'
                                size='large'
                            >
                                {globalize.translate('Save')}
                            </Button>
                        </Stack>
                    )}
                </Form>
            </Box>
        </Page>
    );
};

Component.displayName = 'StreamingPage';
