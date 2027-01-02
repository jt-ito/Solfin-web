import Box from '@mui/material/Box/Box';
import Stack from '@mui/material/Stack/Stack';
import type {} from '@mui/material/themeCssVarsAugmentation';
import Typography from '@mui/material/Typography/Typography';
import { type MRT_RowData, type MRT_TableInstance, type MRT_TableOptions, MaterialReactTable } from 'material-react-table';
import React from 'react';

import Page, { type PageProps } from 'components/Page';
import Alert from '@mui/material/Alert';

interface TablePageProps<T extends MRT_RowData> extends PageProps {
    title: string
    subtitle?: string
    table: MRT_TableInstance<T>
    isError?: boolean
    errorMessage?: string
}

export const DEFAULT_TABLE_OPTIONS: Partial<MRT_TableOptions<MRT_RowData>> = {
    // Clean full-width semantic table layout matching the preview
    enableColumnPinning: true,
    enableColumnResizing: false,
    enableColumnActions: false,
    layoutMode: 'semantic',

    // Sticky header/footer
    enableStickyFooter: true,
    enableStickyHeader: true,
    muiTableProps: {
        sx: {
            width: '100%',
            backgroundColor: '#14131c !important'
        }
    },
    muiTableContainerProps: {
        sx: {
            maxHeight: 'calc(100vh - 18rem)'
        }
    },
    muiTablePaperProps: {
        elevation: 0,
        sx: {
            borderRadius: '18px !important',
            backgroundColor: '#14131c !important',
            backgroundImage: 'none',
            border: '1px solid rgba(180, 165, 248, 0.12) !important',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
            overflow: 'hidden'
        }
    },
    muiTopToolbarProps: {
        sx: {
            backgroundColor: '#111018 !important',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            px: 2,
            py: 1.25
        }
    },
    muiBottomToolbarProps: {
        sx: {
            backgroundColor: '#111018 !important',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            px: 2,
            py: 0.75
        }
    },
    muiTableHeadCellProps: {
        sx: {
            backgroundColor: '#1a1824 !important',
            color: 'rgba(255, 255, 255, 0.76) !important',
            fontWeight: 700,
            fontSize: '0.76rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            py: 1.5,
            px: 2,
            borderBottom: '1px solid rgba(255, 255, 255, 0.08) !important'
        }
    },
    muiTableBodyRowProps: {
        sx: {
            backgroundColor: '#14131c !important',
            transition: 'background-color 0.14s ease',
            '&:hover td': {
                backgroundColor: 'rgba(180, 165, 248, 0.11) !important'
            }
        }
    },
    muiTableBodyCellProps: {
        sx: {
            backgroundColor: 'transparent !important',
            color: '#f4f4f7',
            fontSize: '0.88rem',
            py: 1.5,
            px: 2,
            borderBottom: '1px solid rgba(255, 255, 255, 0.06) !important'
        }
    }
};

const TablePage = <T extends MRT_RowData>({
    title,
    subtitle,
    table,
    isError,
    errorMessage,
    children,
    ...pageProps
}: TablePageProps<T>) => {
    return (
        <Page
            title={title}
            {...pageProps}
        >
            <Box
                className='content-primary'
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    maxWidth: 1360,
                    width: '100%',
                    mx: 'auto'
                }}
            >
                {isError ? (
                    <Alert severity='error'>{errorMessage}</Alert>
                ) : (
                    <>
                        <Box
                            sx={{
                                p: { xs: 2, sm: 2.5 },
                                mb: 2,
                                mt: 1,
                                borderRadius: '18px',
                                background: 'linear-gradient(135deg, rgba(180, 165, 248, 0.1) 0%, rgba(19, 19, 26, 0.92) 60%)',
                                border: '1px solid rgba(255, 255, 255, 0.09)'
                            }}
                        >
                            <Stack spacing={0.75}>
                                <Typography variant='h1' sx={{ fontSize: { xs: '1.5rem', sm: '1.8rem' }, fontWeight: 700, m: 0 }}>
                                    {title}
                                </Typography>
                                {subtitle && (
                                    <Typography color='text.secondary' sx={{ fontSize: '0.92rem' }}>
                                        {subtitle}
                                    </Typography>
                                )}
                            </Stack>
                        </Box>
                        <MaterialReactTable table={table} />
                    </>
                )}
            </Box>
            {children}
        </Page>
    );
};

export default TablePage;
