import React, { FC, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import confirm from 'components/confirm/confirm';
import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import Input from 'elements/emby-input/Input';
import globalize from 'lib/globalize';
import {
    forgetPin,
    getHiddenContentInfo,
    getRememberedPin,
    isHiddenContentEnabled,
    isLockedOut,
    isWrongPin,
    listHiddenContent,
    rememberPin,
    removePin,
    setHiddenContentEnabled,
    setPin,
    unhideAll,
    unhideItem,
    type HiddenContentEntry,
    type HiddenContentInfo
} from 'scripts/hiddenContent';
import { describeEntry, groupHiddenContent } from 'scripts/hiddenContentGroups';

import EnableToggle from './EnableToggle';

import './hiddenContent.scss';

interface HiddenRowProps {
    entry: HiddenContentEntry
    label: string
    onUnhide: (id: string) => void
}

const HiddenRow: FC<HiddenRowProps> = ({ entry, label, onUnhide }) => {
    const onClick = useCallback(() => onUnhide(entry.ItemId), [ entry.ItemId, onUnhide ]);

    return (
        <div className='hiddenContentRow'>
            <span className='hiddenContentName'>{label}</span>
            <Button
                className='raised hiddenContentUnhide'
                title={globalize.translate('Unhide')}
                onClick={onClick}
            />
        </div>
    );
};

const HiddenContentPage: FC = () => {
    const [ info, setInfo ] = useState<HiddenContentInfo>();
    const [ entries, setEntries ] = useState<HiddenContentEntry[]>();
    const [ needsPin, setNeedsPin ] = useState(false);
    const [ pinProblem, setPinProblem ] = useState<string>();
    const [ pinInput, setPinInput ] = useState('');
    const [ newPin, setNewPin ] = useState('');
    const [ search, setSearch ] = useState('');

    // Reads the list with the PIN that is known, or asks for it.
    const load = useCallback(async (pin?: string) => {
        try {
            const currentInfo = await getHiddenContentInfo();
            setInfo(currentInfo);

            const usedPin = pin ?? getRememberedPin();
            if (currentInfo.HasPin && !usedPin) {
                setNeedsPin(true);
                setEntries(undefined);
                return;
            }

            setEntries(await listHiddenContent(usedPin));
            if (usedPin) rememberPin(usedPin);
            setNeedsPin(false);
            setPinProblem(undefined);
        } catch (error) {
            forgetPin();
            setNeedsPin(true);
            setEntries(undefined);
            if (isLockedOut(error)) {
                setPinProblem('HiddenContentLockedOut');
            } else if (isWrongPin(error)) {
                setPinProblem('HiddenContentWrongPin');
            } else {
                console.error('[hiddenContent] could not load', error);
                setPinProblem('UnknownError');
            }
        }
    }, []);

    useEffect(() => {
        load().catch(err => console.error('[hiddenContent] load failed', err));
    }, [ load ]);

    const onUnlock = useCallback((event: FormEvent) => {
        event.preventDefault();
        load(pinInput).catch(err => console.error('[hiddenContent] unlock failed', err));
        setPinInput('');
    }, [ load, pinInput ]);

    const onUnhide = useCallback((id: string) => {
        unhideItem(id, getRememberedPin())
            .then(() => load())
            .catch(err => {
                console.error('[hiddenContent] could not unhide', err);
                toast(globalize.translate('UnknownError'));
            });
    }, [ load ]);

    const onUnhideAll = useCallback(() => {
        confirm({
            title: globalize.translate('UnhideAll'),
            text: globalize.translate('UnhideAllConfirm'),
            primary: 'delete',
            confirmText: globalize.translate('UnhideAll')
        })
            .then(() => unhideAll(getRememberedPin()))
            .then(() => load())
            .catch(() => { /* cancelled */ });
    }, [ load ]);

    const onSavePin = useCallback((event: FormEvent) => {
        event.preventDefault();
        setPin(newPin, getRememberedPin())
            .then(() => {
                rememberPin(newPin);
                setNewPin('');
                toast(globalize.translate('HiddenContentPinSaved'));
                return load(newPin);
            })
            .catch(error => {
                toast(globalize.translate(isWrongPin(error) ? 'HiddenContentWrongPin' : 'HiddenContentPinInvalid'));
            });
    }, [ load, newPin ]);

    const onRemovePin = useCallback(() => {
        const pin = getRememberedPin();
        if (!pin) return;

        removePin(pin)
            .then(() => {
                forgetPin();
                toast(globalize.translate('HiddenContentPinRemoved'));
                return load();
            })
            .catch(error => toast(globalize.translate((error as { status?: number } | undefined)?.status === 400 ? 'PrivateLibrariesKeepPin' : 'UnknownError')));
    }, [ load ]);

    const groups = useMemo(() => groupHiddenContent(entries ?? [], search), [ entries, search ]);
    const onSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.currentTarget.value), []);
    const onPinChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setPinInput(event.currentTarget.value), []);
    const onNewPinChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setNewPin(event.currentTarget.value), []);

    if (!info) return <Loading />;

    const row = (entry: HiddenContentEntry, label: string) => (
        <HiddenRow key={entry.ItemId} entry={entry} label={label} onUnhide={onUnhide} />
    );

    return (
        <Page
            id='hiddenContentPage'
            title={globalize.translate('HiddenContent')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page hiddenContentPage'>
                <div className='verticalSection'>
                    <h2 className='sectionTitle'>{globalize.translate('HiddenContent')}</h2>
                    <div className='fieldDescription'>{globalize.translate('HiddenContentHelp')}</div>
                    <EnableToggle
                        label={globalize.translate('HiddenContentEnable')}
                        help={globalize.translate('HiddenContentEnableHelp')}
                        read={isHiddenContentEnabled}
                        write={setHiddenContentEnabled}
                    />
                    <div className='fieldDescription'>{globalize.translate('HiddenContentCount', info.Count.toString(), info.Limit.toString())}</div>
                </div>

                {needsPin ? (
                    <form className='verticalSection' onSubmit={onUnlock}>
                        <h3 className='sectionTitle'>{globalize.translate('HiddenContentEnterPin')}</h3>
                        {pinProblem && <div className='hiddenContentProblem'>{globalize.translate(pinProblem)}</div>}
                        <div className='inputContainer'>
                            <Input
                                id='txtHiddenContentPin'
                                label={globalize.translate('HiddenContentPin')}
                                type='password'
                                inputMode='numeric'
                                autoComplete='off'
                                maxLength={8}
                                value={pinInput}
                                onChange={onPinChange}
                            />
                        </div>
                        <Button type='submit' className='raised button-submit block' title={globalize.translate('HiddenContentUnlock')} />
                    </form>
                ) : (
                    <>
                        <div className='verticalSection'>
                            <div className='inputContainer'>
                                <Input
                                    id='txtHiddenContentSearch'
                                    label={globalize.translate('Search')}
                                    type='search'
                                    autoComplete='off'
                                    value={search}
                                    onChange={onSearchChange}
                                />
                            </div>

                            {(entries?.length ?? 0) === 0 && (
                                <div className='fieldDescription'>{globalize.translate('HiddenContentEmpty')}</div>
                            )}

                            {groups.movies.length > 0 && (
                                <div className='hiddenContentGroup'>
                                    <h3 className='sectionTitle'>{globalize.translate('Movies')}</h3>
                                    {groups.movies.map(entry => row(entry, entry.Name))}
                                </div>
                            )}

                            {groups.shows.map(show => (
                                <div className='hiddenContentGroup' key={show.id}>
                                    <h3 className='sectionTitle'>{show.name}</h3>
                                    {show.entries.map(entry => row(entry, describeEntry(entry, globalize.translate('HiddenContentWholeShow'), globalize.translate('Season'))))}
                                </div>
                            ))}

                            {(entries?.length ?? 0) > 0 && (
                                <Button
                                    className='raised block'
                                    title={globalize.translate('UnhideAll')}
                                    onClick={onUnhideAll}
                                />
                            )}
                        </div>

                        <form className='verticalSection' onSubmit={onSavePin}>
                            <h3 className='sectionTitle'>{globalize.translate('HiddenContentPin')}</h3>
                            <div className='fieldDescription'>
                                {globalize.translate(info.HasPin ? 'HiddenContentPinIsSet' : 'HiddenContentPinHelp')}
                            </div>
                            <div className='inputContainer'>
                                <Input
                                    id='txtHiddenContentNewPin'
                                    label={globalize.translate(info.HasPin ? 'HiddenContentChangePin' : 'HiddenContentSetPin')}
                                    type='password'
                                    inputMode='numeric'
                                    autoComplete='off'
                                    maxLength={8}
                                    value={newPin}
                                    onChange={onNewPinChange}
                                />
                            </div>
                            <Button type='submit' className='raised button-submit block' title={globalize.translate('Save')} />
                            {info.HasPin && (
                                <Button className='raised block' title={globalize.translate('HiddenContentRemovePin')} onClick={onRemovePin} />
                            )}
                        </form>
                    </>
                )}
            </div>
        </Page>
    );
};

export default HiddenContentPage;
