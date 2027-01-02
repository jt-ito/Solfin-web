import { getDisplayVersion } from '@jellyfin/sdk/lib/utils/versioning';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Skeleton from '@mui/material/Skeleton';
import RefreshIcon from '@mui/icons-material/Refresh';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import PowerSettingsNewIcon from '@mui/icons-material/PowerSettingsNew';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useQuery } from '@tanstack/react-query';
import React from 'react';

import { useSystemInfo } from 'hooks/useSystemInfo';
import globalize from 'lib/globalize';

import Widget from './Widget';

type ServerInfoWidgetProps = {
    onScanLibrariesClick?: () => void;
    onRestartClick?: () => void;
    onShutdownClick?: () => void;
    isScanning?: boolean;
    isRestarting?: boolean;
};

type GithubReleaseInfo = {
    tagName: string;
    htmlUrl: string;
};

function parseVersionParts(version?: string | null): number[] {
    if (!version) return [];
    const clean = version.trim().replace(/^v/i, '').split(/[-+]/)[0];
    return clean.split('.').map(part => {
        const n = Number.parseInt(part, 10);
        return Number.isFinite(n) ? n : 0;
    });
}

function isNewerVersion(latest: string, current?: string | null): boolean {
    const latestParts = parseVersionParts(latest);
    const currentParts = parseVersionParts(current);
    if (latestParts.length === 0 || currentParts.length === 0) return false;
    const len = Math.max(latestParts.length, currentParts.length);
    for (let i = 0; i < len; i++) {
        const a = latestParts[i] ?? 0;
        const b = currentParts[i] ?? 0;
        if (a > b) return true;
        if (a < b) return false;
    }
    return false;
}

