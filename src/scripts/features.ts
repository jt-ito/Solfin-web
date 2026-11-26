/**
 * The Toridame features an administrator can switch on or off for everyone, and the two presets that set them all:
 * "Jellyfin" (none of them) and "Toridame" (all of them). The switches live in the server configuration.
 */
import Events from 'utils/events';

import { ServerConnections } from 'lib/jellyfin-apiclient';

import { getCustomization } from './customization';

export type FeatureKey =
    | 'accountSwitcher' | 'catchUp' | 'randomButton' | 'bookmarks' | 'hiddenContent' | 'privateLibraries'
    | 'posterBadges' | 'linkBadges' | 'detectedSegmentTag'
    | 'activityFeed' | 'externalRatings' | 'elsewhere' | 'tmdbReviews' | 'seerr' | 'arr';

export interface FeatureInfo {
    key: FeatureKey
    /** The name of the switch in the server configuration. */
    field: string
    label: string
    help: string
    group: 'Browsing' | 'Playback' | 'Privacy' | 'Information' | 'Connections'
}

export const FEATURES: FeatureInfo[] = [
    { key: 'accountSwitcher', field: 'AccountSwitcherEnabled', label: 'FeatureAccountSwitcher', help: 'FeatureAccountSwitcherHelp', group: 'Browsing' },
    { key: 'catchUp', field: 'CatchUpEnabled', label: 'FeatureCatchUp', help: 'FeatureCatchUpHelp', group: 'Browsing' },
    { key: 'randomButton', field: 'RandomButtonEnabled', label: 'FeatureRandomButton', help: 'FeatureRandomButtonHelp', group: 'Browsing' },
    { key: 'posterBadges', field: 'PosterBadgesEnabled', label: 'FeaturePosterBadges', help: 'FeaturePosterBadgesHelp', group: 'Browsing' },
    { key: 'activityFeed', field: 'ActivityFeedEnabled', label: 'FeatureActivityFeed', help: 'FeatureActivityFeedHelp', group: 'Browsing' },
    { key: 'bookmarks', field: 'BookmarksEnabled', label: 'FeatureBookmarks', help: 'FeatureBookmarksHelp', group: 'Playback' },
    { key: 'detectedSegmentTag', field: 'DetectedSegmentTagEnabled', label: 'FeatureDetectedSegmentTag', help: 'FeatureDetectedSegmentTagHelp', group: 'Playback' },
    { key: 'hiddenContent', field: 'HiddenContentEnabled', label: 'FeatureHiddenContent', help: 'FeatureHiddenContentHelp', group: 'Privacy' },
    { key: 'privateLibraries', field: 'PrivateLibrariesEnabled', label: 'FeaturePrivateLibraries', help: 'FeaturePrivateLibrariesHelp', group: 'Privacy' },
    { key: 'linkBadges', field: 'LinkBadgesEnabled', label: 'FeatureLinkBadges', help: 'FeatureLinkBadgesHelp', group: 'Information' },
    { key: 'externalRatings', field: 'ExternalRatingsEnabled', label: 'FeatureExternalRatings', help: 'FeatureExternalRatingsHelp', group: 'Information' },
    { key: 'elsewhere', field: 'ElsewhereEnabled', label: 'FeatureElsewhere', help: 'FeatureElsewhereHelp', group: 'Information' },
    { key: 'tmdbReviews', field: 'TmdbReviewsEnabled', label: 'FeatureTmdbReviews', help: 'FeatureTmdbReviewsHelp', group: 'Information' },
    { key: 'seerr', field: 'SeerrEnabled', label: 'FeatureSeerr', help: 'FeatureSeerrHelp', group: 'Connections' },
    { key: 'arr', field: 'ArrEnabled', label: 'FeatureArr', help: 'FeatureArrHelp', group: 'Connections' }
];

export type PresetName = 'jellyfin' | 'toridame' | 'auto';

export type FeatureValues = Record<FeatureKey, boolean>;

const everything = (value: boolean) => Object.fromEntries(FEATURES.map(f => [ f.key, value ])) as FeatureValues;

/** What each preset switches on. */
export const PRESETS: Record<PresetName, FeatureValues> = {
    jellyfin: everything(false),
    toridame: everything(true),
    // The features are the same as Toridame's; what differs is that the settings are tuned to the machine
    auto: everything(true)
};

/** Whether the features differ from what the preset sets, which makes it "customized". */
export const isCustomized = (preset: PresetName, values: FeatureValues) =>
    FEATURES.some(f => values[f.key] !== PRESETS[preset][f.key]);

export const toPresetName = (value: unknown): PresetName => value === 'jellyfin' || value === 'auto' ? value : 'toridame';

// What the server last said; a feature counts as on until it is known to be off.
let current: Record<string, boolean> = {};
let loaded = false;
const emitter = {};

const load = () => {
    if (loaded) return;
    // Nothing to ask before the app is connected to a server; it is asked again on the next call
    if (!ServerConnections.currentApiClient()) return;
    loaded = true;
    void getCustomization().then(customization => {
        current = customization.Features;
        Events.trigger(emitter, 'change');
    }).catch(() => { loaded = false; });
};

export const isFeatureEnabled = (key: FeatureKey): boolean => {
    load();
    return current[key] !== false;
};

/** Calls the handler when what the server allows has been read; returns the function that stops listening. */
export const onFeaturesChange = (handler: () => void): (() => void) => {
    Events.on(emitter, 'change', handler);
    return () => Events.off(emitter, 'change', handler);
};
