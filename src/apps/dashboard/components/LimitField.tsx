import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useQuery } from '@tanstack/react-query';
import React, { useCallback, useState } from 'react';

import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';

import { type MachineLimits, automaticText, warningText } from './limits';

const loadLimits = (): Promise<MachineLimits> => {
    const client = ServerConnections.currentApiClient();
    if (!client) throw new Error('No ApiClient available');
    return client.ajax({ type: 'GET', url: client.getUrl('Toridame/AutoConfiguration/Limits'), dataType: 'json' });
};

/** Always asked again, as the drives are measured a while after the start and the numbers depend on each other. */
export const useMachineLimits = () => useQuery({ queryKey: [ 'MachineLimits' ], queryFn: loadLimits, staleTime: 0 });

interface LimitFieldProps {
    /** The name of the setting on the server. */
    name: string
    label: string
    help: string
    value?: number
    max?: number
}

/** How much is done at the same time: 0 leaves it to the server, and more than that is too much gives a warning. */
const LimitField = ({ name, label, help, value = 0, max }: LimitFieldProps) => {
    const { data: limits } = useMachineLimits();
    const [ chosen, setChosen ] = useState(String(value));
    const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setChosen(e.target.value), []);

    const automatic = automaticText(name, limits);
    const warning = warningText(name, Number(chosen), limits);

    return (
        <Stack spacing={1}>
            <TextField
                name={name}
                type='number'
                value={chosen}
                onChange={onChange}
                label={label}
                helperText={automatic ? `${help} ${globalize.translate(...automatic)}` : help}
                slotProps={{ htmlInput: { min: 0, max, step: 1, required: true } }}
            />
            {warning && <Alert severity='warning'>{globalize.translate(...warning)}</Alert>}
        </Stack>
    );
};

export default LimitField;
