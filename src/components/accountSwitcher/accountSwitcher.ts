import { getAuthorizationHeader } from '@jellyfin/sdk/lib/utils';
import escapeHtml from 'escape-html';

import dialogHelper from 'components/dialogHelper/dialogHelper';
import { playbackManager } from 'components/playback/playbackmanager';
import { appRouter } from 'components/router/appRouter';
import toast from 'components/toast/toast';
import globalize from 'lib/globalize';
import { getInitials } from 'utils/initials';
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';
import { getSavedAccounts, removeAccount, type SavedAccount } from 'scripts/savedAccounts';

import './accountSwitcher.scss';

const t = (key: string, ...args: string[]) => escapeHtml(globalize.translate(key, ...args));

type TokenState = 'valid' | 'invalid' | 'unreachable';

// Asks the server whether the saved token still works, without touching the current session.
const checkToken = async (account: SavedAccount): Promise<TokenState> => {
    const apiClient = ServerConnections.getApiClient(account.serverId);
    if (!apiClient) return 'unreachable';

    try {
        const response = await fetch(`${apiClient.serverAddress()}/Users/Me`, {
            headers: {
                Authorization: getAuthorizationHeader(
                    { name: ServerConnections.appName(), version: ServerConnections.appVersion() },
                    { id: ServerConnections.deviceId(), name: ServerConnections.deviceName() },
                    account.accessToken
                )
            }
        });
        if (response.ok) return 'valid';
        return response.status === 401 || response.status === 403 ? 'invalid' : 'unreachable';
    } catch {
        return 'unreachable';
    }
};

const switchTo = async (account: SavedAccount) => {
    const state = await checkToken(account);
    if (state === 'invalid') {
        removeAccount(account.serverId, account.userId);
        toast(globalize.translate('AccountSwitchFailed', account.name));
        return false;
    }
    if (state === 'unreachable') {
        toast(globalize.translate('MessageUnableToConnectToServer'));
        return false;
    }

    const provider = ServerConnections.credentialProvider();
    const credentials = provider.credentials();
    const server = credentials.Servers.find((s: { Id: string }) => s.Id === account.serverId);
    if (!server) return false;

    // Make the saved account the one the app signs in with, then start the app fresh as that user.
    server.UserId = account.userId;
    server.AccessToken = account.accessToken;
    provider.credentials(credentials);

    try {
        await playbackManager.stop();
    } catch (err) {
        console.debug('[accountSwitcher] could not stop playback', err);
    }

    window.location.hash = '#/home';
    window.location.reload();
    return true;
};

const rowHtml = (account: SavedAccount, isCurrent: boolean, autofocus: boolean) => `
    <div class="accountSwitcherRow${isCurrent ? ' is-current' : ''}">
        <button is="emby-button" type="button" class="accountSwitcherSelect" data-user="${escapeHtml(account.userId)}"${autofocus ? ' autofocus' : ''}>
            <span class="accountSwitcherAvatar" aria-hidden="true">${escapeHtml(getInitials(account.name) || account.name.charAt(0).toUpperCase())}</span>
            <span class="accountSwitcherName">${escapeHtml(account.name)}</span>
            ${isCurrent ? `<span class="accountSwitcherCurrent">${t('CurrentAccount')}</span>` : ''}
        </button>
        <button is="paper-icon-button-light" type="button" class="accountSwitcherForget" data-user="${escapeHtml(account.userId)}" title="${t('ForgetAccount')}">
            <span class="material-icons close" aria-hidden="true"></span>
        </button>
    </div>`;

export function showAccountSwitcher() {
    const apiClient = ServerConnections.currentApiClient();
    if (!apiClient) return;

    const serverId = apiClient.serverId();
    const currentUserId = apiClient.getCurrentUserId();

    const dlg = dialogHelper.createDialog({
        removeOnClose: true,
        scrollY: false,
        entryAnimationDuration: 140
    });
    dlg.classList.add('accountSwitcherDialog');
    // Settles once the dialog is gone. Closing it steps back in the browser history, which would undo a navigation made at the same time.
    let closed: Promise<unknown> = Promise.resolve();

    const render = () => {
        const accounts = getSavedAccounts(serverId);
        dlg.innerHTML = `
            <div class="accountSwitcherHeader">
                <h2 class="accountSwitcherTitle">${t('SwitchAccount')}</h2>
                <button is="paper-icon-button-light" type="button" class="btnCancel" title="${t('ButtonClose')}">
                    <span class="material-icons close" aria-hidden="true"></span>
                </button>
            </div>
            <div class="accountSwitcherList">${accounts.map((account, index) => rowHtml(account, account.userId === currentUserId, index === 0)).join('')}</div>
            <button is="emby-button" type="button" class="raised button-submit btnAddAccount">
                <span class="material-icons add" aria-hidden="true"></span>
                <span>${t('AddAccount')}</span>
            </button>
            <p class="accountSwitcherHelp">${t('SavedAccountsHelp')}</p>`;
    };
    render();

    dlg.addEventListener('click', event => {
        onClick(event).catch(err => console.error('[accountSwitcher]', err));
    });
    const onClick = async (event: Event) => {
        const target = event.target as HTMLElement;
        const forget = target.closest<HTMLElement>('.accountSwitcherForget');
        const select = target.closest<HTMLElement>('.accountSwitcherSelect');

        if (forget) {
            removeAccount(serverId, forget.dataset.user ?? '');
            render();
        } else if (select) {
            const account = getSavedAccounts(serverId).find(a => a.userId === select.dataset.user);
            if (!account || account.userId === currentUserId) {
                dialogHelper.close(dlg);
            } else if (!await switchTo(account)) {
                render();
            }
        } else if (target.closest('.btnAddAccount')) {
            dialogHelper.close(dlg);
            await closed;
            // Signing in here keeps the current account signed in, so it stays in the list.
            await appRouter.showLocalLogin(serverId);
        } else if (target.closest('.btnCancel')) {
            dialogHelper.close(dlg);
        }
    };

    closed = dialogHelper.open(dlg);
    closed.catch(err => console.debug('[accountSwitcher] closed', err));
}
