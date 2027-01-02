import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import LimitField from 'apps/dashboard/components/LimitField';
import { useLocalizationOptions } from 'apps/dashboard/features/settings/api/useLocalizationOptions';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { DashboardHeader, DashboardSection } from 'apps/dashboard/components/DashboardCard';
import SavedToast from 'apps/dashboard/components/SavedToast';
import { QUERY_KEY as CONFIGURATION_QUERY_KEY, useConfiguration } from 'hooks/useConfiguration';
import { QUERY_KEY as SYSTEM_INFO_QUERY_KEY } from 'hooks/useSystemInfo';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import React, { useCallback, useEffect, useState } from 'react';
import { type ActionFunctionArgs, Form, useActionData, useNavigation } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import DirectoryBrowser from 'components/directorybrowser/directorybrowser';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import { queryClient } from 'utils/query/queryClient';
import { ActionData } from 'types/actionData';
import { fromLocalInputValue, toLocalInputValue } from 'scripts/maintenance';

// Added by this fork, so the SDK's generated type does not know them.
type ServerConfigurationWithMaintenance = {
    MaintenanceModeEnabled?: boolean;
    MaintenanceEndsAt?: string | null;
    MaintenanceMessage?: string;
    MaintenanceLockOutUsers?: boolean;
    MaintenanceScheduleEnabled?: boolean;
    MaintenanceScheduleStart?: string;
    MaintenanceScheduleMinutes?: number;
    ExternalRatingsEnabled?: boolean;
    ActivityFeedEnabled?: boolean;
    SeerrEnabled?: boolean;
    SeerrUrl?: string;
    SeerrApiKey?: string;
    MdbListApiKey?: string;
    ElsewhereEnabled?: boolean;
    TmdbReviewsEnabled?: boolean;
    TmdbApiKey?: string;
    ArrEnabled?: boolean;
    ArchiveOnDeleteEnabled?: boolean;
    RequireSignInForMedia?: boolean;
    SonarrUrl?: string;
    SonarrApiKey?: string;
    RadarrUrl?: string;
    RadarrApiKey?: string;
    CustomMenuLinks?: string;
    PauseScreenEnabled?: boolean;
    SearchAliases?: string;
};

export const action = async ({ request }: ActionFunctionArgs) => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');

    const { data: config } = await getSystemApi(api).getConfiguration();
    const formData = await request.formData();

    config.ServerName = formData.get('ServerName')?.toString();
    config.UICulture = formData.get('UICulture')?.toString();
    config.CachePath = formData.get('CachePath')?.toString();
    config.MetadataPath = formData.get('MetadataPath')?.toString();
    config.QuickConnectAvailable = formData.get('QuickConnectAvailable')?.toString() === 'on';
    config.LibraryScanFanoutConcurrency = parseInt(formData.get('LibraryScanFanoutConcurrency')?.toString() || '0', 10);
    config.ParallelImageEncodingLimit = parseInt(formData.get('ParallelImageEncodingLimit')?.toString() || '0', 10);

    const maintenance = config as ServerConfigurationWithMaintenance;
    maintenance.MaintenanceModeEnabled = formData.get('MaintenanceModeEnabled')?.toString() === 'on';
    maintenance.MaintenanceMessage = formData.get('MaintenanceMessage')?.toString() ?? '';
    maintenance.MaintenanceEndsAt = fromLocalInputValue(formData.get('MaintenanceEnds')?.toString());
    maintenance.MaintenanceLockOutUsers = formData.get('MaintenanceLockOutUsers')?.toString() === 'on';
    maintenance.MaintenanceScheduleEnabled = formData.get('MaintenanceScheduleEnabled')?.toString() === 'on';
    maintenance.SeerrEnabled = formData.get('SeerrEnabled')?.toString() === 'on';
    maintenance.SeerrUrl = formData.get('SeerrUrl')?.toString().trim() ?? '';
    maintenance.SeerrApiKey = formData.get('SeerrApiKey')?.toString().trim() ?? '';
    maintenance.ActivityFeedEnabled = formData.get('ActivityFeedEnabled')?.toString() === 'on';
    maintenance.ExternalRatingsEnabled = formData.get('ExternalRatingsEnabled')?.toString() === 'on';
    maintenance.MdbListApiKey = formData.get('MdbListApiKey')?.toString().trim() ?? '';
    maintenance.ElsewhereEnabled = formData.get('ElsewhereEnabled')?.toString() === 'on';
    maintenance.TmdbReviewsEnabled = formData.get('TmdbReviewsEnabled')?.toString() === 'on';
    maintenance.TmdbApiKey = formData.get('TmdbApiKey')?.toString().trim() ?? '';
    maintenance.CustomMenuLinks = formData.get('CustomMenuLinks')?.toString() ?? '';
    maintenance.SearchAliases = formData.get('SearchAliases')?.toString() ?? '';
    maintenance.PauseScreenEnabled = formData.get('PauseScreenEnabled')?.toString() === 'on';
    maintenance.ArrEnabled = formData.get('ArrEnabled')?.toString() === 'on';
    maintenance.ArchiveOnDeleteEnabled = formData.get('ArchiveOnDeleteEnabled')?.toString() === 'on';
    maintenance.RequireSignInForMedia = formData.get('RequireSignInForMedia')?.toString() === 'on';
    for (const field of [ 'SonarrUrl', 'SonarrApiKey', 'RadarrUrl', 'RadarrApiKey' ] as const) {
        maintenance[field] = formData.get(field)?.toString().trim() ?? '';
    }
    maintenance.MaintenanceScheduleStart = formData.get('MaintenanceScheduleStart')?.toString() || '03:00';
    maintenance.MaintenanceScheduleMinutes = Math.min(1440, Math.max(1, parseInt(formData.get('MaintenanceScheduleMinutes')?.toString() || '120', 10) || 120));

    await getSystemApi(api)
        .updateConfiguration({ serverConfiguration: config });

    void queryClient.invalidateQueries({
        queryKey: [ CONFIGURATION_QUERY_KEY ]
    });
    void queryClient.invalidateQueries({
        queryKey: [ SYSTEM_INFO_QUERY_KEY ]
    });

    return {
        isSaved: true
    };
};

