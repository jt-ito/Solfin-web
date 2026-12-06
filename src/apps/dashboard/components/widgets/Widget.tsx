import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
        <Box>
            <Button
                component={RouterLink}
                to={href}
                variant='text'
                color='inherit'
                endIcon={<ChevronRight />}
                sx={{
                    marginTop: 1
                }}
            >
                <Typography variant='h3' component='span'>
                    {title}
                </Typography>
            </Button>

            <Typography variant='body2' color='text.secondary' sx={{ marginBottom: 1 }}>
                {globalize.translate(help)}
            </Typography>

            {children}
        </Box>
    );
};

export default Widget;
