import React, { FunctionComponent, useCallback } from 'react';
import globalize from 'lib/globalize';
import type { BackupOptionsDto } from '@jellyfin/sdk/lib/generated-client/models/backup-options-dto';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Stack from '@mui/material/Stack';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import FormGroup from '@mui/material/FormGroup';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import DialogContentText from '@mui/material/DialogContentText';

// The server of this fork adds a choice the generated client does not know about.
export type ToridameBackupOptions = BackupOptionsDto & {
    JellyfinCompatible?: boolean;
    IntroSkipper?: boolean;
};

type IProps = {
    open: boolean,
    onClose?: () => void,
    onCreate: (backupOptions: ToridameBackupOptions) => void
};

const CreateBackupForm: FunctionComponent<IProps> = ({ open, onClose, onCreate }) => {
    const onSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        const data = Object.fromEntries(formData.entries());

        const backupOptions: ToridameBackupOptions = {
            'Metadata': data.Metadata?.toString() === 'on',
            'Trickplay': data.Trickplay?.toString() === 'on',
            'IntroSkipper': data.IntroSkipper?.toString() === 'on',
            'Subtitles': data.Subtitles?.toString() === 'on',
            'JellyfinCompatible': data.BackupKind?.toString() === 'jellyfin'
        };

        onCreate(backupOptions);
    }, [ onCreate ]);

    return (
        <Dialog
            open={open}
            maxWidth={'xs'}
            fullWidth
            onClose={onClose}
            slotProps={{
                paper: {
                    component: 'form',
                    onSubmit
                }
            }}
        >
            <DialogTitle>{globalize.translate('ButtonCreateBackup')}</DialogTitle>

            <DialogContent>
                <Stack spacing={2}>
                    <DialogContentText>
                        {globalize.translate('MessageBackupDisclaimer')}
                    </DialogContentText>
                    <FormControl>
                        <FormLabel id='backup-kind-label'>{globalize.translate('LabelBackupKind')}</FormLabel>
                        <RadioGroup
                            aria-labelledby='backup-kind-label'
                            name='BackupKind'
                            defaultValue='toridame'
                        >
                            <FormControlLabel
                                value='toridame'
                                control={<Radio />}
                                label={globalize.translate('LabelBackupKindToridame')}
                            />
                            <FormControlLabel
                                value='jellyfin'
                                control={<Radio />}
                                label={globalize.translate('LabelBackupKindJellyfin')}
                            />
                        </RadioGroup>
                        <DialogContentText variant='body2'>
                            {globalize.translate('LabelBackupKindHelp')}
                        </DialogContentText>
                    </FormControl>
                    <FormGroup>
                        <FormControl>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        name='Database'
                                        defaultChecked={true}
                                        disabled
                                    />
                                }
                                label={globalize.translate('LabelDatabase')}
                            />
                        </FormControl>

                        <FormControl>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        name='Metadata'
                                        defaultChecked={false}
                                    />
                                }
                                label={globalize.translate('LabelMetadata')}
                            />
                        </FormControl>

                        <FormControl>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        name='Subtitles'
                                        defaultChecked={false}
                                    />
                                }
                                label={globalize.translate('Subtitles')}
                            />
                        </FormControl>

                        <FormControl>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        name='Trickplay'
                                        defaultChecked={false}
                                    />
                                }
                                label={globalize.translate('Trickplay')}
                            />
                        </FormControl>

                        <FormControl>
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        name='IntroSkipper'
                                        defaultChecked={false}
                                    />
                                }
                                label='Intro Skipper'
                            />
                        </FormControl>
                    </FormGroup>
                </Stack>
            </DialogContent>

            <DialogActions>
                <Button
                    onClick={onClose}
                    variant='text'
                >{globalize.translate('ButtonCancel')}</Button>
                <Button type='submit'>{globalize.translate('Create')}</Button>
            </DialogActions>
        </Dialog>
    );
};

export default CreateBackupForm;
