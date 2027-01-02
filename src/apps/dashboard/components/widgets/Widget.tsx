import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ChevronRight from '@mui/icons-material/ChevronRight';
import React from 'react';
import { Link as RouterLink } from 'react-router-dom';

import globalize from 'lib/globalize';

type WidgetProps = {
    title: string;
    href: string;
    help: string;
    children: React.ReactNode;
};

const Widget = ({ title, href, help, children }: WidgetProps) => {
    return (
        <Box
            sx={{
                p: { xs: 2, sm: 2.5 },
                borderRadius: '18px',
                backgroundColor: 'rgba(19, 19, 24, 0.9)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)'
            }}
        >
            <Stack
                direction='row'
                justifyContent='space-between'
                alignItems='flex-start'
                spacing={1.5}
                sx={{ mb: 2 }}
            >
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant='h3' sx={{ fontSize: '1.12rem', fontWeight: 700, color: '#f6f6fa', m: 0 }}>
                        {title}
                    </Typography>
                    <Typography variant='body2' color='text.secondary' sx={{ mt: 0.35, fontSize: '0.84rem' }}>
                        {globalize.translate(help)}
                    </Typography>
                </Box>
                <Button
                    component={RouterLink}
                    to={href}
                    size='small'
                    endIcon={<ChevronRight sx={{ fontSize: '1rem !important' }} />}
                    sx={{
                        flexShrink: 0,
                        borderRadius: '999px',
                        px: 1.4,
                        py: 0.4,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        textTransform: 'none',
                        color: 'var(--nb-primary, #b4a5f8)',
                        backgroundColor: 'rgba(180, 165, 248, 0.1)',
                        border: '1px solid rgba(180, 165, 248, 0.24)',
                        '&:hover': {
                            backgroundColor: 'rgba(180, 165, 248, 0.2)'
                        }
                    }}
                >
                    Open
                </Button>
            </Stack>

            {children}
        </Box>
    );
};

export default Widget;
