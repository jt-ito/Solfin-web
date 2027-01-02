import Alert, { type AlertColor } from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import React, { useCallback } from 'react';

interface ModernToastProps {
    open: boolean;
    message: string;
    severity?: AlertColor;
    autoHideDuration?: number;
    onClose: () => void;
}

const SEVERITY_STYLES: Record<AlertColor, { backgroundColor: string; color: string; border: string; iconColor: string }> = {
    success: {
        backgroundColor: 'rgba(24, 36, 29, 0.92)',
        color: '#bbf7d0',
        border: '1px solid rgba(74, 222, 128, 0.4)',
        iconColor: '#4ade80'
    },
    info: {
        backgroundColor: 'rgba(27, 25, 42, 0.92)',
        color: '#e4ddff',
        border: '1px solid rgba(180, 165, 248, 0.4)',
        iconColor: '#b4a5f8'
    },
    warning: {
        backgroundColor: 'rgba(38, 30, 18, 0.92)',
        color: '#fde68a',
        border: '1px solid rgba(251, 191, 36, 0.4)',
        iconColor: '#fbbf24'
    },
    error: {
        backgroundColor: 'rgba(42, 22, 25, 0.92)',
        color: '#fecaca',
        border: '1px solid rgba(248, 113, 113, 0.4)',
        iconColor: '#f87171'
    }
};

/** Bottom-right glassmorphic toast matching the dashboard SavedToast style. */
const ModernToast = ({
    open,
    message,
    severity = 'success',
    autoHideDuration = 3500,
    onClose
}: ModernToastProps) => {
    const handleClose = useCallback((_event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') {
            return;
        }
        onClose();
    }, [ onClose ]);

    const palette = SEVERITY_STYLES[severity];

    return (
        <Snackbar
            open={open}
            autoHideDuration={autoHideDuration}
            onClose={handleClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
            <Alert
                onClose={handleClose}
                severity={severity}
                variant='filled'
                sx={{
                    borderRadius: '14px',
                    backgroundColor: palette.backgroundColor,
                    backdropFilter: 'blur(12px)',
                    color: palette.color,
                    border: palette.border,
                    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.5)',
                    fontWeight: 600,
                    '& .MuiAlert-icon': {
                        color: palette.iconColor
                    }
                }}
            >
                {message}
            </Alert>
        </Snackbar>
    );
};

export default ModernToast;
