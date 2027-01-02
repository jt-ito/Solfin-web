import React, { type FC } from 'react';

import ActiveStreamsButton from './ActiveStreamsButton';
import PrivateLibrariesButton from './PrivateLibrariesButton';
import RandomButton from './RandomButton';
import RemotePlayButton from './RemotePlayButton';
import SyncPlayButton from './SyncPlayButton';

export type ToolButtonVariant = 'icon' | 'drawer';

export interface ToolButtonProps {
    variant?: ToolButtonVariant
    onDrawerClose?: () => void
}

/**
 * Who is watching, the lock, a random title, SyncPlay and casting: in the sidebar when there is one, in the menu on
 * a phone, else in the header. Casting stays in the header on a phone, so it can be left out here.
 */
const ToolButtons: FC<{ cast?: boolean, variant?: ToolButtonVariant, onDrawerClose?: () => void }> = ({
    cast = true,
    variant = 'icon',
    onDrawerClose
}) => (
    <>
        <PrivateLibrariesButton variant={variant} onDrawerClose={onDrawerClose} />
        <ActiveStreamsButton variant={variant} onDrawerClose={onDrawerClose} />
        <RandomButton variant={variant} onDrawerClose={onDrawerClose} />
        <SyncPlayButton variant={variant} onDrawerClose={onDrawerClose} />
        {cast && <RemotePlayButton />}
    </>
);

export default ToolButtons;
