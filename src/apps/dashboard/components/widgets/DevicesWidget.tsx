import React, { useCallback, useEffect, useState } from 'react';
import globalize from 'lib/globalize';
import Widget from './Widget';
import DeviceCard from 'apps/dashboard/features/devices/components/DeviceCard';
import Button from '@mui/material/Button';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useLiveSessions from 'apps/dashboard/features/sessions/hooks/useLiveSessions';
import toast from 'components/toast/toast';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import {
    DEFAULT_INACTIVE_THRESHOLD_MINUTES,
    INACTIVE_THRESHOLD_STORAGE_KEY
} from 'scripts/inactiveKickUtils';

function getInitialThreshold(): number {
    try {
        const raw = localStorage.getItem(INACTIVE_THRESHOLD_STORAGE_KEY);
        const parsed = raw ? Number.parseInt(raw, 10) : NaN;
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_INACTIVE_THRESHOLD_MINUTES;
    } catch {
        return DEFAULT_INACTIVE_THRESHOLD_MINUTES;
    }
}

const DevicesWidget = () => {
    const { data: devices } = useLiveSessions();
    const [ savedThreshold, setSavedThreshold ] = useState<number>(getInitialThreshold);
    const [ draftInput, setDraftInput ] = useState<string>(() => String(getInitialThreshold()));
    const [ savedAutoKick, setSavedAutoKick ] = useState<boolean>(false);
    const [ draftAutoKick, setDraftAutoKick ] = useState<boolean>(false);

    useEffect(() => {
        const apiClient = ServerConnections.currentApiClient();
        if (!apiClient) {
            return;
        }

        let cancelled = false;
        apiClient.ajax({
            type: 'GET',
            url: apiClient.getUrl('Sessions/InactiveKickSettings'),
            dataType: 'json'
        }).then((res) => {
            if (cancelled || !res) {
                return;
            }
            const enabled = Boolean(res.Enabled);
            const minutes = typeof res.ThresholdMinutes === 'number' ? res.ThresholdMinutes : DEFAULT_INACTIVE_THRESHOLD_MINUTES;
            setSavedAutoKick(enabled);
            setDraftAutoKick(enabled);
            setSavedThreshold(minutes);
            setDraftInput(String(minutes));
        }).catch(() => undefined);

        return () => {
            cancelled = true;
        };
    }, []);

    const trimmedDraft = draftInput.trim();
    const parsedDraft = trimmedDraft === '' ? NaN : Number.parseInt(trimmedDraft, 10);
    const isValidDraft = Number.isFinite(parsedDraft) && parsedDraft >= 0 && parsedDraft <= 1440;
    const hasChanged = isValidDraft && (parsedDraft !== savedThreshold || draftAutoKick !== savedAutoKick);

    const onThresholdChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const digitsOnly = e.target.value.replace(/\D/g, '');
        setDraftInput(digitsOnly);
    }, []);

    const onAutoKickChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setDraftAutoKick(e.target.checked);
    }, []);

    const onSaveThreshold = useCallback(async () => {
        if (!hasChanged) {
            return;
        }

        const apiClient = ServerConnections.currentApiClient();
        try {
            if (apiClient) {
                await apiClient.ajax({
                    type: 'POST',
                    url: apiClient.getUrl('Sessions/InactiveKickSettings'),
                    data: JSON.stringify({
                        Enabled: draftAutoKick,
                        ThresholdMinutes: parsedDraft
                    }),
                    contentType: 'application/json'
                });
            }

            setSavedThreshold(parsedDraft);
            setDraftInput(String(parsedDraft));
            setSavedAutoKick(draftAutoKick);
            try {
                localStorage.setItem(INACTIVE_THRESHOLD_STORAGE_KEY, String(parsedDraft));
            } catch {
                // Ignore storage errors
            }
            toast(`Inactive kick settings saved (${parsedDraft} min, auto-kick ${draftAutoKick ? 'on' : 'off'})`);
        } catch (err) {
            console.error('[DevicesWidget] failed to save inactive kick settings', err);
            toast('Failed to save inactive kick settings');
        }
    }, [ draftAutoKick, hasChanged, parsedDraft ]);

    const onInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && hasChanged) {
            onSaveThreshold().catch(() => undefined);
        }
    }, [ hasChanged, onSaveThreshold ]);

    return (
        <Widget
            title={globalize.translate('HeaderDevices')}
            href='/dashboard/devices'
            help='DashboardHelpWidgetDevices'
        >
            <Stack direction='row' alignItems='center' flexWrap='wrap' gap={1.5} sx={{ mb: 1.5 }}>
                <FormControlLabel
                    control={
                        <Switch
                            size='small'
                            checked={draftAutoKick}
                            onChange={onAutoKickChange}
                        />
                    }
                    label='Auto-kick after'
                    slotProps={{ typography: { variant: 'body2', color: 'text.secondary' } }}
                    sx={{ mr: 0 }}
                />
                <TextField
                    type='text'
                    variant='outlined'
                    size='small'
                    hiddenLabel
                    value={draftInput}
                    onChange={onThresholdChange}
                    onKeyDown={onInputKeyDown}
                    slotProps={{
                        htmlInput: {
                            inputMode: 'numeric',
                            pattern: '[0-9]*',
                            maxLength: 4,
                            'aria-label': 'Inactive kick threshold in minutes'
                        }
                    }}
                    sx={{
                        width: 68,
                        '& .MuiOutlinedInput-root': {
                            height: 34,
                            padding: 0
                        },
                        '& .MuiOutlinedInput-input': {
                            padding: 0,
                            textAlign: 'center',
                            height: '34px',
                            lineHeight: '34px',
                            boxSizing: 'border-box'
                        },
                        '& .MuiOutlinedInput-input:focus, & .MuiOutlinedInput-input:focus-visible': {
                            outline: 'none !important',
                            boxShadow: 'none !important'
                        }
                    }}
                />
                <Typography variant='body2' color='text.secondary'>
                    minutes paused
                </Typography>
                <Button
                    variant='contained'
                    size='small'
                    disabled={!hasChanged}
                    onClick={onSaveThreshold}
                    sx={{
                        height: 34,
                        minWidth: 64,
                        borderRadius: '999px',
                        textTransform: 'none',
                        fontWeight: 600
                    }}
                >
                    Save
                </Button>
            </Stack>
            <Stack direction='row' flexWrap='wrap' gap={2}>
                {devices?.map(device => (
                    <DeviceCard
                        key={device.Id}
                        device={device}
                        inactiveThresholdMinutes={savedThreshold}
                    />
                ))}
            </Stack>
        </Widget>
    );
};

export default DevicesWidget;
