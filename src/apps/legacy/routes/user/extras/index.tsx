import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, FC, useCallback, useState } from 'react';

import Page from 'components/Page';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import {
    getFlag,
    getProgressMode,
    getRandomType,
    setFlag,
    setProgressMode,
    setRandomType,
    type ExtraFlag,
    type RandomType
} from 'scripts/extras';
import {
    toProgressMode,
    type ProgressMode
} from 'scripts/extrasFormat';

interface FlagRowProps {
    name: ExtraFlag
    label: string
    help?: string
    value: boolean
    onChange: (name: ExtraFlag, value: boolean) => void
}

const FlagRow: FC<FlagRowProps> = ({ name, label, help, value, onChange }) => {
    const handleChange = useCallback((event: ChangeEvent<HTMLInputElement>) => onChange(name, event.target.checked), [ name, onChange ]);

    return (
        <FormControl fullWidth>
            <FormControlLabel
                control={<Checkbox checked={value} onChange={handleChange} />}
                label={label}
            />
            {help && <FormHelperText>{help}</FormHelperText>}
        </FormControl>
    );
};

const ExtrasPage: FC = () => {
    const { user } = useApi();
    const isAdmin = Boolean(user?.Policy?.IsAdministrator);

    const [ flags, setFlags ] = useState<Record<ExtraFlag, boolean>>(() => ({
        randomButton: getFlag('randomButton'),
        randomUnwatched: getFlag('randomUnwatched'),
        watchProgress: getFlag('watchProgress'),
        coloredRatings: getFlag('coloredRatings'),
        autoPip: getFlag('autoPip'),
        holdSpeed: getFlag('holdSpeed'),
        activeStreams: getFlag('activeStreams'),
        externalLinkIcons: getFlag('externalLinkIcons'),
        privateLibraries: getFlag('privateLibraries')
    }));
    const [ randomType, setRandomTypeState ] = useState<RandomType>(getRandomType);
    const [ progressMode, setProgressModeState ] = useState<ProgressMode>(getProgressMode);

    const onFlag = useCallback((name: ExtraFlag, value: boolean) => {
        setFlag(name, value);
        setFlags(previous => ({ ...previous, [name]: value }));
    }, []);

    const onRandomType = useCallback((event: SelectChangeEvent) => {
        const value = event.target.value as RandomType;
        setRandomType(value);
        setRandomTypeState(value);
    }, []);

    const onProgressMode = useCallback((event: SelectChangeEvent) => {
        const value = toProgressMode(event.target.value);
        setProgressMode(value);
        setProgressModeState(value);
    }, []);

    return (
        <Page
            id='extrasPage'
            title={globalize.translate('Extras')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page'>
                <Stack spacing={3} sx={{ maxWidth: '40em', margin: '0 auto' }}>
                    <Typography variant='h2'>{globalize.translate('Extras')}</Typography>
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('ExtrasHelp')}</Typography>

                    <Typography variant='h3'>{globalize.translate('ExtrasRandom')}</Typography>
                    <FlagRow name='randomButton' label={globalize.translate('ExtrasRandomEnable')} help={globalize.translate('ExtrasRandomHelp')} value={flags.randomButton} onChange={onFlag} />
                    <FlagRow name='randomUnwatched' label={globalize.translate('ExtrasRandomUnwatched')} value={flags.randomUnwatched} onChange={onFlag} />
                    <FormControl fullWidth>
                        <Select value={randomType} onChange={onRandomType} size='small' aria-label={globalize.translate('ExtrasRandomType')}>
                            <MenuItem value='all'>{globalize.translate('ExtrasRandomAll')}</MenuItem>
                            <MenuItem value='Movie'>{globalize.translate('Movies')}</MenuItem>
                            <MenuItem value='Series'>{globalize.translate('Shows')}</MenuItem>
                        </Select>
                    </FormControl>

                    <Typography variant='h3'>{globalize.translate('ExtrasDetails')}</Typography>
                    <FlagRow name='watchProgress' label={globalize.translate('ExtrasWatchProgress')} help={globalize.translate('ExtrasWatchProgressHelp')} value={flags.watchProgress} onChange={onFlag} />
                    <FormControl fullWidth>
                        <Select value={progressMode} onChange={onProgressMode} size='small' aria-label={globalize.translate('ExtrasWatchProgressMode')}>
                            <MenuItem value='percent'>{globalize.translate('ExtrasProgressPercent')}</MenuItem>
                            <MenuItem value='watched'>{globalize.translate('ExtrasProgressWatched')}</MenuItem>
                            <MenuItem value='remaining'>{globalize.translate('ExtrasProgressRemaining')}</MenuItem>
                        </Select>
                    </FormControl>
                    <FlagRow name='coloredRatings' label={globalize.translate('ExtrasColoredRatings')} help={globalize.translate('ExtrasColoredRatingsHelp')} value={flags.coloredRatings} onChange={onFlag} />
                    <FlagRow name='externalLinkIcons' label={globalize.translate('ExtrasLinkIcons')} help={globalize.translate('ExtrasLinkIconsHelp')} value={flags.externalLinkIcons} onChange={onFlag} />

                    <Typography variant='h3'>{globalize.translate('ExtrasPlayback')}</Typography>
                    <FlagRow name='holdSpeed' label={globalize.translate('ExtrasHoldSpeed')} help={globalize.translate('ExtrasHoldSpeedHelp')} value={flags.holdSpeed} onChange={onFlag} />
                    <FlagRow name='autoPip' label={globalize.translate('ExtrasAutoPip')} help={globalize.translate('ExtrasAutoPipHelp')} value={flags.autoPip} onChange={onFlag} />

                    {isAdmin && (
                        <>
                            <Typography variant='h3'>{globalize.translate('ExtrasAdmin')}</Typography>
                            <FlagRow name='activeStreams' label={globalize.translate('ExtrasActiveStreams')} help={globalize.translate('ExtrasActiveStreamsHelp')} value={flags.activeStreams} onChange={onFlag} />
                        </>
                    )}
                </Stack>
            </div>
        </Page>
    );
};

export default ExtrasPage;