async function fetchLatestRelease(repo: string, signal?: AbortSignal): Promise<GithubReleaseInfo | null> {
    try {
        const res = await fetch(`https://api.github.com/repos/jt-ito/${repo}/releases/latest`, {
            headers: { Accept: 'application/vnd.github+json' },
            signal
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (typeof data?.tag_name === 'string' && typeof data?.html_url === 'string') {
            return {
                tagName: data.tag_name,
                htmlUrl: data.html_url
            };
        }
        return null;
    } catch {
        return null;
    }
}

const ServerInfoWidget = ({
    onScanLibrariesClick,
    onRestartClick,
    onShutdownClick,
    isScanning,
    isRestarting = false
}: ServerInfoWidgetProps) => {
    const { data: systemInfo, isPending } = useSystemInfo();

    const displayServerVersion = getDisplayVersion(systemInfo?.Version);
    const displayWebVersion = getDisplayVersion(__PACKAGE_JSON_VERSION__);

    const { data: latestServerRelease } = useQuery({
        queryKey: ['GithubLatestRelease', 'Solfin'],
        queryFn: ({ signal }) => fetchLatestRelease('Solfin', signal),
        staleTime: 1000 * 60 * 30,
        retry: false
    });

    const { data: latestWebRelease } = useQuery({
        queryKey: ['GithubLatestRelease', 'Solfin-web'],
        queryFn: ({ signal }) => fetchLatestRelease('Solfin-web', signal),
        staleTime: 1000 * 60 * 30,
        retry: false
    });

    const hasServerUpdate = Boolean(
        latestServerRelease && isNewerVersion(latestServerRelease.tagName, displayServerVersion)
    );
    const hasWebUpdate = Boolean(
        latestWebRelease && isNewerVersion(latestWebRelease.tagName, displayWebVersion)
    );

    const renderVersionRow = (version: string | undefined, repo: string, release?: GithubReleaseInfo | null, hasUpdate?: boolean) => {
        if (!hasUpdate || !release) {
            return <Typography>{version}</Typography>;
        }

        return (
            <Stack direction='row' spacing={1} alignItems='center' flexWrap='wrap'>
                <Typography sx={{ color: '#4ade80', fontWeight: 600 }}>
                    {version}
                </Typography>
                <Link
                    href={release.htmlUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    underline='hover'
                    sx={{
                        color: '#4ade80',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.4
                    }}
                >
                    {`${release.tagName} available`}
                    <OpenInNewIcon sx={{ fontSize: '0.9rem' }} />
                </Link>
                <Link
                    href={`https://github.com/jt-ito/${repo}`}
                    target='_blank'
                    rel='noopener noreferrer'
                    underline='hover'
                    sx={{
                        color: '#4ade80',
                        opacity: 0.85,
                        fontSize: '0.8rem'
                    }}
                >
                    GitHub
                </Link>
            </Stack>
        );
    };

    return (
        <Widget
            title={globalize.translate('TabServer')}
            href='/dashboard/settings'
            help='DashboardHelpServerInfo'
        >
            <Stack spacing={2}>
                <Paper
                    elevation={0}
                    sx={{
                        padding: 2,
                        borderRadius: '14px !important',
                        backgroundColor: '#141418 !important',
                        backgroundImage: 'none',
                        border: '1px solid rgba(255, 255, 255, 0.08)'
                    }}
                >
                    <Stack direction='row'>
                        <Stack flexGrow={1} spacing={1}>
                            <Typography fontWeight='bold'>{globalize.translate('LabelServerName')}</Typography>
                            <Typography fontWeight='bold'>{globalize.translate('LabelServerVersion')}</Typography>
                            <Typography fontWeight='bold'>{globalize.translate('LabelWebVersion')}</Typography>
                            <Typography fontWeight='bold'>{globalize.translate('LabelBuildVersion')}</Typography>
                        </Stack>
                        <Stack flexGrow={5} spacing={1}>
                            <>
                                {isPending ? (
                                    <>
                                        <Skeleton />
                                        <Skeleton />
                                    </>
                                ) : (
                                    <>
                                        <Typography>{systemInfo?.ServerName}</Typography>
                                        {renderVersionRow(displayServerVersion, 'Solfin', latestServerRelease, hasServerUpdate)}
                                    </>
                                )}
                                {renderVersionRow(displayWebVersion, 'Solfin-web', latestWebRelease, hasWebUpdate)}
                                <Typography>{__JF_BUILD_VERSION__}</Typography>
                            </>
                        </Stack>
                    </Stack>
                </Paper>

                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                >
                    <Button
                        onClick={onScanLibrariesClick}
                        startIcon={<RefreshIcon />}
                        sx={{
                            fontWeight: 'bold'
                        }}
                        loading={isScanning}
                        loadingPosition='start'
                    >
                        {globalize.translate('ButtonScanAllLibraries')}
                    </Button>

                    <Button
                        onClick={onRestartClick}
                        startIcon={<RestartAltIcon />}
                        loading={isRestarting}
                        loadingPosition='start'
                        disabled={isRestarting}
                        color='error'
                        sx={{
                            fontWeight: 'bold',
                            backgroundColor: 'rgba(239, 68, 68, 0.16)',
                            color: '#fca5a5',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            transition: 'none',
                            '&:hover': {
                                backgroundColor: 'rgba(239, 68, 68, 0.3)'
                            }
                        }}
                    >
                        {isRestarting ? 'Restarting...' : globalize.translate('Restart')}
                    </Button>

                    <Button
                        onClick={onShutdownClick}
                        startIcon={<PowerSettingsNewIcon />}
                        color='error'
                        sx={{
                            fontWeight: 'bold',
                            backgroundColor: 'rgba(239, 68, 68, 0.16)',
                            color: '#fca5a5',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            transition: 'none',
                            '&:hover': {
                                backgroundColor: 'rgba(239, 68, 68, 0.3)'
                            }
                        }}
                    >
                        {globalize.translate('ButtonShutdown')}
                    </Button>
                </Stack>
            </Stack>
        </Widget>
    );
};

export default ServerInfoWidget;
