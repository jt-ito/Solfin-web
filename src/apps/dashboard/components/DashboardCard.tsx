import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type FC, type ReactNode } from 'react';

interface DashboardHeaderProps {
    title: string;
    subtitle?: string;
    action?: ReactNode;
}

export const DashboardHeader: FC<DashboardHeaderProps> = ({ title, subtitle, action }) => (
    <Box
        sx={{
            p: { xs: 2, sm: 2.5 },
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
                <Typography variant='h1' sx={{ fontSize: { xs: '1.5rem', sm: '1.8rem' }, fontWeight: 700, m: 0 }}>
                    {title}
                </Typography>
                {subtitle && (
                    <Typography color='text.secondary' sx={{ fontSize: '0.92rem', mt: 0.6 }}>
                        {subtitle}
                    </Typography>
                )}
            </Box>
            {action}
        </Stack>
    </Box>
);

interface DashboardSectionProps {
    title?: string;
    children: ReactNode;
}

export const DashboardSection: FC<DashboardSectionProps> = ({ title, children }) => (
    <Box
        sx={{
            p: { xs: 2, sm: 2.5 },
            borderRadius: '16px',
            backgroundColor: '#14131c',
            border: '1px solid rgba(255, 255, 255, 0.08)'
        }}
    >
        <Stack spacing={2.5}>
            {title && (
                <Typography variant='h2' sx={{ fontSize: '1.05rem', fontWeight: 700, color: '#b4a5f8', m: 0 }}>
                    {title}
                </Typography>
            )}
            {children}
        </Stack>
    </Box>
);
