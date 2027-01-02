import React from 'react';
import ContentCopy from '@mui/icons-material/ContentCopy';
import FileDownload from '@mui/icons-material/FileDownload';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import globalize from 'lib/globalize';

interface LogButtonGroupProps {
    copyToClipboard: () => void;
    downloadFile: () => void;
    toggleWatchMode: () => void;
    isWatchModeEnabled: boolean;
}

const LogButtonGroup = ({
    copyToClipboard,
    downloadFile,
    toggleWatchMode,
    isWatchModeEnabled
}: LogButtonGroupProps) => (
    <Stack direction='row' spacing={1.5} sx={{ mt: 2 }}>
        <Button
            variant='contained'
            startIcon={<ContentCopy />}
            onClick={copyToClipboard}
        >
            {globalize.translate('Copy')}
        </Button>
        <Button
            variant='contained'
            startIcon={<FileDownload />}
            onClick={downloadFile}
        >
            {globalize.translate('Download')}
        </Button>
        <Button
            variant='contained'
            startIcon={isWatchModeEnabled ? <VisibilityOffIcon /> : <VisibilityIcon />}
            onClick={toggleWatchMode}
        >
            {isWatchModeEnabled ? globalize.translate('Unwatch') : globalize.translate('Watch')}
        </Button>
    </Stack>
);

export default LogButtonGroup;
