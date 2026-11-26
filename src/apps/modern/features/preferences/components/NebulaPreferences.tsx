import Button from '@mui/material/Button';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useCallback } from 'react';

import { useUserTheme } from 'hooks/useUserTheme';
import globalize from 'lib/globalize';
import { pickHeroLibraries } from 'scripts/nebulaHero';

/** The settings of the Nebula theme; they only show while it is the theme in use. */
export function NebulaPreferences() {
    const { theme } = useUserTheme();

    const onChoose = useCallback(() => {
        pickHeroLibraries().catch(err => console.error('[nebulaHero] could not choose', err));
    }, []);

    if (theme !== 'nebula') return null;

    return (
        <Stack spacing={2}>
            <Typography variant='h2'>{globalize.translate('HeroLibrariesTitle')}</Typography>
            <Button variant='outlined' onClick={onChoose} sx={{ alignSelf: 'flex-start' }}>
                {globalize.translate('HeroLibrariesChoose')}
            </Button>
            <FormHelperText>{globalize.translate('HeroLibrariesHelp')}</FormHelperText>
        </Stack>
    );
}
