import React, { FC, useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import LinkButton from 'elements/emby-button/LinkButton';
import globalize from 'lib/globalize';
import { getActivityFeed, setActivitySharing, type ActivityFeed } from 'scripts/activityFeed';
import { describeActivity, relativeTime } from 'scripts/activityFeedFormat';

import './activity.scss';

const ActivityPage: FC = () => {
    const [ feed, setFeed ] = useState<ActivityFeed>();

    useEffect(() => {
        getActivityFeed()
            .then(setFeed)
            .catch(err => {
                console.error('[activity] could not load', err);
                setFeed({ Enabled: false, Sharing: true, Entries: [] });
            });
    }, []);

    const onToggleSharing = useCallback(() => {
        if (!feed) return;

        const share = !feed.Sharing;
        setActivitySharing(share)
            .then(() => getActivityFeed())
            .then(setFeed)
            .catch(err => {
                console.error('[activity] could not save', err);
                toast(globalize.translate('ErrorDefault'));
            });
    }, [ feed ]);

    if (!feed) return <Loading />;

    const now = Date.now();
    const locale = globalize.getCurrentLocale();

    return (
        <Page
            id='activityPage'
            title={globalize.translate('ActivityFeed')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page activityPage'>
                <h2 className='sectionTitle'>{globalize.translate('ActivityFeed')}</h2>

                {feed.Enabled ? (
                    <>
                        <div className='fieldDescription'>{globalize.translate('ActivityFeedHelp')}</div>

                        <div className='verticalSection'>
                            {feed.Entries.length === 0 && (
                                <div className='fieldDescription'>{globalize.translate('ActivityFeedEmpty')}</div>
                            )}

                            {feed.Entries.map(entry => (
                                <LinkButton
                                    key={`${entry.UserId}-${entry.ItemId}`}
                                    href={`#/details?id=${entry.SeriesId ?? entry.ItemId}`}
                                    className='activityRow'
                                >
                                    <span className='activityText'>
                                        <strong>{entry.UserName}</strong>{' '}
                                        {globalize.translate('ActivityWatched')} {describeActivity(entry)}
                                    </span>
                                    <span className='activityTime'>{relativeTime(entry.PlayedAt, now, locale)}</span>
                                </LinkButton>
                            ))}
                        </div>

                        <div className='verticalSection'>
                            <div className='fieldDescription'>
                                {globalize.translate(feed.Sharing ? 'ActivitySharingOn' : 'ActivitySharingOff')}
                            </div>
                            <Button
                                className='raised block'
                                title={globalize.translate(feed.Sharing ? 'ActivityStopSharing' : 'ActivityStartSharing')}
                                onClick={onToggleSharing}
                            />
                        </div>
                    </>
                ) : (
                    <div className='fieldDescription'>{globalize.translate('ActivityFeedOff')}</div>
                )}
            </div>
        </Page>
    );
};

export default ActivityPage;
