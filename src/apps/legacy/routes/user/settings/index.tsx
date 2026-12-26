import type { UserDto } from '@jellyfin/sdk/lib/generated-client/models/user-dto';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState, type ChangeEvent, type FC, type PropsWithChildren } from 'react';
import { useSearchParams } from 'react-router-dom';

import { showAccountSwitcher } from 'components/accountSwitcher/accountSwitcher';
import { appHost } from 'components/apphost';
import layoutManager from 'components/layoutManager';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import { AppFeature } from 'constants/appFeature';
import LinkButton from 'elements/emby-button/LinkButton';
import { useApi } from 'hooks/useApi';
import { useFeature } from 'hooks/useFeature';
import { useQuickConnectEnabled } from 'hooks/useQuickConnect';
import { useUsers } from 'hooks/useUsers';
import globalize from 'lib/globalize';
import browser from 'scripts/browser';
import Dashboard from 'utils/dashboard';
import shell from 'scripts/shell';
import keyboardNavigation from 'scripts/keyboardNavigation';

import { Icon, type IconName } from 'components/settingsMenu/icons';
import { isSearching, isTextMatch, searchPage, SettingsSearchContext } from 'components/settingsSearch/settingsSearch';
import 'components/settingsMenu/settings.scss';

interface RowProps {
    icon: IconName
    title: string
    help: string
    href?: string
    onClick?: () => void
    className?: string
}

const Row: FC<RowProps> = ({ icon, title, help, href, onClick, className = '' }) => {
    const query = useContext(SettingsSearchContext);
    const match = searchPage(href || '', query);
    const isMatch = match.isMatch || isTextMatch(globalize.translate(title), query) || isTextMatch(globalize.translate(help), query);
    const searchClass = isMatch ? 'settingsSearchMatch' : 'settingsSearchMiss';

    return (
        <LinkButton href={href} onClick={onClick} className={`settingsRow ${className} ${isSearching(query) ? searchClass : ''}`}>
            <Icon name={icon} className='settingsRowIcon' />
            <span className='settingsRowText'>
                <b>{globalize.translate(title)}</b>
                <span>{globalize.translate(help)}</span>
                {match.settings.map(text => <em key={text}>{text}</em>)}
            </span>
            <Icon name='chevron' className='settingsRowChevron' />
        </LinkButton>
    );
};

const Group: FC<PropsWithChildren<{ title: string, className?: string }>> = ({ title, className = '', children }) => (
    <div className={`settingsGroup ${className}`}>
        <h2>{title}</h2>
        <div className='settingsCard'>{children}</div>
    </div>
);

