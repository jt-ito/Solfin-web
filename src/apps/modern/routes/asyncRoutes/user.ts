import { AsyncRoute } from 'components/router/AsyncRoute';
import { AppType } from 'constants/appType';

export const ASYNC_USER_ROUTES: AsyncRoute[] = [
    { path: 'home', type: AppType.Modern },
    { path: 'homevideos', type: AppType.Modern },
    { path: 'livetv', type: AppType.Modern },
    { path: 'movies', type: AppType.Modern },
    { path: 'music', type: AppType.Modern },
    { path: 'books', type: AppType.Modern },
    { path: 'musicvideos', type: AppType.Modern },
    { path: 'boxsets', type: AppType.Modern },
    { path: 'playlists', type: AppType.Modern },
    { path: 'mixed', type: AppType.Modern },
    { path: 'mypreferencesdisplay', page: 'user/display', type: AppType.Modern },
    { path: 'activity', page: 'user/activity' },
    { path: 'arr', page: 'user/arr' },
    { path: 'bookmarks', page: 'user/bookmarks' },
    { path: 'privatelibraries', page: 'user/privatelibraries' },
    { path: 'extras', page: 'user/extras' },
    { path: 'shortcuts', page: 'user/shortcuts' },
    { path: 'badges', page: 'user/badges' },
    { path: 'request', page: 'user/request' },
    { path: 'request/:mediaType/:tmdbId', page: 'user/request/detail' },
    { path: 'catchup', page: 'user/catchup' },
    { path: 'hiddencontent', page: 'user/hiddencontent' },
    { path: 'mypreferencesmenu', page: 'user/settings' },
    { path: 'quickconnect', page: 'quickConnect' },
    { path: 'search' },
    { path: 'tv', page: 'shows', type: AppType.Modern },
    { path: 'userprofile', page: 'user/userprofile' }
];
