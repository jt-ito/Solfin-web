import React from 'react';

import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { type ActionFunctionArgs, Form, useActionData, useNavigation } from 'react-router-dom';
import { QUERY_KEY, useConfiguration } from 'hooks/useConfiguration';
import Page from 'components/Page';
import { DashboardHeader, DashboardSection } from 'apps/dashboard/components/DashboardCard';
import SavedToast from 'apps/dashboard/components/SavedToast';
import LimitField from 'apps/dashboard/components/LimitField';
import TaskRunner from 'apps/dashboard/features/tasks/components/TaskRunner';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import Checkbox from '@mui/material/Checkbox';
import Loading from 'components/loading/LoadingComponent';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { TrickplayScanBehavior } from '@jellyfin/sdk/lib/generated-client/models/trickplay-scan-behavior';
import { ProcessPriorityClass } from '@jellyfin/sdk/lib/generated-client/models/process-priority-class';
import { ActionData } from 'types/actionData';
import { queryClient } from 'utils/query/queryClient';

export const action = async ({ request }: ActionFunctionArgs) => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');

    const formData = await request.formData();
    const data = Object.fromEntries(formData);

    const { data: config } = await getSystemApi(api).getConfiguration();

    const options = config.TrickplayOptions;
    if (!options) throw new Error('Unexpected null TrickplayOptions');

    options.EnableHwAcceleration = data.HwAcceleration?.toString() === 'on';
    options.EnableHwEncoding = data.HwEncoding?.toString() === 'on';
    options.EnableKeyFrameOnlyExtraction = data.KeyFrameOnlyExtraction?.toString() === 'on';
    options.ScanBehavior = data.ScanBehavior.toString() as TrickplayScanBehavior;
    options.ProcessPriority = data.ProcessPriority.toString() as ProcessPriorityClass;
    options.Interval = parseInt(data.ImageInterval.toString() || '10000', 10);
    options.WidthResolutions = data.WidthResolutions.toString().replace(' ', '').split(',').map(Number);
    options.TileWidth = parseInt(data.TileWidth.toString() || '10', 10);
    options.TileHeight = parseInt(data.TileHeight.toString() || '10', 10);
    options.Qscale = parseInt(data.Qscale.toString() || '4', 10);
    options.JpegQuality = parseInt(data.JpegQuality.toString() || '90', 10);
    options.ProcessThreads = parseInt(data.TrickplayThreads.toString() || '1', 10);
    // An addition of our server
    Object.assign(options, { VideosAtOnce: parseInt(data.VideosAtOnce.toString() || '0', 10) });

    await getSystemApi(api)
        .updateConfiguration({ serverConfiguration: config });

    void queryClient.invalidateQueries({
        queryKey: [ QUERY_KEY ]
    });

    return {
        isSaved: true
    };
};

/** Makes the next run of the task do the finished videos as well. */
const redoAll = async () => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');
    const { data: config } = await getSystemApi(api).getConfiguration();
    // The switch is an addition of our server
    config.TrickplayOptions = { ...config.TrickplayOptions, ...{ RedoOnNextRun: true } };
    await getSystemApi(api).updateConfiguration({ serverConfiguration: config });
};

