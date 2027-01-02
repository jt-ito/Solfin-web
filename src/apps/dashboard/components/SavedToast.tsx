import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';

import ConfirmDialog from 'components/ConfirmDialog';
import globalize from 'lib/globalize';

interface SavedToastProps {
    saved?: boolean;
    isSubmitting?: boolean;
    message?: string;
    dirty?: boolean;
    trackUnsaved?: boolean;
}

const SavedToast = ({
    saved = false,
    isSubmitting = false,
    message,
    dirty,
    trackUnsaved
}: SavedToastProps) => {
    const [ open, setOpen ] = useState(false);
    const [ domDirty, setDomDirty ] = useState(false);
    const anchorRef = useRef<HTMLSpanElement | null>(null);
    const lastInteractionRef = useRef(0);

    const shouldTrack = trackUnsaved ?? !message;
    const isDirty = shouldTrack && (dirty ?? domDirty);

    useEffect(() => {
        if (isSubmitting) {
            setOpen(false);
            setDomDirty(false);
        } else if (saved) {
            setOpen(true);
            setDomDirty(false);
        }
    }, [ saved, isSubmitting ]);

    useEffect(() => {
        if (!shouldTrack || dirty !== undefined) return;

        const scope = anchorRef.current?.closest('form') ?? anchorRef.current?.closest('.content-primary');
        if (!scope) return;

        const markInteraction = () => {
            lastInteractionRef.current = Date.now();
        };

        const markDirty = (event: Event) => {
            const target = event.target as HTMLElement | null;
            if (!target) return;
            if (target instanceof HTMLInputElement && target.type === 'search') return;
            if (target.closest('[data-ignore-dirty="true"]')) return;

            const isUserDriven = event.isTrusted || Date.now() - lastInteractionRef.current < 800;
            if (isUserDriven) {
                setDomDirty(true);
            }
        };

        document.addEventListener('pointerdown', markInteraction, true);
        document.addEventListener('keydown', markInteraction, true);
        scope.addEventListener('input', markDirty);
        scope.addEventListener('change', markDirty);

        return () => {
            document.removeEventListener('pointerdown', markInteraction, true);
            document.removeEventListener('keydown', markInteraction, true);
            scope.removeEventListener('input', markDirty);
            scope.removeEventListener('change', markDirty);
        };
    }, [ shouldTrack, dirty ]);

    useEffect(() => {
        if (!isDirty || isSubmitting) return;

        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
        };

        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [ isDirty, isSubmitting ]);

    const blocker = useBlocker(isDirty && !isSubmitting);

    const handleClose = useCallback((_event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') {
            return;
        }
        setOpen(false);
    }, []);

    const handleStay = useCallback(() => {
        blocker.reset?.();
    }, [ blocker ]);

    const handleDiscard = useCallback(() => {
        setDomDirty(false);
        blocker.proceed?.();
    }, [ blocker ]);

    return (
        <>
            <span ref={anchorRef} style={{ display: 'none' }} />
            <Snackbar
                open={open}
                autoHideDuration={3300}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert
                    onClose={handleClose}
                    severity='success'
                    variant='filled'
                    sx={{
                        borderRadius: '14px',
                        backgroundColor: 'rgba(24, 36, 29, 0.92)',
                        backdropFilter: 'blur(12px)',
                        color: '#bbf7d0',
                        border: '1px solid rgba(74, 222, 128, 0.4)',
                        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
                        fontWeight: 600,
                        '& .MuiAlert-icon': {
                            color: '#4ade80'
                        }
                    }}
                >
                    {message ?? globalize.translate('SettingsSaved')}
                </Alert>
            </Snackbar>
            <Snackbar
                open={isDirty && !open && !isSubmitting}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <Alert
                    severity='warning'
                    variant='filled'
                    sx={{
                        borderRadius: '14px',
                        backgroundColor: 'rgba(38, 30, 18, 0.94)',
                        backdropFilter: 'blur(12px)',
                        color: '#fde68a',
                        border: '1px solid rgba(251, 191, 36, 0.45)',
                        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
                        fontWeight: 600,
                        '& .MuiAlert-icon': {
                            color: '#fbbf24'
                        }
                    }}
                >
                    You have unsaved changes.
                </Alert>
            </Snackbar>
            <ConfirmDialog
                open={blocker.state === 'blocked'}
                title='Unsaved changes'
                text='You have unsaved changes. Would you like to discard them and leave this page?'
                confirmButtonText='Discard changes'
                confirmButtonColor='error'
                onCancel={handleStay}
                onConfirm={handleDiscard}
            />
        </>
    );
};

export default SavedToast;
