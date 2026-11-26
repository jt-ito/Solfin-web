import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import React, { useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { QUERY_KEY as CONFIGURATION_QUERY_KEY, useConfiguration } from 'hooks/useConfiguration';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { resetCustomization } from 'scripts/customization';
import {
    FEATURES,
    isCustomized,
    PRESETS,
    toPresetName,
    type FeatureInfo,
    type FeatureValues,
    type PresetName
} from 'scripts/features';
import { queryClient } from 'utils/query/queryClient';

// The switches are fields this fork added to the server configuration, which the SDK's type does not know.
type ConfigWithFeatures = Record<string, unknown>;

const GROUPS: FeatureInfo['group'][] = [ 'Browsing', 'Playback', 'Privacy', 'Information', 'Connections' ];
const PRESET_NAMES: PresetName[] = [ 'jellyfin', 'toridame', 'auto' ];
const PRESET_LABELS: Record<PresetName, [ string, string ]> = {
    jellyfin: [ 'PresetJellyfin', 'PresetJellyfinHelp' ],
    toridame: [ 'PresetToridame', 'PresetToridameHelp' ],
    auto: [ 'PresetAuto', 'PresetAutoHelp' ]
};

interface Recommendation {
    Id: string
    Label: string
    Current: string
    Recommended: string
    Reason: string
}

interface AutoConfiguration {
    Profile: {
        OperatingSystem: string
        Architecture: string
        CpuCores: number
        MemoryMb: number
        FfmpegHwaccels: string[]
        NvidiaDevice: boolean
        RenderNode?: string | null
    }
    Recommendations: Recommendation[]
}

const getClient = () => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('[features] not connected to a server');
    return client;
};

const loadAuto = (): Promise<AutoConfiguration> => {
    const client = getClient();
    return client.ajax({ type: 'GET', url: client.getUrl('Toridame/AutoConfiguration'), dataType: 'json' });
};

const applyAuto = (ids: string[]): Promise<void> => {
    const client = getClient();
    return client.ajax({
        type: 'POST',
        url: client.getUrl('Toridame/AutoConfiguration/Apply'),
        data: JSON.stringify(ids),
        contentType: 'application/json'
    });
};

const readValues = (config: ConfigWithFeatures): FeatureValues =>
    Object.fromEntries(FEATURES.map(f => [ f.key, config[f.field] !== false ])) as FeatureValues;

/** The name shown for the features: a preset when they match it exactly, otherwise the preset they started from, customized. */
const describe = (base: PresetName, values: FeatureValues) => {
    // The preset it started from wins when it still matches, since Toridame and Auto-detect have the same features
    const matching = !isCustomized(base, values) ? base : PRESET_NAMES.find(name => !isCustomized(name, values));
    return {
        preset: matching ?? base,
        customized: !matching
    };
};

