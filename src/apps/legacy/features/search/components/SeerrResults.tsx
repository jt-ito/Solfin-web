import React, { type FC, useCallback, useEffect, useState } from 'react';

import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import globalize from 'lib/globalize';
import { requestOnSeerr, searchSeerr } from 'scripts/seerr';
import { getOutcomeKey, getPosterUrl, getStatusKey, isRequested, type SeerrResult } from 'scripts/seerrFormat';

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

    return (
        <div className='seerrRow'>
            {poster ? <img className='seerrPoster' src={poster} alt='' loading='lazy' referrerPolicy='no-referrer' /> : <div className='seerrPoster' />}
            <div className='seerrInfo'>
                <div className='seerrTitle'>
                    {result.Title}
                    {result.Year ? ` (${result.Year})` : ''}
                </div>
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
}

/**
 * Titles that are not in the library yet, found in Seerr, with a button to request them.
 * Nothing shows when Seerr is switched off.
 */
const SeerrResults: FC<SeerrResultsProps> = ({ query }) => {
    const [ results, setResults ] = useState<SeerrResult[]>([]);
    const [ busy, setBusy ] = useState(false);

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
            toast(globalize.translate(getOutcomeKey(outcome), result.Title));
            if (isRequested(outcome)) {
                setResults(previous => previous.map(r => (r === result ? { ...r, Status: 'Requested' } : r)));
            }
        } catch (err) {
            console.error('[seerr] request failed', err);
            toast(globalize.translate(getOutcomeKey('Failed'), result.Title));
        } finally {
            setBusy(false);
        }
    }, []);

    if (results.length === 0) return null;

    return (
        <div className='seerrResults padded-left padded-right padded-bottom-page'>
            <h2 className='sectionTitle'>{globalize.translate('SeerrHeader')}</h2>
            <div className='fieldDescription'>{globalize.translate('SeerrHelp')}</div>
            {results.map(result => (
                <SeerrRow key={`${result.MediaType}-${result.TmdbId}`} result={result} onRequest={onRequest} busy={busy} />
            ))}
        </div>
    );
};

export default SeerrResults;
