import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, FC, useCallback, useEffect, useState } from 'react';

import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import LinkButton from 'elements/emby-button/LinkButton';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';
import {
    getFlag,
    getProgressMode,
    getRandomType,
    getShortcuts,
    setFlag,
    setProgressMode,
    setRandomType,
    setShortcuts,
    type ExtraFlag,
    type RandomType
} from 'scripts/extras';
import {
    DEFAULT_SHORTCUTS,
    describeCombo,
    eventToCombo,
    isAssignable,
    SHORTCUT_ACTIONS,
    toProgressMode,
    type ProgressMode,
    type ShortcutAction,
    type ShortcutMap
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
    const [ shortcuts, setShortcutsState ] = useState<ShortcutMap>(getShortcuts);
    const [ capturing, setCapturing ] = useState<ShortcutAction>();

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

    const saveShortcuts = useCallback((map: ShortcutMap) => {
        setShortcuts(map);
        setShortcutsState(map);
    }, []);

    // While an action waits for a key, the next key press becomes its shortcut.
    useEffect(() => {
        if (!capturing) return;

        const onKeyDown = (event: KeyboardEvent) => {
            event.preventDefault();
            event.stopPropagation();

            if (event.code === 'Escape') {
                setCapturing(undefined);
                return;
            }

            const combo = eventToCombo(event);
            if (!combo) return;

            if (!isAssignable(combo)) {
                toast(globalize.translate('ShortcutReserved'));
                return;
            }

            const taken = SHORTCUT_ACTIONS.find(action => action !== capturing && shortcuts[action] === combo);
            if (taken) {
                toast(globalize.translate('ShortcutTaken', globalize.translate(`Shortcut_${taken}`)));
                return;
            }

            saveShortcuts({ ...shortcuts, [capturing]: combo });
            setCapturing(undefined);
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [ capturing, shortcuts, saveShortcuts ]);

    const onResetShortcuts = useCallback(() => saveShortcuts({ ...DEFAULT_SHORTCUTS }), [ saveShortcuts ]);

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

                    <Typography variant='h3'>{globalize.translate('ExtrasPrivate')}</Typography>
                    <FlagRow name='privateLibraries' label={globalize.translate('ExtrasPrivateLibraries')} help={globalize.translate('ExtrasPrivateLibrariesHelp')} value={flags.privateLibraries} onChange={onFlag} />
                    {flags.privateLibraries && (
                        <LinkButton href='#/privatelibraries' className='raised'>{globalize.translate('PrivateLibraries')}</LinkButton>
                    )}

                    <Typography variant='h3'>{globalize.translate('ExtrasShortcuts')}</Typography>
                    <Typography variant='body2' color='text.secondary'>{globalize.translate('ExtrasShortcutsHelp')}</Typography>
                    {SHORTCUT_ACTIONS.map(action => (
                        <ShortcutRow
                            key={action}
                            action={action}
                            combo={shortcuts[action]}
                            capturing={capturing === action}
                            onCapture={setCapturing}
                        />
                    ))}
                    <Button className='raised' title={globalize.translate('ExtrasShortcutsReset')} onClick={onResetShortcuts} />

                    <LinkButton href='#/bookmarks' className='raised'>{globalize.translate('Bookmarks')}</LinkButton>
                </Stack>
            </div>
        </Page>
    );
};

interface ShortcutRowProps {
    action: ShortcutAction
    combo: string
    capturing: boolean
    onCapture: (action: ShortcutAction | undefined) => void
}

const ShortcutRow: FC<ShortcutRowProps> = ({ action, combo, capturing, onCapture }) => {
    const onClick = useCallback(() => onCapture(capturing ? undefined : action), [ action, capturing, onCapture ]);

    return (
        <Stack direction='row' spacing={2} alignItems='center' justifyContent='space-between'>
            <span>{globalize.translate(`Shortcut_${action}`)}</span>
            <Button
                className='raised'
                title={capturing ? globalize.translate('ShortcutPressKey') : describeCombo(combo)}
                onClick={onClick}
            />
        </Stack>
    );
};

export default ExtrasPage;
