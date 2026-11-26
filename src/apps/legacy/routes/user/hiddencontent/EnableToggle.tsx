import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import React, { type ChangeEvent, type FC, useCallback, useState } from 'react';

interface EnableToggleProps {
    label: string
    help: string
    read: () => boolean
    write: (value: boolean) => void
}

/** The switch at the top of a privacy page; it applies at once. */
const EnableToggle: FC<EnableToggleProps> = ({ label, help, read, write }) => {
    const [ value, setValue ] = useState(read);

    const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        write(event.target.checked);
        setValue(event.target.checked);
    }, [ write ]);

    return (
        <FormGroup>
            <FormControlLabel control={<Checkbox checked={value} onChange={onChange} />} label={label} />
            <FormHelperText>{help}</FormHelperText>
        </FormGroup>
    );
};

export default EnableToggle;
