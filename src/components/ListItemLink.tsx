import Box from '@mui/material/Box';
import ListItemButton, { ListItemButtonBaseProps } from '@mui/material/ListItemButton';
import Typography from '@mui/material/Typography';
import React, { forwardRef, useContext } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

import { isSearching, isTextMatch, searchPage, SettingsSearchContext } from './settingsSearch/settingsSearch';

interface ListItemLinkProps extends ListItemButtonBaseProps {
    to: string
    includePaths?: string[]
    excludePaths?: string[]
    /** What a search in the menu finds this by, when it is not a page of our own. */
    searchText?: string
}

const isMatchingParams = (routeParams: URLSearchParams, currentParams: URLSearchParams) => {
    for (const param of routeParams) {
        if (currentParams.get(param[0]) !== param[1]) {
            return false;
        }
    }

    return true;
};

// The ref is what a tooltip around it holds on to
const ListItemLink = forwardRef<HTMLAnchorElement, ListItemLinkProps>(({
    children,
    to,
    includePaths = [],
    excludePaths = [],
    searchText = '',
    sx,
    ...params
}, ref) => {
    const location = useLocation();
    const [ searchParams ] = useSearchParams();

    const query = useContext(SettingsSearchContext);
    const match = searchPage(to, query);
    const isMatch = match.isMatch || isTextMatch(searchText, query);

    const [ toPath, toParams ] = to.split('?');
    const toSearchParams = new URLSearchParams(`?${toParams}`);
    const selectedPaths = [ toPath, ...includePaths ];

    const selected = selectedPaths.includes(location.pathname)
        && !excludePaths.includes(location.pathname + location.search)
        && (!toParams || isMatchingParams(toSearchParams, searchParams));

    return (
        <ListItemButton
            ref={ref}
            component={Link}
            to={to}
            selected={selected}
            className={isMatch ? 'settingsSearchMatch' : undefined}
            sx={[
                isSearching(query) && !isMatch && { opacity: 0.35 },
                isMatch && { boxShadow: 'inset 3px 0 0 currentColor', bgcolor: 'action.selected' },
                ...(Array.isArray(sx) ? sx : [ sx ])
            ]}
            {...params}
        >
            {match.settings.length ? (
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>{children}</Box>
                    {match.settings.map(text => (
                        <Typography key={text} variant='caption' component='div' noWrap sx={{ pl: 7, fontWeight: 600 }}>
                            {text}
                        </Typography>
                    ))}
                </Box>
            ) : children}
        </ListItemButton>
    );
});

ListItemLink.displayName = 'ListItemLink';

export default ListItemLink;
