import type { LibraryOptions } from '@jellyfin/sdk/lib/generated-client/models/library-options';
import type { ServerConfiguration } from '@jellyfin/sdk/lib/generated-client/models/server-configuration';
import type { VirtualFolderInfo } from '@jellyfin/sdk/lib/generated-client/models/virtual-folder-info';
import { CollectionTypeOptions } from '@jellyfin/sdk/lib/generated-client/models/collection-type-options';
import { ProcessPriorityClass } from '@jellyfin/sdk/lib/generated-client/models/process-priority-class';
import { getLibraryStructureApi } from '@jellyfin/sdk/lib/utils/api/library-structure-api';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React from 'react';
import { type ActionFunctionArgs, Form, Link as RouterLink, useActionData, useNavigation } from 'react-router-dom';

import LimitField, { useMachineLimits } from 'apps/dashboard/components/LimitField';
import { DashboardHeader, DashboardSection } from 'apps/dashboard/components/DashboardCard';
import SavedToast from 'apps/dashboard/components/SavedToast';
import { type IntroField, type IntroOptions, SECTIONS, isPattern, readForm } from 'apps/dashboard/features/introskipper/fields';
import { invalidateVirtualFolders } from 'apps/dashboard/features/libraries/api/invalidateVirtualFolders';
import { useVirtualFolders } from 'apps/dashboard/features/libraries/api/useVirtualFolders';
import TaskRunner from 'apps/dashboard/features/tasks/components/TaskRunner';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { QUERY_KEY, useConfiguration } from 'hooks/useConfiguration';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { resetCustomization } from 'scripts/customization';
import type { ActionData } from 'types/actionData';
import { queryClient } from 'utils/query/queryClient';

/** The name of the provider on the server that listens for intros and credits. */
const PROVIDER = 'Intro and credits detection';
const TASK_KEY = 'TaskExtractMediaSegments';

// What Solfin adds is not in the generated models
type Configuration = ServerConfiguration & { IntroDetectionOptions?: IntroOptions };
type Options = LibraryOptions & { EnabledMediaSegmentProviders?: string[] };

const PRIORITIES = Object.values(ProcessPriorityClass).filter(name => name !== ProcessPriorityClass.RealTime);

const isOn = ({ LibraryOptions: options }: VirtualFolderInfo) => Boolean(
    (options as Options)?.EnabledMediaSegmentProviders?.includes(PROVIDER)
    && !options?.DisabledMediaSegmentProviders?.includes(PROVIDER)
);

/** Only libraries that can have episodes or films. */
const canDetect = ({ CollectionType }: VirtualFolderInfo) => (
    !CollectionType || CollectionType === CollectionTypeOptions.Tvshows
    || CollectionType === CollectionTypeOptions.Movies || CollectionType === CollectionTypeOptions.Mixed
);

const without = (names?: string[] | null) => (names || []).filter(name => name !== PROVIDER);

export const action = async ({ request }: ActionFunctionArgs): Promise<ActionData> => {
    const api = ServerConnections.getApi();
    if (!api) throw new Error('No Api instance available');

    const formData = await request.formData();

    const { data: config } = await getSystemApi(api).getConfiguration();
    const options = (config as Configuration).IntroDetectionOptions;
    if (!options) throw new Error('Unexpected null IntroDetectionOptions');

    (config as Configuration).IntroDetectionOptions = readForm(formData, options);
    await getSystemApi(api).updateConfiguration({ serverConfiguration: config });
    resetCustomization();

    const chosen = formData.getAll('Library');
    const { data: folders } = await getLibraryStructureApi(api).getVirtualFolders();
    for (const folder of folders.filter(canDetect)) {
        const turnOn = chosen.includes(folder.ItemId || '');
        if (!folder.ItemId || !folder.LibraryOptions || turnOn === isOn(folder)) continue;

        const libraryOptions: Options = folder.LibraryOptions;
        libraryOptions.EnabledMediaSegmentProviders = without(libraryOptions.EnabledMediaSegmentProviders).concat(turnOn ? PROVIDER : []);
        libraryOptions.DisabledMediaSegmentProviders = without(libraryOptions.DisabledMediaSegmentProviders).concat(turnOn ? [] : PROVIDER);
        await getLibraryStructureApi(api).updateLibraryOptions({
            updateLibraryOptionsDto: { Id: folder.ItemId, LibraryOptions: libraryOptions }
        });
    }

    void queryClient.invalidateQueries({ queryKey: [ QUERY_KEY ] });
    invalidateVirtualFolders();

    return { isSaved: true };
};

/** Forgets every season; those that are found again are kept, so a run that is stopped goes on where it was. */
const forgetAll = async () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('No ApiClient available');
    await client.ajax({ type: 'POST', url: client.getUrl('Toridame/SegmentDetection/Reanalyze') });
};

const onPatternInput = (e: React.FormEvent<HTMLDivElement>) => {
    const input = e.target as HTMLInputElement;
    input.setCustomValidity(isPattern(input.value) ? '' : globalize.translate('IntroSkipperPatternError'));
};

