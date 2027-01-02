import { AsyncRoute } from '../../../../components/router/AsyncRoute';

export const ASYNC_USER_ROUTES: AsyncRoute[] = [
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
    { path: 'search', page: 'search' },
    { path: 'userprofile', page: 'user/userprofile' }
];
