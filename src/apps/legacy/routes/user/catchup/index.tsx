import React, { FC, useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import LinkButton from 'elements/emby-button/LinkButton';
import globalize from 'lib/globalize';
import layoutManager from 'components/layoutManager';
import {
    dismiss,
    getPosterUrl,
    loadQueue,
    markUnwatched,
    markWatched,
    setWatchlist,
    undismiss,
    type CatchUpItem
} from 'scripts/catchUp';
import { overviewText } from 'scripts/catchUpFormat';

import './catchUp.scss';

type Action = 'skip' | 'watched' | 'watchlist';

interface Done {
    item: CatchUpItem
    action: Action
}

const perform = (action: Action, id: string) => {
    switch (action) {
        case 'skip':
            return Promise.resolve(dismiss(id));
        case 'watched':
            return markWatched(id);
        default:
            return setWatchlist(id, true);
    }
};

const revert = (action: Action, id: string) => {
    switch (action) {
        case 'skip':
            return Promise.resolve(undismiss(id));
        case 'watched':
            return markUnwatched(id);
        default:
            return setWatchlist(id, false);
    }
};

const CatchUpPage: FC = () => {
    const [ queue, setQueue ] = useState<CatchUpItem[]>();
    const [ done, setDone ] = useState<Done[]>([]);
    const [ busy, setBusy ] = useState(false);

    const load = useCallback(() => {
        setQueue(undefined);
        setDone([]);
        loadQueue()
            .then(setQueue)
            .catch(err => {
                console.error('[catchUp] could not load', err);
                setQueue([]);
            });
    }, []);

    useEffect(load, [ load ]);

    const current = queue?.[0];

    const act = useCallback(async (action: Action) => {
        if (!current || busy) return;

        setBusy(true);
        try {
            await perform(action, current.Id);
            setDone(previous => [ ...previous, { item: current, action } ]);
            setQueue(previous => previous?.slice(1));
        } catch (err) {
            console.error('[catchUp] action failed', err);
            toast(globalize.translate('CatchUpFailed'));
        } finally {
            setBusy(false);
        }
    }, [ current, busy ]);

    const undo = useCallback(async () => {
        const last = done.at(-1);
        if (!last || busy) return;

        setBusy(true);
        try {
            await revert(last.action, last.item.Id);
            setDone(previous => previous.slice(0, -1));
            setQueue(previous => [ last.item, ...(previous ?? []) ]);
        } catch (err) {
            console.error('[catchUp] undo failed', err);
            toast(globalize.translate('CatchUpFailed'));
        } finally {
            setBusy(false);
        }
    }, [ done, busy ]);

    // Arrow keys, and Backspace to take the last choice back.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const target = event.target as HTMLElement | null;
            if (target && [ 'INPUT', 'TEXTAREA', 'SELECT' ].includes(target.tagName)) return;

            const actions: Record<string, () => unknown> = {
                ArrowLeft: () => act('skip'),
                ArrowRight: () => act('watchlist'),
                ArrowUp: () => act('watched'),
                Backspace: undo
            };
            const run = actions[event.key];
            if (run) {
                event.preventDefault();
                run();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [ act, undo ]);

    const onSkip = useCallback(() => act('skip'), [ act ]);
    const onWatched = useCallback(() => act('watched'), [ act ]);
    const onWatchlist = useCallback(() => act('watchlist'), [ act ]);

    if (!queue) return <Loading />;

    const poster = current ? getPosterUrl(current) : undefined;

    return (
        <Page
            id='catchUpPage'
            title={globalize.translate('CatchUp')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page catchUpPage'>
                <h2 className='sectionTitle'>{globalize.translate('CatchUp')}</h2>

                {current ? (
                    <>
                        <div className='fieldDescription'>{globalize.translate('CatchUpHelp')}</div>

                        <div className='catchUpCard'>
                            {poster && <img className='catchUpPoster' src={poster} alt='' />}
                            <div className='catchUpInfo'>
                                <h3 className='catchUpTitle'>
                                    {current.Name}
                                    {current.ProductionYear ? ` (${current.ProductionYear})` : ''}
                                </h3>
                                <div className='catchUpType'>{globalize.translate(current.Type === 'Series' ? 'Series' : 'Movie')}</div>
                                <p className='catchUpOverview'>{overviewText(current.Overview)}</p>
                                <LinkButton href={`#/details?id=${current.Id}`} className='button-link'>
                                    {globalize.translate('CatchUpDetails')}
                                </LinkButton>
                            </div>
                        </div>

                        <div className='catchUpButtons'>
                            <Button className='raised' title={globalize.translate('CatchUpSkip')} onClick={onSkip} />
                            <Button className='raised' title={globalize.translate('CatchUpWatchlist')} onClick={onWatchlist} />
                            <Button className='raised button-submit' title={globalize.translate('CatchUpWatched')} onClick={onWatched} />
                        </div>

                        <div className='fieldDescription'>
                            {!layoutManager.mobile && globalize.translate('CatchUpKeys')} {globalize.translate('CatchUpLeft', queue.length.toString())}
                        </div>
                    </>
                ) : (
                    <div className='fieldDescription'>{globalize.translate('CatchUpDone')}</div>
                )}

                <div className='catchUpButtons'>
                    <Button className='raised' title={globalize.translate('CatchUpUndo')} onClick={undo} disabled={done.length === 0 || busy} />
                    {!current && <Button className='raised button-submit' title={globalize.translate('CatchUpMore')} onClick={load} />}
                </div>
            </div>
        </Page>
    );
};

export default CatchUpPage;
