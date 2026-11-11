import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React, { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { getBadgeSettings, setBadgeSetting } from 'components/badges/badgeSettings';
import type { BadgeSettings } from 'components/badges/badges';
import globalize from 'lib/globalize';
import { isHiddenContentEnabled, setHiddenContentEnabled } from 'scripts/hiddenContent';

const BADGE_OPTIONS: Array<{ name: Exclude<keyof BadgeSettings, 'enabled'>, label: string }> = [
    { name: 'quality', label: 'BadgesQuality' },
    { name: 'audio', label: 'BadgesAudio' },
    { name: 'languages', label: 'BadgesLanguages' },
    { name: 'ageRating', label: 'BadgesAgeRating' },
    { name: 'score', label: 'BadgesScore' }
];

/**
 * Settings for the tags on posters and for hiding titles. They apply as soon as they are changed, since they are
 * kept on this device and not with the other display settings.
 */
export function ToridamePreferences() {
    const [ badges, setBadges ] = useState(getBadgeSettings);
    const [ hiddenEnabled, setHiddenEnabled ] = useState(isHiddenContentEnabled);

    const onBadgeChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setBadgeSetting(event.target.name as keyof BadgeSettings, event.target.checked);
        setBadges(getBadgeSettings());
    }, []);

    const onHiddenChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setHiddenContentEnabled(event.target.checked);
        setHiddenEnabled(event.target.checked);
    }, []);

    return (
        <Stack spacing={2}>
            <Typography variant='h2'>{globalize.translate('BadgesHeader')}</Typography>

            <FormGroup>
                <FormControlLabel
                    control={
                        <Checkbox
                            name='enabled'
                            checked={badges.enabled}
                            onChange={onBadgeChange}
                        />
                    }
                    label={globalize.translate('BadgesEnable')}
                />
                <FormHelperText>{globalize.translate('BadgesEnableHelp')}</FormHelperText>

                {BADGE_OPTIONS.map(({ name, label }) => (
                    <FormControlLabel
                        key={name}
                        sx={{ ml: 2 }}
                        control={
                            <Checkbox
                                name={name}
                                checked={badges[name]}
                                disabled={!badges.enabled}
                                onChange={onBadgeChange}
                            />
                        }
                        label={globalize.translate(label)}
                    />
                ))}
            </FormGroup>

            <Typography variant='h2'>{globalize.translate('HiddenContent')}</Typography>

            <FormGroup>
                <FormControlLabel
                    control={
                        <Checkbox
                            name='hiddenContent'
                            checked={hiddenEnabled}
                            onChange={onHiddenChange}
                        />
                    }
                    label={globalize.translate('HiddenContentEnable')}
                />
                <FormHelperText>{globalize.translate('HiddenContentEnableHelp')}</FormHelperText>
            </FormGroup>

            <Button component={Link} to='/hiddencontent' variant='outlined'>
                {globalize.translate('HiddenContentManage')}
            </Button>
        </Stack>
    );
}
