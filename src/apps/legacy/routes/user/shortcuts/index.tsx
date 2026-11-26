import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { FC, useCallback, useEffect, useState } from 'react';

import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import globalize from 'lib/globalize';
import { getShortcuts, setShortcuts } from 'scripts/extras';
import {
    DEFAULT_SHORTCUTS,
    describeCombo,
    eventToCombo,
    isAssignable,
    SHORTCUT_ACTIONS,
    type ShortcutAction,
    type ShortcutMap
} from 'scripts/extrasFormat';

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

const ShortcutsPage: FC = () => {
    const [ shortcuts, setShortcutsState ] = useState<ShortcutMap>(getShortcuts);
    const [ capturing, setCapturing ] = useState<ShortcutAction>();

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
            id='shortcutsPage'
            title={globalize.translate('ExtrasShortcuts')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page'>
                <Stack spacing={3} sx={{ maxWidth: '40em', margin: '0 auto' }}>
                    <Typography variant='h2'>{globalize.translate('ExtrasShortcuts')}</Typography>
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
                </Stack>
            </div>
        </Page>
    );
};

export default ShortcutsPage;
