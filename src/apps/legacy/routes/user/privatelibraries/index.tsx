import React, { FC, FormEvent, useCallback, useEffect, useState } from 'react';

import Loading from 'components/loading/LoadingComponent';
import Page from 'components/Page';
import toast from 'components/toast/toast';
import Button from 'elements/emby-button/Button';
import LinkButton from 'elements/emby-button/LinkButton';
import Input from 'elements/emby-input/Input';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { getFlag, setFlag } from 'scripts/extras';
import { forgetPin, getHiddenContentInfo, getRememberedPin, isLockedOut, isWrongPin, rememberPin } from 'scripts/hiddenContent';
import {
    listPrivateLibraries,
    lockPrivateLibraries,
    makeLibraryPrivate,
    makeLibraryPublic,
    reloadApp,
    type PrivateLibrary
} from 'scripts/privateLibraries';

import EnableToggle from 'apps/legacy/routes/user/hiddencontent/EnableToggle';

import 'apps/legacy/routes/user/hiddencontent/hiddenContent.scss';

interface LibraryRowProps {
    library: PrivateLibrary
    labelKey: string
    onClick: (id: string) => void
}

const readEnabled = () => getFlag('privateLibraries');
const writeEnabled = (value: boolean) => setFlag('privateLibraries', value);

const LibraryRow: FC<LibraryRowProps> = ({ library, labelKey, onClick }) => {
    const handleClick = useCallback(() => onClick(library.Id), [ library.Id, onClick ]);

    return (
        <div className='hiddenContentRow'>
            <span className='hiddenContentName'>{library.Name}</span>
            <Button className='raised hiddenContentUnhide' title={globalize.translate(labelKey)} onClick={handleClick} />
        </div>
    );
};

const getVisibleLibraries = async (): Promise<PrivateLibrary[]> => {
    const client = ServerConnections.currentApiClient();
    if (!client) return [];

    const views: { Items?: { Id: string, Name: string, Type: string }[] } = await client.ajax({
        type: 'GET',
        url: client.getUrl('UserViews', { userId: client.getCurrentUserId() }),
        dataType: 'json'
    });

    // Only real libraries can be made private, not the Collections or Playlists views.
    return (views.Items ?? []).filter(view => view.Type === 'CollectionFolder').map(view => ({ Id: view.Id, Name: view.Name }));
};

