import React, { FC, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import globalize from 'lib/globalize';
import { getArrOverview, type ArrOverview } from 'scripts/arr';

import './arr.scss';

const ArrPage: FC = () => {
    const [ overview, setOverview ] = useState<ArrOverview>();
    const [ failed, setFailed ] = useState(false);

    useEffect(() => {
        getArrOverview()
            .then(setOverview)
            .catch(err => {
                // Not an administrator, or the server is gone.
                console.error('[arr] could not load', err);
                setFailed(true);
            });
    }, []);

    if (!overview && !failed) return <Loading />;

    const locale = globalize.getCurrentLocale();

    return (
        <Page
            id='arrPage'
            title={globalize.translate('ArrDownloads')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page arrPage'>
                <h2 className='sectionTitle'>{globalize.translate('ArrDownloads')}</h2>

                {(failed || !overview?.Enabled) && (
                    <div className='fieldDescription'>{globalize.translate('ArrOff')}</div>
                )}

                {overview?.Enabled && (
                    <>
                        {overview.Unreachable.map(name => (
                            <div key={name} className='fieldDescription arrProblem'>
                                {globalize.translate('ArrUnreachable', name)}
                            </div>
                        ))}

                        <div className='verticalSection'>
                            <h3>{globalize.translate('ArrDownloading')}</h3>
                            {overview.Queue.length === 0 && (
                                <div className='fieldDescription'>{globalize.translate('ArrNothingDownloading')}</div>
                            )}
                            {overview.Queue.map(item => (
                                <div key={`${item.Service}-${item.Title}`} className='arrRow'>
                                    <span className='arrTitle' title={item.Title}>{item.Title}</span>
                                    <span className={`arrMeta${item.Problem ? ' arrProblem' : ''}`}>
                                        {item.Status}{item.TimeLeft ? ` · ${item.TimeLeft}` : ''}
                                    </span>
                                    <span className='arrBar' role='progressbar' aria-valuenow={item.Progress} aria-valuemin={0} aria-valuemax={100}>
                                        <div style={{ width: `${item.Progress}%` }} />
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className='verticalSection'>
                            <h3>{globalize.translate('ArrUpcoming')}</h3>
                            {overview.Upcoming.length === 0 && (
                                <div className='fieldDescription'>{globalize.translate('ArrNothingUpcoming')}</div>
                            )}
                            {overview.Upcoming.map(item => (
                                <div key={`${item.Service}-${item.Title}`} className='arrRow'>
                                    <span className='arrTitle' title={item.Title}>{item.Title}</span>
                                    <span className='arrMeta'>
                                        {new Date(item.Date).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </Page>
    );
};

export default ArrPage;