export const Component = () => {
    const {
        data: config,
        isPending: isConfigPending,
        isError: isConfigError
    } = useConfiguration();
    const {
        data: languageOptions,
        isPending: isLocalizationOptionsPending,
        isError: isLocalizationOptionsError
    } = useLocalizationOptions();

    const navigation = useNavigation();
    const actionData = useActionData() as ActionData | undefined;
    const isSubmitting = navigation.state === 'submitting';
    const [ cachePath, setCachePath ] = useState<string | null | undefined>('');
    const [ metadataPath, setMetadataPath ] = useState<string | null | undefined>('');

    const onCachePathChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        setCachePath(event.target.value);
    }, []);

    const onMetadataPathChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        setMetadataPath(event.target.value);
    }, []);

    const showCachePathPicker = useCallback(() => {
        const picker = new DirectoryBrowser();

        picker.show({
            callback: function (path: string) {
                if (path) {
                    setCachePath(path);
                }

                picker.close();
            },
            validateWriteable: true,
            header: globalize.translate('HeaderSelectServerCachePath'),
            instruction: globalize.translate('HeaderSelectServerCachePathHelp')
        });
    }, []);

    const showMetadataPathPicker = useCallback(() => {
        const picker = new DirectoryBrowser();

        picker.show({
            path: metadataPath,
            callback: function (path: string) {
                if (path) {
                    setMetadataPath(path);
                }

                picker.close();
            },
            validateWriteable: true,
            header: globalize.translate('HeaderSelectMetadataPath'),
            instruction: globalize.translate('HeaderSelectMetadataPathHelp')
        });
    }, [metadataPath]);

    useEffect(() => {
        if (!isConfigPending && !isConfigError) {
            setCachePath(config.CachePath);
            setMetadataPath(config.MetadataPath);
        }
    }, [config, isConfigPending, isConfigError]);

    if (isConfigPending || isLocalizationOptionsPending) {
        return <Loading />;
    }

    const maintenance = config as ServerConfigurationWithMaintenance;

    return (
        <Page
            id='dashboardGeneralPage'
            title={globalize.translate('General')}
            className='type-interior mainAnimatedPage'
        >
            <Box className='content-primary' sx={{ maxWidth: 1040, width: '100%', mx: 'auto' }}>
                {isConfigError || isLocalizationOptionsError ? (
                    <Alert severity='error'>{globalize.translate('SettingsPageLoadError')}</Alert>
                ) : (
                    <Form method='POST'>
                        <Stack spacing={2.5}>
                            <DashboardHeader
                                title={globalize.translate('Settings')}
                                subtitle={globalize.translate('DashboardHelpGeneral')}
                            />

                            <SavedToast saved={actionData?.isSaved} isSubmitting={isSubmitting} />

                            <DashboardSection>

                                <TextField
                                    name='ServerName'
                                    label={globalize.translate('LabelServerName')}
                                    helperText={globalize.translate('LabelServerNameHelp')}
                                    defaultValue={config.ServerName}
                                />

                                <TextField
                                    select
                                    name='UICulture'
                                    label={globalize.translate('LabelPreferredDisplayLanguage')}
                                    helperText={(
                                        <>
                                            <span>{globalize.translate('LabelDisplayLanguageHelp')}</span>
                                            <Link href='https://jellyfin.org/docs/general/contributing/#translating' target='_blank'>
                                                {globalize.translate('LearnHowYouCanContribute')}
                                            </Link>
                                        </>
                                    )}
                                    defaultValue={config.UICulture}
                                    slotProps={{
                                        formHelperText: { component: Stack }
                                    }}
                                >
                                    {languageOptions.map((language) =>
                                        <MenuItem key={language.Name} value={language.Value || ''}>{language.Name}</MenuItem>
                                    )}
                                </TextField>

                                <Typography variant='h2'>{globalize.translate('HeaderPaths')}</Typography>

                                <TextField
                                    name='CachePath'
                                    label={globalize.translate('LabelCachePath')}
                                    helperText={globalize.translate('LabelCachePathHelp')}
                                    value={cachePath}
                                    onChange={onCachePathChange}
                                    slotProps={{
                                        input: {
                                            endAdornment: (
                                                <InputAdornment position='end'>
                                                    <IconButton edge='end' onClick={showCachePathPicker}>
                                                        <SearchIcon />
                                                    </IconButton>
                                                </InputAdornment>
                                            )
                                        }
                                    }}
                                />

                                <TextField
                                    name={'MetadataPath'}
                                    label={globalize.translate('LabelMetadataPath')}
                                    helperText={globalize.translate('LabelMetadataPathHelp')}
                                    value={metadataPath}
                                    onChange={onMetadataPathChange}
                                    slotProps={{
                                        input: {
                                            endAdornment: (
                                                <InputAdornment position='end'>
                                                    <IconButton edge='end' onClick={showMetadataPathPicker}>
                                                        <SearchIcon />
                                                    </IconButton>
                                                </InputAdornment>
                                            )
                                        }
                                    }}
                                />

                                <Typography variant='h2'>{globalize.translate('QuickConnect')}</Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='QuickConnectAvailable'
                                                defaultChecked={config.QuickConnectAvailable}
                                            />
                                        }
                                        label={globalize.translate('EnableQuickConnect')}
                                    />
                                </FormControl>

                                <Typography variant='h2'>{globalize.translate('HeaderSeerr')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('SeerrAdminHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='SeerrEnabled'
                                                defaultChecked={maintenance.SeerrEnabled}
                                            />
                                        }
                                        label={globalize.translate('SeerrEnable')}
                                    />
                                </FormControl>

                                <TextField
                                    name='SeerrUrl'
                                    type='url'
                                    label={globalize.translate('LabelSeerrUrl')}
                                    helperText={globalize.translate('LabelSeerrUrlHelp')}
                                    defaultValue={maintenance.SeerrUrl}
                                />

                                <TextField
                                    name='SeerrApiKey'
                                    type='password'
                                    autoComplete='off'
                                    label={globalize.translate('LabelSeerrApiKey')}
                                    helperText={globalize.translate('LabelSeerrApiKeyHelp')}
                                    defaultValue={maintenance.SeerrApiKey}
                                />

                                <Typography variant='h2'>{globalize.translate('HeaderActivityFeed')}</Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='ActivityFeedEnabled'
                                                defaultChecked={maintenance.ActivityFeedEnabled}
                                            />
                                        }
                                        label={globalize.translate('ActivityFeedEnable')}
                                    />
                                    <Typography variant='caption' color='text.secondary'>
                                        {globalize.translate('ActivityFeedAdminHelp')}
                                    </Typography>
                                </FormControl>

                                <Typography variant='h2'>{globalize.translate('HeaderExternalRatings')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('ExternalRatingsHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='ExternalRatingsEnabled'
                                                defaultChecked={maintenance.ExternalRatingsEnabled}
                                            />
                                        }
                                        label={globalize.translate('ExternalRatingsEnable')}
                                    />
                                </FormControl>

                                <TextField
                                    name='MdbListApiKey'
                                    type='password'
                                    autoComplete='off'
                                    label={globalize.translate('LabelMdbListApiKey')}
                                    helperText={globalize.translate('LabelMdbListApiKeyHelp')}
                                    defaultValue={maintenance.MdbListApiKey}
                                />

                                <Typography variant='h2'>{globalize.translate('HeaderTmdbExtras')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('TmdbExtrasHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='ElsewhereEnabled'
                                                defaultChecked={maintenance.ElsewhereEnabled}
                                            />
                                        }
                                        label={globalize.translate('ElsewhereEnable')}
                                    />
                                </FormControl>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='TmdbReviewsEnabled'
                                                defaultChecked={maintenance.TmdbReviewsEnabled}
                                            />
                                        }
                                        label={globalize.translate('ReviewsEnable')}
                                    />
                                </FormControl>

                                <TextField
                                    name='TmdbApiKey'
                                    type='password'
                                    autoComplete='off'
                                    label={globalize.translate('LabelTmdbApiKey')}
                                    helperText={globalize.translate('LabelTmdbApiKeyHelp')}
                                    defaultValue={maintenance.TmdbApiKey}
                                />

                                <Typography variant='h2'>{globalize.translate('HeaderSearch')}</Typography>

                                <TextField
                                    name='SearchAliases'
                                    label={globalize.translate('LabelSearchAliases')}
                                    helperText={globalize.translate('LabelSearchAliasesHelp')}
                                    defaultValue={maintenance.SearchAliases}
                                    multiline
                                    minRows={3}
                                    slotProps={{
                                        htmlInput: {
                                            maxLength: 8000
                                        }
                                    }}
                                />

                                <Typography variant='h2'>{globalize.translate('HeaderCustomization')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('CustomizationHelp')}
                                </Typography>

                                <TextField
                                    name='CustomMenuLinks'
                                    label={globalize.translate('LabelCustomMenuLinks')}
                                    helperText={globalize.translate('LabelCustomMenuLinksHelp')}
                                    defaultValue={maintenance.CustomMenuLinks}
                                    multiline
                                    minRows={3}
                                    slotProps={{
                                        htmlInput: {
                                            maxLength: 4000
                                        }
                                    }}
                                />

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='PauseScreenEnabled'
                                                defaultChecked={maintenance.PauseScreenEnabled}
                                            />
                                        }
                                        label={globalize.translate('PauseScreenEnable')}
                                    />
                                    <Typography variant='caption' color='text.secondary'>
                                        {globalize.translate('PauseScreenHelp')}
                                    </Typography>
                                </FormControl>

                                <Typography variant='h2'>{globalize.translate('HeaderArr')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('ArrHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='ArrEnabled'
                                                defaultChecked={maintenance.ArrEnabled}
                                            />
                                        }
                                        label={globalize.translate('ArrEnable')}
                                    />
                                </FormControl>

                                <TextField
                                    name='SonarrUrl'
                                    label={globalize.translate('LabelSonarrUrl')}
                                    helperText={globalize.translate('LabelArrUrlHelp')}
                                    defaultValue={maintenance.SonarrUrl}
                                />

                                <TextField
                                    name='SonarrApiKey'
                                    type='password'
                                    autoComplete='off'
                                    label={globalize.translate('LabelSonarrApiKey')}
                                    helperText={globalize.translate('LabelArrApiKeyHelp')}
                                    defaultValue={maintenance.SonarrApiKey}
                                />

                                <TextField
                                    name='RadarrUrl'
                                    label={globalize.translate('LabelRadarrUrl')}
                                    helperText={globalize.translate('LabelArrUrlHelp')}
                                    defaultValue={maintenance.RadarrUrl}
                                />

                                <TextField
                                    name='RadarrApiKey'
                                    type='password'
                                    autoComplete='off'
                                    label={globalize.translate('LabelRadarrApiKey')}
                                    helperText={globalize.translate('LabelArrApiKeyHelp')}
                                    defaultValue={maintenance.RadarrApiKey}
                                />

                                <Typography variant='h2'>{globalize.translate('HeaderArchive')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('ArchiveOnDeleteHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='ArchiveOnDeleteEnabled'
                                                defaultChecked={maintenance.ArchiveOnDeleteEnabled}
                                            />
                                        }
                                        label={globalize.translate('ArchiveOnDeleteEnable')}
                                    />
                                </FormControl>

                                <Typography variant='h2'>{globalize.translate('HeaderMediaAccess')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('RequireSignInForMediaHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='RequireSignInForMedia'
                                                defaultChecked={maintenance.RequireSignInForMedia}
                                            />
                                        }
                                        label={globalize.translate('RequireSignInForMedia')}
                                    />
                                </FormControl>

                                <Typography variant='h2'>{globalize.translate('HeaderMaintenance')}</Typography>

                                <Typography variant='body2' color='text.secondary'>
                                    {globalize.translate('MaintenanceHelp')}
                                </Typography>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='MaintenanceModeEnabled'
                                                defaultChecked={maintenance.MaintenanceModeEnabled}
                                            />
                                        }
                                        label={globalize.translate('MaintenanceSwitchOn')}
                                    />
                                </FormControl>

                                <TextField
                                    name='MaintenanceMessage'
                                    label={globalize.translate('LabelMaintenanceMessage')}
                                    helperText={globalize.translate('LabelMaintenanceMessageHelp')}
                                    defaultValue={maintenance.MaintenanceMessage}
                                    multiline
                                    minRows={2}
                                    slotProps={{
                                        htmlInput: {
                                            maxLength: 500
                                        }
                                    }}
                                />

                                <TextField
                                    name='MaintenanceEnds'
                                    type='datetime-local'
                                    label={globalize.translate('LabelMaintenanceEnds')}
                                    helperText={globalize.translate('LabelMaintenanceEndsHelp')}
                                    defaultValue={toLocalInputValue(maintenance.MaintenanceEndsAt)}
                                    slotProps={{
                                        inputLabel: {
                                            shrink: true
                                        }
                                    }}
                                />

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='MaintenanceLockOutUsers'
                                                defaultChecked={maintenance.MaintenanceLockOutUsers}
                                            />
                                        }
                                        label={globalize.translate('MaintenanceLockOut')}
                                    />
                                    <Typography variant='caption' color='text.secondary'>
                                        {globalize.translate('MaintenanceLockOutHelp')}
                                    </Typography>
                                </FormControl>

                                <FormControl>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                name='MaintenanceScheduleEnabled'
                                                defaultChecked={maintenance.MaintenanceScheduleEnabled}
                                            />
                                        }
                                        label={globalize.translate('MaintenanceScheduleEnable')}
                                    />
                                    <Typography variant='caption' color='text.secondary'>
                                        {globalize.translate('MaintenanceScheduleHelp')}
                                    </Typography>
                                </FormControl>

                                <Stack direction='row' spacing={2}>
                                    <TextField
                                        name='MaintenanceScheduleStart'
                                        type='time'
                                        label={globalize.translate('LabelMaintenanceScheduleStart')}
                                        defaultValue={maintenance.MaintenanceScheduleStart || '03:00'}
                                        slotProps={{
                                            inputLabel: {
                                                shrink: true
                                            }
                                        }}
                                    />
                                    <TextField
                                        name='MaintenanceScheduleMinutes'
                                        type='number'
                                        label={globalize.translate('LabelMaintenanceScheduleMinutes')}
                                        defaultValue={maintenance.MaintenanceScheduleMinutes || 120}
                                        slotProps={{
                                            htmlInput: {
                                                min: 1,
                                                max: 1440,
                                                step: 1
                                            }
                                        }}
                                    />
                                </Stack>

                                <Typography variant='h2'>{globalize.translate('HeaderPerformance')}</Typography>

                                <LimitField
                                    name='LibraryScanFanoutConcurrency'
                                    label={globalize.translate('LibraryScanFanoutConcurrency')}
                                    help={globalize.translate('LibraryScanFanoutConcurrencyHelp')}
                                    value={config.LibraryScanFanoutConcurrency}
                                />

                                <LimitField
                                    name='ParallelImageEncodingLimit'
                                    label={globalize.translate('LabelParallelImageEncodingLimit')}
                                    help={globalize.translate('LabelParallelImageEncodingLimitHelp')}
                                    value={config.ParallelImageEncodingLimit}
                                />

                            </DashboardSection>

                            <Button type='submit' size='large'>
                                {globalize.translate('Save')}
                            </Button>
                        </Stack>
                    </Form>
                )}
            </Box>
        </Page>
    );
};

Component.displayName = 'SettingsPage';
