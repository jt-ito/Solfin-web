import React, { type FC } from 'react';

import ActiveStreamsButton from './ActiveStreamsButton';
import PrivateLibrariesButton from './PrivateLibrariesButton';
import RandomButton from './RandomButton';
import RemotePlayButton from './RemotePlayButton';
import SyncPlayButton from './SyncPlayButton';

/**
 * Who is watching, the lock, a random title, SyncPlay and casting: in the sidebar when there is one, in the menu on
 * a phone, else in the header. Casting stays in the header on a phone, so it can be left out here.
 */
const ToolButtons: FC<{ cast?: boolean }> = ({ cast = true }) => (
    <>
        <PrivateLibrariesButton />
        <ActiveStreamsButton />
        <RandomButton />
        <SyncPlayButton />
        {cast && <RemotePlayButton />}
    </>
);

export default ToolButtons;