export const Component = () => {
    const { data: config, isPending, isError } = useConfiguration();
    const [ base, setBase ] = useState<PresetName>('toridame');
    const [ values, setValues ] = useState<FeatureValues>(PRESETS.toridame);
    const [ saved, setSaved ] = useState(false);
    const [ saving, setSaving ] = useState(false);
    const [ failed, setFailed ] = useState(false);
    const [ auto, setAuto ] = useState<AutoConfiguration>();
    const [ autoFailed, setAutoFailed ] = useState(false);
    const [ skipped, setSkipped ] = useState<string[]>([]);
    // Looked at when the preset is chosen, and again after it was applied
    useEffect(() => {
        if (base !== 'auto') return;
        setAutoFailed(false);
        loadAuto().then(setAuto).catch(err => {
            console.error('[features] could not detect the system', err);
            setAutoFailed(true);
        });
    }, [ base, saved ]);

    const onAutoItem = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = event.target;
        setSkipped(previous => checked ? previous.filter(id => id !== name) : [ ...previous, name ]);
        setSaved(false);
    }, []);

    useEffect(() => {
        if (config) {
            setBase(toPresetName((config as ConfigWithFeatures).FeaturePreset));
            setValues(readValues(config as ConfigWithFeatures));
        }
    }, [ config ]);

    const onPreset = useCallback((event: React.MouseEvent<HTMLElement>) => {
        const name = toPresetName(event.currentTarget.dataset.preset);
        setBase(name);
        setValues(PRESETS[name]);
        setSaved(false);
    }, []);

    const onFeature = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = event.target;
        setValues(previous => ({ ...previous, [name]: checked }));
        setSaved(false);
    }, []);

    const onSave = useCallback(async () => {
        const api = ServerConnections.getApi();
        if (!api) return;

        setSaving(true);
        setFailed(false);
        try {
            const { data: current } = await getSystemApi(api).getConfiguration();
            const next = current as ConfigWithFeatures;
            next.FeaturePreset = describe(base, values).preset;
            for (const feature of FEATURES) next[feature.field] = values[feature.key];

            await getSystemApi(api).updateConfiguration({ serverConfiguration: current });
            resetCustomization();
            void queryClient.invalidateQueries({ queryKey: [ CONFIGURATION_QUERY_KEY ] });
            if (describe(base, values).preset === 'auto') {
                const ids = (auto?.Recommendations ?? []).map(r => r.Id).filter(id => !skipped.includes(id));
                if (ids.length) await applyAuto(ids);
            }

            setSaved(true);
        } catch (err) {
            console.error('[features] could not save', err);
            setFailed(true);
        } finally {
            setSaving(false);
        }
    }, [ base, values, auto, skipped ]);

    if (isPending) return <Loading />;

    const { preset, customized } = describe(base, values);
    const title = globalize.translate(PRESET_LABELS[preset][0]);

    return (
        <Page
            id='dashboardFeaturesPage'
            title={globalize.translate('TabFeatures')}
            className='type-interior mainAnimatedPage'
        >
            <Box className='content-primary'>
                {isError ? (
                    <Alert severity='error'>{globalize.translate('SettingsPageLoadError')}</Alert>
                ) : (
                    <Stack spacing={3}>
                        <Typography variant='h1'>{globalize.translate('TabFeatures')}</Typography>

                        <Typography variant='body2' color='text.secondary'>
                            {globalize.translate('FeaturePresetsHelp')}
                        </Typography>

                        {saved && <Alert severity='success'>{globalize.translate('SettingsSaved')}</Alert>}
                        {failed && <Alert severity='error'>{globalize.translate('FeaturesSaveError')}</Alert>}

                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                            {PRESET_NAMES.map(name => {
                                const selected = preset === name;
                                return (
                                    <Card
                                        key={name}
                                        variant='outlined'
                                        sx={{ flex: 1, borderWidth: 2, borderColor: selected ? 'primary.main' : 'divider' }}
                                    >
                                        <CardActionArea data-preset={name} onClick={onPreset}>
                                            <CardContent>
                                                <Typography variant='h3'>
                                                    {globalize.translate(PRESET_LABELS[name][0])}
                                                    {selected && customized && ` ${globalize.translate('PresetCustomized')}`}
                                                </Typography>
                                                <Typography variant='body2' color='text.secondary'>
                                                    {globalize.translate(PRESET_LABELS[name][1])}
                                                </Typography>
                                            </CardContent>
                                        </CardActionArea>
                                    </Card>
                                );
                            })}
                        </Stack>

                        {preset === 'auto' && (
                            <Stack spacing={1}>
                                <Typography variant='h2'>{globalize.translate('AutoDetected')}</Typography>
                                {autoFailed && <Alert severity='error'>{globalize.translate('AutoDetectFailed')}</Alert>}
                                {auto && (
                                    <>
                                        <Typography variant='body2' color='text.secondary'>
                                            {globalize.translate(
                                                'AutoDetectedSystem',
                                                `${auto.Profile.OperatingSystem} ${auto.Profile.Architecture}`,
                                                auto.Profile.CpuCores,
                                                Math.round(auto.Profile.MemoryMb / 1024 * 10) / 10,
                                                auto.Profile.FfmpegHwaccels.join(', ') || globalize.translate('LogLevel.None')
                                            )}
                                        </Typography>
                                        {auto.Recommendations.length === 0 ? (
                                            <Alert severity='success'>{globalize.translate('AutoDetectNothing')}</Alert>
                                        ) : auto.Recommendations.map(rec => (
                                            <Box key={rec.Id}>
                                                <FormControlLabel
                                                    control={
                                                        <Checkbox
                                                            name={rec.Id}
                                                            checked={!skipped.includes(rec.Id)}
                                                            onChange={onAutoItem}
                                                        />
                                                    }
                                                    label={`${rec.Label}: ${rec.Current} → ${rec.Recommended}`}
                                                />
                                                <Typography variant='caption' color='text.secondary' display='block' sx={{ ml: 4, mt: -1 }}>
                                                    {rec.Reason}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </>
                                )}
                            </Stack>
                        )}

                        <Typography variant='subtitle1'>
                            {globalize.translate('PresetCurrent', title)}
                            {customized && ` ${globalize.translate('PresetCustomized')}`}
                        </Typography>

                        {GROUPS.map(group => (
                            <Stack key={group}>
                                <Typography variant='h2'>{globalize.translate(`FeatureGroup${group}`)}</Typography>
                                {FEATURES.filter(f => f.group === group).map(feature => (
                                    <Box key={feature.key}>
                                        <FormControlLabel
                                            control={
                                                <Checkbox
                                                    name={feature.key}
                                                    checked={values[feature.key]}
                                                    onChange={onFeature}
                                                />
                                            }
                                            label={globalize.translate(feature.label)}
                                        />
                                        <Typography variant='caption' color='text.secondary' display='block' sx={{ ml: 4, mt: -1 }}>
                                            {globalize.translate(feature.help)}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        ))}

                        <Box>
                            <Button variant='contained' onClick={onSave} disabled={saving}>
                                {globalize.translate('Save')}
                            </Button>
                        </Box>
                    </Stack>
                )}
            </Box>
        </Page>
    );
};

Component.displayName = 'FeaturesPage';