const PrivateLibrariesPage: FC = () => {
    const [ hasPin, setHasPin ] = useState<boolean>();
    const [ needsPin, setNeedsPin ] = useState(false);
    const [ problem, setProblem ] = useState<string>();
    const [ pinInput, setPinInput ] = useState('');
    const [ privateOnes, setPrivateOnes ] = useState<PrivateLibrary[]>([]);
    const [ visibleOnes, setVisibleOnes ] = useState<PrivateLibrary[]>([]);

    const load = useCallback(async (pin?: string) => {
        try {
            const info = await getHiddenContentInfo();
            setHasPin(info.HasPin);
            if (!info.HasPin) return;

            const usedPin = pin ?? getRememberedPin();
            if (!usedPin) {
                setNeedsPin(true);
                return;
            }

            const mine = await listPrivateLibraries(usedPin);
            rememberPin(usedPin);
            setPrivateOnes(mine);
            setVisibleOnes(await getVisibleLibraries());
            setNeedsPin(false);
            setProblem(undefined);
        } catch (error) {
            forgetPin();
            setNeedsPin(true);
            if (isLockedOut(error)) {
                setProblem('HiddenContentLockedOut');
            } else if (isWrongPin(error)) {
                setProblem('HiddenContentWrongPin');
            } else {
                console.error('[privateLibraries] could not load', error);
                setProblem('UnknownError');
            }
        }
    }, []);

    useEffect(() => {
        load().catch(err => console.error('[privateLibraries] load failed', err));
    }, [ load ]);

    const onUnlock = useCallback((event: FormEvent) => {
        event.preventDefault();
        load(pinInput).catch(err => console.error('[privateLibraries] unlock failed', err));
        setPinInput('');
    }, [ load, pinInput ]);

    const onPinChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setPinInput(event.currentTarget.value), []);

    // Making a library private hides it at once, and the app has it cached, so start over.
    const onMakePrivate = useCallback((id: string) => {
        const pin = getRememberedPin();
        if (!pin) return;

        makeLibraryPrivate(id, pin)
            .then(() => {
                toast(globalize.translate('PrivateLibraryNowPrivate'));
                reloadApp();
            })
            .catch(error => {
                console.error('[privateLibraries] could not hide', error);
                toast(globalize.translate('UnknownError'));
            });
    }, []);

    const onMakePublic = useCallback((id: string) => {
        const pin = getRememberedPin();
        if (!pin) return;

        makeLibraryPublic(id, pin)
            .then(() => {
                toast(globalize.translate('PrivateLibraryNowPublic'));
                return load();
            })
            .catch(error => {
                console.error('[privateLibraries] could not make public', error);
                toast(globalize.translate('UnknownError'));
            });
    }, [ load ]);

    const onLockNow = useCallback(() => {
        lockPrivateLibraries()
            .then(reloadApp)
            .catch(() => toast(globalize.translate('UnknownError')));
    }, []);

    if (hasPin === undefined) return <Loading />;

    const candidates = visibleOnes.filter(library => !privateOnes.some(mine => mine.Id === library.Id));

    return (
        <Page
            id='privateLibrariesPage'
            title={globalize.translate('PrivateLibraries')}
            className='mainAnimatedPage libraryPage userPreferencesPage noSecondaryNavPage'
            shouldAutoFocus
        >
            <div className='padded-left padded-right padded-bottom-page hiddenContentPage'>
                <div className='verticalSection'>
                    <h2 className='sectionTitle'>{globalize.translate('PrivateLibraries')}</h2>
                    <div className='fieldDescription'>{globalize.translate('PrivateLibrariesHelp')}</div>
                    <EnableToggle
                        label={globalize.translate('ExtrasPrivateLibraries')}
                        help={globalize.translate('ExtrasPrivateLibrariesHelp')}
                        read={readEnabled}
                        write={writeEnabled}
                    />
                </div>

                {!hasPin && (
                    <div className='verticalSection'>
                        <div className='fieldDescription'>{globalize.translate('PrivateLibrariesNeedPin')}</div>
                        <LinkButton href='#/hiddencontent' className='raised'>{globalize.translate('HiddenContent')}</LinkButton>
                    </div>
                )}

                {hasPin && needsPin && (
                    <form className='verticalSection' onSubmit={onUnlock}>
                        <h3 className='sectionTitle'>{globalize.translate('HiddenContentEnterPin')}</h3>
                        {problem && <div className='hiddenContentProblem'>{globalize.translate(problem)}</div>}
                        <div className='inputContainer'>
                            <Input
                                id='txtPrivateLibrariesPin'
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
                )}

                {hasPin && !needsPin && (
                    <>
                        <div className='verticalSection'>
                            <h3 className='sectionTitle'>{globalize.translate('PrivateLibrariesYours')}</h3>
                            {privateOnes.length === 0 && (
                                <div className='fieldDescription'>{globalize.translate('PrivateLibrariesNone')}</div>
                            )}
                            {privateOnes.map(library => (
                                <LibraryRow key={library.Id} library={library} labelKey='PrivateLibraryMakePublic' onClick={onMakePublic} />
                            ))}
                        </div>

                        <div className='verticalSection'>
                            <h3 className='sectionTitle'>{globalize.translate('PrivateLibrariesAdd')}</h3>
                            <div className='fieldDescription'>{globalize.translate('PrivateLibrariesAddHelp')}</div>
                            {candidates.map(library => (
                                <LibraryRow key={library.Id} library={library} labelKey='PrivateLibraryMakePrivate' onClick={onMakePrivate} />
                            ))}
                        </div>

                        <div className='verticalSection'>
                            <Button className='raised block' title={globalize.translate('PrivateLibrariesLockNow')} onClick={onLockNow} />
                        </div>
                    </>
                )}
            </div>
        </Page>
    );
};

export default PrivateLibrariesPage;
