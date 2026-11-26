import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { type ChangeEvent, type FC, useCallback, useState } from 'react';

import { getBadgeSettings, setBadgeSetting } from 'components/badges/badgeSettings';
import type { BadgeSettings } from 'components/badges/badges';
import Page from 'components/Page';
import globalize from 'lib/globalize';

const BADGE_OPTIONS: Array<{ name: Exclude<keyof BadgeSettings, 'enabled'>, label: string }> = [
    { name: 'quality', label: 'BadgesQuality' },
    { name: 'audio', label: 'BadgesAudio' },
    { name: 'languages', label: 'BadgesLanguages' },
    { name: 'ageRating', label: 'BadgesAgeRating' },
    { name: 'score', label: 'BadgesScore' }
];

/** The tags on posters. They apply as soon as they are changed, since they are kept on this device. */
const BadgesPage: FC = () => {
    const [ badges, setBadges ] = useState(getBadgeSettings);

    const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        setBadgeSetting(event.target.name as keyof BadgeSettings, event.target.checked);
        setBadges(getBadgeSettings());
    }, []);

    return (
        <Page
            id='badgesPage'
            title={globalize.translate('BadgesHeader')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page'>
                <Stack spacing={3} sx={{ maxWidth: '40em', margin: '0 auto' }}>
                    <Typography variant='h2'>{globalize.translate('BadgesHeader')}</Typography>

                    <FormGroup>
                        <FormControlLabel
                            control={<Checkbox name='enabled' checked={badges.enabled} onChange={onChange} />}
                            label={globalize.translate('BadgesEnable')}
                        />
                        <FormHelperText>{globalize.translate('BadgesEnableHelp')}</FormHelperText>

                        {BADGE_OPTIONS.map(({ name, label }) => (
                            <FormControlLabel
                                key={name}
                                sx={{ ml: 2 }}
                                control={<Checkbox name={name} checked={badges[name]} disabled={!badges.enabled} onChange={onChange} />}
                                label={globalize.translate(label)}
                            />
                        ))}
                    </FormGroup>
                </Stack>
            </div>
        </Page>
    );
};

export default BadgesPage;
