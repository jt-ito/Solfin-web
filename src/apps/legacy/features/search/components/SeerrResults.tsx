import { type AlertColor } from '@mui/material/Alert';
import React, { type FC, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import ModernToast from 'components/toast/ModernToast';
import Button from 'elements/emby-button/Button';
import globalize from 'lib/globalize';
import { requestOnSeerr, searchSeerr } from 'scripts/seerr';
import { getOutcomeKey, getOutcomeSeverity, getPosterUrl, getStatusKey, isRequested, type SeerrResult } from 'scripts/seerrFormat';

import './seerrResults.scss';

interface SeerrRowProps {
    result: SeerrResult
    onRequest: (result: SeerrResult) => void
    busy: boolean
}

const SeerrRow: FC<SeerrRowProps> = ({ result, onRequest, busy }) => {
    const onClick = useCallback(() => onRequest(result), [ result, onRequest ]);
    const poster = getPosterUrl(result.PosterPath);
    const statusKey = getStatusKey(result.Status);

    const detailTo = `/request/${result.MediaType}/${result.TmdbId}`;

    return (
        <div className='seerrRow'>
            <Link to={detailTo} style={{ display: 'block', flexShrink: 0, textDecoration: 'none' }}>
                {poster ? <img className='seerrPoster' src={poster} alt={result.Title} loading='lazy' referrerPolicy='no-referrer' /> : <div className='seerrPoster' />}
            </Link>
            <div className='seerrInfo'>
                <Link to={detailTo} className='seerrTitle' style={{ color: 'inherit', textDecoration: 'none', display: 'inline-block' }}>
                    {result.Title}
                    {result.Year ? ` (${result.Year})` : ''}
                </Link>
                <div className='seerrType'>{globalize.translate(result.MediaType === 'tv' ? 'Series' : 'Movie')}</div>
                {result.Overview && <div className='seerrOverview'>{result.Overview}</div>}
            </div>
            {statusKey ? (
                <span className='seerrStatus'>{globalize.translate(statusKey)}</span>
            ) : (
                <Button className='raised seerrRequest' title={globalize.translate('SeerrRequest')} onClick={onClick} disabled={busy} />
            )}
        </div>
    );
};

interface SeerrResultsProps {
    query: string
    mediaTypeFilter?: 'all' | 'movie' | 'tv'
}

/**
 * Titles that are not in the library yet, found in Seerr, with a button to request them.
 * Nothing shows when Seerr is switched off.
 */
const SeerrResults: FC<SeerrResultsProps> = ({ query, mediaTypeFilter = 'all' }) => {
    const [ results, setResults ] = useState<SeerrResult[]>([]);
    const [ busy, setBusy ] = useState(false);
    const [ toastState, setToastState ] = useState<{ open: boolean; message: string; severity: AlertColor }>({
        open: false,
        message: '',
        severity: 'success'
    });

    const closeToast = useCallback(() => {
        setToastState(prev => ({ ...prev, open: false }));
    }, []);

    useEffect(() => {
        let current = true;
        setResults([]);

        searchSeerr(query.trim())
            .then(search => {
                if (current && search.Enabled) setResults(search.Results);
            })
            .catch(err => console.debug('[seerr] search failed', err));

        return () => {
            current = false;
        };
    }, [ query ]);

    const onRequest = useCallback(async (result: SeerrResult) => {
        setBusy(true);
        try {
            const outcome = await requestOnSeerr(result);
            setToastState({
                open: true,
                message: globalize.translate(getOutcomeKey(outcome), result.Title),
                severity: getOutcomeSeverity(outcome)
            });
            if (isRequested(outcome)) {
                setResults(previous => previous.map(r => (r === result ? { ...r, Status: 'Requested' } : r)));
            }
        } catch (err) {
            console.error('[seerr] request failed', err);
            setToastState({
                open: true,
                message: globalize.translate(getOutcomeKey('Failed'), result.Title),
                severity: 'error'
            });
        } finally {
            setBusy(false);
        }
    }, []);

    const filteredResults = mediaTypeFilter === 'all' ?
        results :
        results.filter(r => r.MediaType === mediaTypeFilter);

    if (filteredResults.length === 0) {
        return (
            <ModernToast
                open={toastState.open}
                message={toastState.message}
                severity={toastState.severity}
                onClose={closeToast}
            />
        );
    }

    return (
        <div className='seerrResults padded-left padded-right padded-bottom-page'>
            <h2 className='sectionTitle'>{globalize.translate('SeerrHeader')}</h2>
            <div className='fieldDescription'>{globalize.translate('SeerrHelp')}</div>
            {filteredResults.map(result => (
                <SeerrRow key={`${result.MediaType}-${result.TmdbId}`} result={result} onRequest={onRequest} busy={busy} />
            ))}
            <ModernToast
                open={toastState.open}
                message={toastState.message}
                severity={toastState.severity}
                onClose={closeToast}
            />
        </div>
    );
};

export default SeerrResults;
