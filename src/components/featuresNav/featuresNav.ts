import type { FeatureKey } from 'scripts/features';

export interface FeatureNavItem {
    /** The route, without the leading slash. */
    path: string
    label: string
    /** The name of a Material icon. */
    icon: string
    /** Only shown while the administrator has this feature switched on. */
    feature?: FeatureKey
    adminOnly?: boolean
}

/** The pages of the added features; what a user changes about them is in the settings. */
export const FEATURE_ITEMS: FeatureNavItem[] = [
    { path: 'request', label: 'Requests', icon: 'auto_awesome', feature: 'seerr' },
    { path: 'catchup', label: 'CatchUp', icon: 'swipe', feature: 'catchUp' },
    { path: 'arr', label: 'ArrDownloads', icon: 'download', feature: 'arr', adminOnly: true },
    { path: 'bookmarks', label: 'Bookmarks', icon: 'bookmarks', feature: 'bookmarks' },
    { path: 'activity', label: 'ActivityFeed', icon: 'groups', feature: 'activityFeed' },
    { path: 'hiddencontent', label: 'HiddenContent', icon: 'visibility_off', feature: 'hiddenContent' },
    { path: 'privatelibraries', label: 'PrivateLibraries', icon: 'lock', feature: 'privateLibraries' }
];

/** Pages that fill the whole window, and the ones before anyone is signed in. */
const WITHOUT_SIDEBAR = new Set([
    'video', 'queue', 'lyrics', 'login', 'selectserver', 'addserver', 'manuallogin', 'forgotpassword', 'forgotpasswordpin', 'startup'
]);

export const hasSidebar = (pathname: string) => !WITHOUT_SIDEBAR.has(pathname.replace(/^\//, '').split('/')[0]);