export const Component = () => {
    const navigation = useNavigation();
    const actionData = useActionData() as ActionData | undefined;
    const { data: defaultConfig, isPending, isError } = useConfiguration();
    const isSubmitting = navigation.state === 'submitting';

    if (!defaultConfig || isPending) {
        return <Loading />;
    }

    return (
        <Page
            id='trickplayConfigurationPage'
            className='mainAnimatedPage type-interior'
            title={globalize.translate('Trickplay')}
        >
            <Box className='content-primary' sx={{ maxWidth: 1040, width: '100%', mx: 'auto' }}>
                <Form method='POST'>
                    {isError ? (
                        <Alert severity='error'>{globalize.translate('TrickplayLoadError')}</Alert>
                    ) : (
                        <Stack spacing={2.5}>
                            <DashboardHeader
                                title={globalize.translate('Trickplay')}
                                subtitle={globalize.translate('DashboardHelpTrickplay')}
                            />

                            <SavedToast saved={actionData?.isSaved} isSubmitting={isSubmitting} />

                            <DashboardSection>

                                <TaskRunner
                                    taskKey='RefreshTrickplayImages'
                                    runText={globalize.translate('TrickplayRun')}
                                    redoText={globalize.translate('TrickplayRedo')}
                                    help={globalize.translate('TrickplayRunHelp')}
                                    redoWarning={globalize.translate('TrickplayRedoConfirm')}
                                    onRedo={redoAll}
                                />

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='HwAcceleration'
                                                defaultChecked={defaultConfig.TrickplayOptions?.EnableHwAcceleration}
                                            />
                                        }
                                        label={globalize.translate('LabelTrickplayAccel')}
                                    />
                                </FormControl>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='HwEncoding'
                                                defaultChecked={defaultConfig.TrickplayOptions?.EnableHwEncoding}
                                            />
                                        }
                                        label={globalize.translate('LabelTrickplayAccelEncoding')}
                                    />
                                    <FormHelperText>{globalize.translate('LabelTrickplayAccelEncodingHelp')}</FormHelperText>
                                </FormControl>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='KeyFrameOnlyExtraction'
                                                defaultChecked={defaultConfig.TrickplayOptions?.EnableKeyFrameOnlyExtraction}
                                            />
                                        }
                                        label={globalize.translate('LabelTrickplayKeyFrameOnlyExtraction')}
                                    />
                                    <FormHelperText>{globalize.translate('LabelTrickplayKeyFrameOnlyExtractionHelp')}</FormHelperText>
                                </FormControl>

                                <TextField
                                    name='ScanBehavior'
                                    select
                                    defaultValue={defaultConfig.TrickplayOptions?.ScanBehavior}
                                    label={globalize.translate('LabelScanBehavior')}
                                    helperText={globalize.translate('LabelScanBehaviorHelp')}
                                >
                                    <MenuItem value={TrickplayScanBehavior.NonBlocking}>{globalize.translate('NonBlockingScan')}</MenuItem>
                                    <MenuItem value={TrickplayScanBehavior.Blocking}>{globalize.translate('BlockingScan')}</MenuItem>
                                </TextField>

                                <TextField
                                    name='ProcessPriority'
                                    select
                                    defaultValue={defaultConfig.TrickplayOptions?.ProcessPriority}
                                    label={globalize.translate('LabelProcessPriority')}
                                    helperText={globalize.translate('LabelProcessPriorityHelp')}
                                >
                                    <MenuItem value={ProcessPriorityClass.High}>{globalize.translate('PriorityHigh')}</MenuItem>
                                    <MenuItem value={ProcessPriorityClass.AboveNormal}>{globalize.translate('PriorityAboveNormal')}</MenuItem>
                                    <MenuItem value={ProcessPriorityClass.Normal}>{globalize.translate('PriorityNormal')}</MenuItem>
                                    <MenuItem value={ProcessPriorityClass.BelowNormal}>{globalize.translate('PriorityBelowNormal')}</MenuItem>
                                    <MenuItem value={ProcessPriorityClass.Idle}>{globalize.translate('PriorityIdle')}</MenuItem>
                                </TextField>

                                <TextField
                                    label={globalize.translate('LabelImageInterval')}
                                    name='ImageInterval'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.Interval}
                                    helperText={globalize.translate('LabelImageIntervalHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 1,
                                            required: true
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelWidthResolutions')}
                                    name='WidthResolutions'
                                    defaultValue={defaultConfig.TrickplayOptions?.WidthResolutions}
                                    helperText={globalize.translate('LabelWidthResolutionsHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            required: true,
                                            pattern: '[0-9,]*'
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelTileWidth')}
                                    name='TileWidth'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.TileWidth}
                                    helperText={globalize.translate('LabelTileWidthHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 1,
                                            required: true
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelTileHeight')}
                                    name='TileHeight'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.TileHeight}
                                    helperText={globalize.translate('LabelTileHeightHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 1,
                                            required: true
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelJpegQuality')}
                                    name='JpegQuality'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.JpegQuality}
                                    helperText={globalize.translate('LabelJpegQualityHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 1,
                                            max: 100,
                                            required: true
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelQscale')}
                                    name='Qscale'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.Qscale}
                                    helperText={globalize.translate('LabelQscaleHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 2,
                                            max: 31,
                                            required: true
                                        }
                                    }}
                                />

                                <TextField
                                    label={globalize.translate('LabelTrickplayThreads')}
                                    name='TrickplayThreads'
                                    type='number'
                                    inputMode='numeric'
                                    defaultValue={defaultConfig.TrickplayOptions?.ProcessThreads}
                                    helperText={globalize.translate('LabelTrickplayThreadsHelp')}
                                    slotProps={{
                                        htmlInput: {
                                            min: 0,
                                            required: true
                                        }
                                    }}
                                />

                                <LimitField
                                    name='VideosAtOnce'
                                    label={globalize.translate('LabelTrickplayVideosAtOnce')}
                                    help={globalize.translate('LabelTrickplayVideosAtOnceHelp')}
                                    value={(defaultConfig.TrickplayOptions as { VideosAtOnce?: number } | undefined)?.VideosAtOnce}
                                    max={8}
                                />

                            </DashboardSection>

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

Component.displayName = 'TrickplayPage';