const UserSettingsPage: FC = () => {
    const catchUp = useFeature('catchUp');
    const activityFeed = useFeature('activityFeed');
    const arr = useFeature('arr');
    const bookmarks = useFeature('bookmarks');
    const accountSwitcher = useFeature('accountSwitcher');
    const badges = useFeature('posterBadges');
    const hiddenContent = useFeature('hiddenContent');
    const privateLibraries = useFeature('privateLibraries');
    const { user: currentUser } = useApi();
    const [ searchParams ] = useSearchParams();
    const {
        data: isQuickConnectEnabled,
        isPending: isQuickConnectEnabledPending
    } = useQuickConnectEnabled();
    const { data: users } = useUsers();
    const [ user, setUser ] = useState<UserDto>();

    const userId = useMemo(() => (
        searchParams.get('userId') || currentUser?.Id
    ), [ currentUser, searchParams ]);
    const isLoggedInUser = useMemo(() => (
        userId && userId === currentUser?.Id
    ), [ currentUser, userId ]);

    const [ query, setQuery ] = useState('');
    const [ isFound, setIsFound ] = useState(true);
    const list = useRef<HTMLDivElement>(null);
    const onSearch = useCallback((e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value), []);

    useEffect(() => {
        const match = list.current?.querySelector('.settingsSearchMatch');
        setIsFound(!isSearching(query) || Boolean(match));
        match?.scrollIntoView({ block: 'center' });
    }, [ query ]);

    useEffect(() => {
        if (userId) {
            if (userId === currentUser?.Id) setUser(currentUser);
            else setUser(users?.find(({ Id }) => userId === Id));
        }
    }, [ currentUser, userId, users ]);

    if (!userId || !user || isQuickConnectEnabledPending) {
        return (
            <Loading />
        );
    }

    // gamepad toggle unavailable on EdgeUWP, and smoothscroll unavailable on non-TV layout
    const isControlsPageEmpty = !keyboardNavigation.canEnableGamepad() && !layoutManager.tv;
    const isAdmin = Boolean(isLoggedInUser && user.Policy?.IsAdministrator);

    return (
        <Page
            id='myPreferencesMenuPage'
            className='libraryPage userPreferencesPage noSecondaryNavPage mainAnimatedPage'
            title={globalize.translate('Settings')}
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page padded-top'>
                <div className='readOnlyContent' style={{ margin: '0 auto' }} ref={list}>
                    <SettingsSearchContext.Provider value={query}>
                        {/* On a TV it would only be in the way of the remote */}
                        {!layoutManager.tv && (
                            <div className='settingsSearch'>
                                <Icon name='search' />
                                <input
                                    type='search'
                                    value={query}
                                    onChange={onSearch}
                                    placeholder={globalize.translate('SettingsSearch')}
                                    aria-label={globalize.translate('SettingsSearch')}
                                />
                            </div>
                        )}
                        <div className='settingsSearchNone' role='status'>{!isFound && globalize.translate('SettingsSearchNone')}</div>
                        <Group title={user.Name || globalize.translate('HeaderUser')}>
                            <Row icon='user' title='Profile' help='SettingsHelpProfile' href={`#/userprofile?userId=${userId}`} className='lnkUserProfile' />
                            {isQuickConnectEnabled && (
                                <Row icon='smartphone' title='QuickConnect' help='SettingsHelpQuickConnect' href={`#/quickconnect?userId=${userId}`} className='lnkQuickConnectPreferences' />
                            )}
                        </Group>

                        <Group title={globalize.translate('SettingsGroupInterface')}>
                            <Row icon='palette' title='Display' help='SettingsHelpDisplay' href={`#/mypreferencesdisplay?userId=${userId}`} className='lnkDisplayPreferences' />
                            <Row icon='house' title='Home' help='SettingsHelpHome' href={`#/mypreferenceshome?userId=${userId}`} className='lnkHomePreferences' />
                            {badges && <Row icon='tag' title='BadgesHeader' help='SettingsHelpBadges' href='#/badges' className='lnkBadges' />}
                            <Row icon='sliders' title='Extras' help='SettingsHelpExtras' href='#/extras' className='lnkExtras' />
                        </Group>

                        <Group title={globalize.translate('SettingsGroupWatching')}>
                            <Row icon='play' title='TitlePlayback' help='SettingsHelpPlayback' href={`#/mypreferencesplayback?userId=${userId}`} className='lnkPlaybackPreferences' />
                            <Row icon='captions' title='Subtitles' help='SettingsHelpSubtitles' href={`#/mypreferencessubtitles?userId=${userId}`} className='lnkSubtitlePreferences' />
                            <Row icon='keyboard' title='ExtrasShortcuts' help='SettingsHelpShortcuts' href='#/shortcuts' className='lnkShortcuts' />
                            {isLoggedInUser && !browser.mobile && !isControlsPageEmpty && (
                                <Row icon='gamepad' title='Controls' help='SettingsHelpControls' href={`#/mypreferencescontrols?userId=${userId}`} className='lnkControlsPreferences' />
                            )}
                        </Group>

                        <Group title={globalize.translate('SettingsGroupLibrary')}>
                            {catchUp && <Row icon='catchUp' title='CatchUp' help='SettingsHelpCatchUp' href='#/catchup' className='lnkCatchUp' />}
                            {bookmarks && <Row icon='bookmark' title='Bookmarks' help='SettingsHelpBookmarks' href='#/bookmarks' className='lnkBookmarks' />}
                            {activityFeed && <Row icon='activity' title='ActivityFeed' help='SettingsHelpActivity' href='#/activity' className='lnkActivity' />}
                            {hiddenContent && <Row icon='eyeOff' title='HiddenContent' help='SettingsHelpHidden' href='#/hiddencontent' className='lnkHiddenContent' />}
                            {privateLibraries && <Row icon='lock' title='PrivateLibraries' help='SettingsHelpPrivate' href='#/privatelibraries' className='lnkPrivateLibraries' />}
                            {arr && isAdmin && <Row icon='download' title='ArrDownloads' help='SettingsHelpArr' href='#/arr' className='lnkArr' />}
                        </Group>

                        {(appHost.supports(AppFeature.DownloadManagement) || appHost.supports(AppFeature.ClientSettings)) && (
                            <Group title={globalize.translate('SettingsGroupApp')}>
                                {appHost.supports(AppFeature.DownloadManagement) && (
                                    <Row icon='download' title='DownloadManager' help='SettingsHelpDownloads' onClick={shell.openDownloadManager} className='downloadManager' />
                                )}
                                {appHost.supports(AppFeature.ClientSettings) && (
                                    <Row icon='devices' title='ClientSettings' help='SettingsHelpClient' onClick={shell.openClientSettings} className='clientSettings' />
                                )}
                            </Group>
                        )}

                        {isAdmin && !layoutManager.tv && (
                            <Group title={globalize.translate('HeaderAdmin')} className='adminSection'>
                                <Row icon='dashboard' title='TabDashboard' help='SettingsHelpDashboard' href='#/dashboard' />
                                <Row icon='pencil' title='MetadataManager' help='SettingsHelpMetadata' href='#/metadata' />
                            </Group>
                        )}

                        {isLoggedInUser && (
                            <Group title={globalize.translate('SettingsGroupSession')} className='userSection'>
                                {appHost.supports(AppFeature.MultiServer) && (
                                    <Row icon='server' title='SelectServer' help='SettingsHelpServer' onClick={Dashboard.selectServer} className='selectServer' />
                                )}
                                {accountSwitcher && (
                                    <Row icon='users' title='SwitchAccount' help='SettingsHelpSwitch' onClick={showAccountSwitcher} className='btnSwitchAccount' />
                                )}
                                <Row icon='logOut' title='ButtonSignOut' help='SettingsHelpSignOut' onClick={Dashboard.logout} className='btnLogout' />
                                {appHost.supports(AppFeature.ExitMenu) && (
                                    <Row icon='power' title='ButtonExitApp' help='SettingsHelpExit' onClick={appHost.exit} className='exitApp' />
                                )}
                            </Group>
                        )}
                    </SettingsSearchContext.Provider>
                </div>
            </div>
        </Page>
    );
};

export default UserSettingsPage;
