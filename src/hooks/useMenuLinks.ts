import { useEffect, useMemo, useState } from 'react';

import { getCustomization } from 'scripts/customization';
import { toMenuLink } from 'scripts/customizationFormat';
import type { MenuLink } from 'types/webConfig';

import { useApi } from './useApi';
import { useWebConfig } from './useWebConfig';

/** The side menu links from the web config file plus the ones an administrator added in the dashboard. */
export const useMenuLinks = (): MenuLink[] => {
    const { menuLinks } = useWebConfig();
    const { user } = useApi();
    const [ serverLinks, setServerLinks ] = useState<MenuLink[]>([]);

    useEffect(() => {
        if (!user) return;

        getCustomization()
            .then(customization => setServerLinks(customization.MenuLinks.map(toMenuLink)))
            .catch(err => console.debug('[menuLinks]', err));
    }, [ user ]);

    return useMemo(() => [ ...(menuLinks ?? []), ...serverLinks ], [ menuLinks, serverLinks ]);
};
