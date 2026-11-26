import React from 'react';

import ActiveStreamsButton from './ActiveStreamsButton';
import PrivateLibrariesButton from './PrivateLibrariesButton';
import RandomButton from './RandomButton';
import RemotePlayButton from './RemotePlayButton';
import SyncPlayButton from './SyncPlayButton';

/** Who is watching, the lock, a random title, SyncPlay and casting: in the sidebar when there is one, else in the header. */
const ToolButtons = () => (
    <>
        <PrivateLibrariesButton />
        <ActiveStreamsButton />
        <RandomButton />
        <SyncPlayButton />
        <RemotePlayButton />
    </>
);

export default ToolButtons;