const Field = ({ field, value }: { field: IntroField, value: IntroOptions[string] }) => {
    const { name, type } = field;
    const label = globalize.translate(`IntroOption${name}`);
    const help = globalize.translate(`IntroOption${name}Help`);

    const { data: limits } = useMachineLimits();

    if (type === 'limit') {
        return <LimitField name={name} label={label} help={help} value={Number(value)} max={field.max} />;
    }

    if (type === 'check') {
        return (
            <FormControl>
                <FormControlLabel control={<Checkbox name={name} defaultChecked={Boolean(value)} />} label={label} />
                <FormHelperText>{help}</FormHelperText>
                {name === 'UseGraphicsCard' && limits?.GraphicsCard === false && (
                    <Alert severity='info'>{globalize.translate('LimitNoCard')}</Alert>
                )}
            </FormControl>
        );
    }

    if (type === 'number') {
        const { min, max, normal, step = 1 } = field;
        return (
            <TextField
                name={name}
                type='number'
                defaultValue={value}
                label={label}
                helperText={`${help} ${globalize.translate('IntroSkipperRange', min, max, normal)}`}
                slotProps={{ htmlInput: { min, max, step, required: true } }}
            />
        );
    }

    if (type === 'priority') {
        return (
            <TextField name={name} select defaultValue={value} label={label} helperText={help}>
                {PRIORITIES.map(priority => (
                    <MenuItem key={priority} value={priority}>{globalize.translate(`Priority${priority}`)}</MenuItem>
                ))}
            </TextField>
        );
    }

    return (
        <TextField
            name={name}
            defaultValue={Array.isArray(value) ? value.join('\n') : value}
            label={label}
            helperText={help}
            multiline={type === 'list'}
            minRows={type === 'list' ? 2 : undefined}
            onInput={type === 'pattern' ? onPatternInput : undefined}
        />
    );
};

export const Component = () => {
    const navigation = useNavigation();
    const actionData = useActionData() as ActionData | undefined;
    const { data: config, isPending, isError } = useConfiguration();
    const { data: folders, isPending: isFoldersPending, isError: isFoldersError } = useVirtualFolders();
    const isSubmitting = navigation.state === 'submitting';

    if (isPending || isFoldersPending) return <Loading />;

    const options = (config as Configuration | undefined)?.IntroDetectionOptions;
    const libraries = folders?.filter(canDetect) || [];

    return (
        <Page
            id='introSkipperPage'
            className='mainAnimatedPage type-interior'
            title={globalize.translate('IntroSkipper')}
        >
            <Box className='content-primary' sx={{ maxWidth: 1040, width: '100%', mx: 'auto' }}>
                {isError || isFoldersError || !options ? (
                    <Alert severity='error'>{globalize.translate('IntroSkipperLoadError')}</Alert>
                ) : (
                    <Form method='POST'>
                        <Stack spacing={2.5}>
                            <DashboardHeader
                                title={globalize.translate('IntroSkipper')}
                                subtitle={globalize.translate('IntroSkipperHelp')}
                            />

                            <SavedToast
                                saved={actionData?.isSaved}
                                isSubmitting={isSubmitting}
                                message={globalize.translate('IntroSkipperSaved')}
                            />

                            <DashboardSection>
                                <TaskRunner
                                    taskKey={TASK_KEY}
                                    runText={globalize.translate('IntroSkipperRun')}
                                    redoText={globalize.translate('IntroSkipperRedo')}
                                    help={globalize.translate('IntroSkipperRunHelp')}
                                    redoWarning={globalize.translate('IntroSkipperRedoConfirm')}
                                    onRedo={forgetAll}
                                />

                                <FormControl component='fieldset'>
                                    <FormLabel component='legend'>{globalize.translate('LabelIntroLibraries')}</FormLabel>
                                    <FormGroup>
                                        {libraries.map(library => (
                                            <FormControlLabel
                                                key={library.ItemId}
                                                control={<Checkbox name='Library' value={library.ItemId} defaultChecked={isOn(library)} />}
                                                label={library.Name}
                                            />
                                        ))}
                                    </FormGroup>
                                    <FormHelperText>{globalize.translate('LabelIntroLibrariesHelp')}</FormHelperText>
                                </FormControl>
                            </DashboardSection>

                            {SECTIONS.map(({ title, fields }) => (
                                <DashboardSection key={title} title={globalize.translate(title)}>
                                    {fields.map(field => <Field key={field.name} field={field} value={options[field.name]} />)}
                                </DashboardSection>
                            ))}

                            <Typography color='text.secondary'>
                                {globalize.translate('IntroSkipperPerUser')}{' '}
                                <Link component={RouterLink} to='/mypreferencesplayback'>{globalize.translate('IntroSkipperPerUserLink')}</Link>
                            </Typography>

                            <Button type='submit' size='large' loading={isSubmitting}>
                                {globalize.translate('Save')}
                            </Button>
                        </Stack>
                    </Form>
                )}
            </Box>
        </Page>
    );
};

Component.displayName = 'IntroSkipperPage';
