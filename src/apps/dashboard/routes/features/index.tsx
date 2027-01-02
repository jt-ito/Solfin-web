import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import MemoryIcon from '@mui/icons-material/Memory';
import SaveIcon from '@mui/icons-material/Save';
import SettingsIcon from '@mui/icons-material/Settings';
import TuneIcon from '@mui/icons-material/Tune';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { getSystemApi } from '@jellyfin/sdk/lib/utils/api/system-api';
import React, { useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import SavedToast from 'apps/dashboard/components/SavedToast';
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

const LEFT_GROUPS: FeatureInfo['group'][] = [ 'Browsing', 'Privacy' ];
const RIGHT_GROUPS: FeatureInfo['group'][] = [ 'Playback', 'Information', 'Connections' ];
const PRESET_NAMES: PresetName[] = [ 'jellyfin', 'toridame', 'auto' ];
const PRESET_LABELS: Record<PresetName, [ string, string ]> = {
    jellyfin: [ 'PresetJellyfin', 'PresetJellyfinHelp' ],
    toridame: [ 'PresetToridame', 'PresetToridameHelp' ],
    auto: [ 'PresetAuto', 'PresetAutoHelp' ]
};
const PRESET_ICONS: Record<PresetName, React.ReactNode> = {
    jellyfin: <TuneIcon fontSize='small' />,
    toridame: <AutoAwesomeIcon fontSize='small' />,
    auto: <MemoryIcon fontSize='small' />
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
    // The preset it started from wins when it still matches, since Solfin and Auto-detect have the same features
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
    const [ dirty, setDirty ] = useState(false);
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
        setDirty(true);
    }, []);

    useEffect(() => {
        if (config) {
            setBase(toPresetName((config as ConfigWithFeatures).FeaturePreset));
            setValues(readValues(config as ConfigWithFeatures));
            setDirty(false);
        }
    }, [ config ]);

    const onPreset = useCallback((event: React.MouseEvent<HTMLElement>) => {
        const name = toPresetName(event.currentTarget.dataset.preset);
        setBase(name);
        setValues(PRESETS[name]);
        setSaved(false);
        setDirty(true);
    }, []);

    const onFeature = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = event.target;
        setValues(previous => ({ ...previous, [name]: checked }));
        setSaved(false);
        setDirty(true);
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
    const presetStatusLabel = customized ?
        `${globalize.translate('PresetCurrent', title)} ${globalize.translate('PresetCustomized')}` :
        globalize.translate('PresetCurrent', title);

    const renderGroupCard = (group: FeatureInfo['group']) => (
        <Box
            key={group}
            sx={{
                p: 2.5,
                borderRadius: '16px',
                backgroundColor: '#14131c',
                border: '1px solid rgba(255, 255, 255, 0.08)'
            }}
        >
            <Typography
                variant='h2'
                sx={{
                    fontSize: '1.02rem',
                    fontWeight: 700,
                    color: '#b4a5f8',
                    mb: 1.25,
                    mt: 0
                }}
            >
                {globalize.translate(`FeatureGroup${group}`)}
            </Typography>
            <Stack divider={<Box sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }} />}>
                {FEATURES.filter(f => f.group === group).map(feature => (
                    <Stack
                        key={feature.key}
                        direction='row'
                        justifyContent='space-between'
                        alignItems='center'
                        spacing={2}
                        sx={{ py: 1.1 }}
                    >
                        <Box sx={{ minWidth: 0 }}>
                            <Typography fontWeight={600} fontSize='0.92rem' sx={{ color: '#f4f4f7' }}>
                                {globalize.translate(feature.label)}
                            </Typography>
                            <Typography variant='caption' color='text.secondary' display='block' sx={{ lineHeight: 1.4, mt: 0.2 }}>
                                {globalize.translate(feature.help)}
                            </Typography>
                        </Box>
                        <Switch
                            name={feature.key}
                            checked={values[feature.key]}
                            onChange={onFeature}
                        />
                    </Stack>
                ))}
            </Stack>
        </Box>
    );

    return (
        <Page
            id='dashboardFeaturesPage'
            title={globalize.translate('TabFeatures')}
            className='type-interior mainAnimatedPage'
        >
            <Box
                className='content-primary'
                sx={{
                    maxWidth: 1120,
                    width: '100%',
                    mx: 'auto',
                    pb: 4
                }}
            >
                {isError ? (
                    <Alert severity='error'>{globalize.translate('SettingsPageLoadError')}</Alert>
                ) : (
                    <Stack spacing={2.5}>
                        <Box
                            sx={{
                                p: { xs: 2, sm: 2.5 },
                                mt: 1,
                                borderRadius: '18px',
                                background: 'linear-gradient(135deg, rgba(180, 165, 248, 0.1) 0%, rgba(19, 19, 26, 0.92) 60%)',
                                border: '1px solid rgba(255, 255, 255, 0.09)'
                            }}
                        >
                            <Stack
                                direction={{ xs: 'column', sm: 'row' }}
                                justifyContent='space-between'
                                alignItems={{ xs: 'flex-start', sm: 'center' }}
                                spacing={2}
                            >
                                <Box>
                                    <Stack direction='row' spacing={1.25} alignItems='center' flexWrap='wrap' useFlexGap>
                                        <Typography variant='h1' sx={{ fontSize: { xs: '1.5rem', sm: '1.8rem' }, fontWeight: 700, m: 0 }}>
                                            {globalize.translate('TabFeatures')}
                                        </Typography>
                                        <Chip
                                            size='small'
                                            icon={<SettingsIcon sx={{ fontSize: '0.95rem !important' }} />}
                                            label={presetStatusLabel}
                                            sx={{
                                                backgroundColor: 'rgba(180, 165, 248, 0.16)',
                                                color: '#b4a5f8',
                                                border: '1px solid rgba(180, 165, 248, 0.3)',
                                                fontWeight: 600
                                            }}
                                        />
                                    </Stack>
                                    <Typography color='text.secondary' sx={{ fontSize: '0.92rem', mt: 0.75 }}>
                                        {globalize.translate('FeaturePresetsHelp')}
                                    </Typography>
                                </Box>
                                <Button
                                    variant='contained'
                                    startIcon={<SaveIcon />}
                                    onClick={onSave}
                                    disabled={saving}
                                    loading={saving}
                                    loadingPosition='start'
                                    sx={{ flexShrink: 0, fontWeight: 700 }}
                                >
                                    {globalize.translate('Save')}
                                </Button>
                            </Stack>
                        </Box>

                        <SavedToast saved={saved} isSubmitting={saving} dirty={dirty} />
                        {failed && <Alert severity='error'>{globalize.translate('FeaturesSaveError')}</Alert>}

                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                                gap: 2
                            }}
                        >
                            {PRESET_NAMES.map(name => {
                                const selected = preset === name;
                                return (
                                    <Card
                                        key={name}
                                        elevation={0}
                                        sx={{
                                            borderRadius: '16px',
                                            backgroundColor: selected ? '#1b1826' : '#14131c',
                                            backgroundImage: 'none',
                                            border: selected ?
                                                '1px solid rgba(180, 165, 248, 0.65)' :
                                                '1px solid rgba(255, 255, 255, 0.08)',
                                            boxShadow: selected ?
                                                '0 10px 28px rgba(180, 165, 248, 0.14)' :
                                                '0 8px 24px rgba(0, 0, 0, 0.25)',
                                            transition: 'border-color 0.16s ease, background-color 0.16s ease, transform 0.16s ease',
                                            '&:hover': {
                                                borderColor: selected ? 'rgba(180, 165, 248, 0.85)' : 'rgba(180, 165, 248, 0.3)',
                                                transform: 'translateY(-1px)'
                                            }
                                        }}
                                    >
                                        <CardActionArea
                                            data-preset={name}
                                            onClick={onPreset}
                                            sx={{ height: '100%', alignItems: 'flex-start', display: 'flex' }}
                                        >
                                            <CardContent sx={{ width: '100%', p: 2.25 }}>
                                                <Stack direction='row' justifyContent='space-between' alignItems='center' mb={1}>
                                                    <Stack direction='row' spacing={1} alignItems='center'>
                                                        <Box
                                                            sx={{
                                                                width: 32,
                                                                height: 32,
                                                                borderRadius: '10px',
                                                                display: 'inline-flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                backgroundColor: selected ?
                                                                    'rgba(180, 165, 248, 0.2)' :
                                                                    'rgba(255, 255, 255, 0.06)',
                                                                color: selected ? '#b4a5f8' : 'rgba(255, 255, 255, 0.72)'
                                                            }}
                                                        >
                                                            {PRESET_ICONS[name]}
                                                        </Box>
                                                        <Typography variant='h3' sx={{ fontSize: '1.05rem', fontWeight: 700, m: 0 }}>
                                                            {globalize.translate(PRESET_LABELS[name][0])}
                                                        </Typography>
                                                    </Stack>
                                                    {selected && (
                                                        <CheckCircleIcon sx={{ fontSize: '1.15rem', color: '#b4a5f8' }} />
                                                    )}
                                                </Stack>
                                                <Typography variant='body2' color='text.secondary' sx={{ lineHeight: 1.45 }}>
                                                    {globalize.translate(PRESET_LABELS[name][1])}
                                                </Typography>
                                                {selected && customized && (
                                                    <Chip
                                                        size='small'
                                                        label={globalize.translate('PresetCustomized')}
                                                        sx={{
                                                            mt: 1.25,
                                                            height: 22,
                                                            fontSize: '0.72rem',
                                                            backgroundColor: 'rgba(180, 165, 248, 0.16)',
                                                            color: '#b4a5f8'
                                                        }}
                                                    />
                                                )}
                                            </CardContent>
                                        </CardActionArea>
                                    </Card>
                                );
                            })}
                        </Box>

                        {preset === 'auto' && (
                            <Box
                                sx={{
                                    p: 2.5,
                                    borderRadius: '16px',
                                    backgroundColor: '#14131c',
                                    border: '1px solid rgba(180, 165, 248, 0.2)'
                                }}
                            >
                                <Stack spacing={1.5}>
                                    <Typography variant='h2' sx={{ fontSize: '1.1rem', fontWeight: 700, m: 0 }}>
                                        {globalize.translate('AutoDetected')}
                                    </Typography>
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
                                            ) : (
                                                <Stack divider={<Box sx={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }} />}>
                                                    {auto.Recommendations.map(rec => (
                                                        <Stack
                                                            key={rec.Id}
                                                            direction='row'
                                                            justifyContent='space-between'
                                                            alignItems='center'
                                                            spacing={2}
                                                            sx={{ py: 1.25 }}
                                                        >
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography fontWeight={600} fontSize='0.92rem'>
                                                                    {`${rec.Label}: ${rec.Current} → ${rec.Recommended}`}
                                                                </Typography>
                                                                <Typography variant='caption' color='text.secondary' display='block'>
                                                                    {rec.Reason}
                                                                </Typography>
                                                            </Box>
                                                            <Switch
                                                                name={rec.Id}
                                                                checked={!skipped.includes(rec.Id)}
                                                                onChange={onAutoItem}
                                                            />
                                                        </Stack>
                                                    ))}
                                                </Stack>
                                            )}
                                        </>
                                    )}
                                </Stack>
                            </Box>
                        )}

                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                                gap: 2,
                                alignItems: 'start'
                            }}
                        >
                            <Stack spacing={2}>
                                {LEFT_GROUPS.map(renderGroupCard)}
                            </Stack>
                            <Stack spacing={2}>
                                {RIGHT_GROUPS.map(renderGroupCard)}
                            </Stack>
                        </Box>

                        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Button
                                variant='contained'
                                startIcon={<SaveIcon />}
                                onClick={onSave}
                                disabled={saving}
                                loading={saving}
                                loadingPosition='start'
                                sx={{ fontWeight: 700 }}
                            >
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
