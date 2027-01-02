/**
 * Module that displays an editor for changing SyncPlay settings.
 * @module components/syncPlay/settings/SettingsEditor
 */
import { PluginType } from 'constants/pluginType';

import { setSetting } from '../../core/Settings';
import dialogHelper from '../../../../components/dialogHelper/dialogHelper';
import layoutManager from '../../../../components/layoutManager';
import { pluginManager } from '../../../../components/pluginManager';
import loading from '../../../../components/loading/loading';
import toast from '../../../../components/toast/toast';
import globalize from '../../../../lib/globalize';
import Events from '../../../../utils/events.ts';

import 'material-design-icons-iconfont';
import '../../../../elements/emby-input/emby-input';
import '../../../../elements/emby-select/emby-select';
import '../../../../elements/emby-button/emby-button';
import '../../../../elements/emby-button/paper-icon-button-light';
import '../../../../elements/emby-checkbox/emby-checkbox';
import '../../../../components/listview/listview.scss';
import '../../../../components/formdialog.scss';

function centerFocus(elem, horiz, on) {
    import('../../../../scripts/scrollHelper').then((scrollHelper) => {
        const fn = on ? 'on' : 'off';
        scrollHelper.centerFocus[fn](elem, horiz);
    });
}

/**
 * Class that displays an editor for changing SyncPlay settings.
 */
class SettingsEditor {
    constructor(apiClient, timeSyncCore, options = {}) {
        this.apiClient = apiClient;
        this.timeSyncCore = timeSyncCore;
        this.options = options;
        this.SyncPlay = pluginManager.firstOfType(PluginType.SyncPlay)?.instance;
    }

    async embed() {
        const dialogOptions = {
            removeOnClose: true,
            scrollY: true
        };

        if (layoutManager.tv) {
            dialogOptions.size = 'fullscreen';
        } else {
            dialogOptions.size = 'small';
        }

        this.context = dialogHelper.createDialog(dialogOptions);
        this.context.classList.add('formDialog');

        const { default: editorTemplate } = await import('./editor.html');
        this.context.innerHTML = globalize.translateHtml(editorTemplate, 'core');

        // Set callbacks for form submission
        this.context.querySelector('form').addEventListener('submit', (event) => {
            // Disable default form submission
            if (event) {
                event.preventDefault();
            }
            return false;
        });

        this.context.querySelector('.btnSave').addEventListener('click', () => {
            this.onSubmit();
        });

        this.context.querySelector('.btnCancel').addEventListener('click', () => {
            dialogHelper.close(this.context);
        });

        await this.initEditor();

        if (layoutManager.tv) {
            centerFocus(this.context.querySelector('.formDialogContent'), false, true);
        }

        return dialogHelper.open(this.context).then(() => {
            if (layoutManager.tv) {
                centerFocus(this.context.querySelector('.formDialogContent'), false, false);
            }

            if (this.context.submitted) {
                return Promise.resolve();
            }

            return Promise.reject();
        });
    }

    async initEditor() {
        const { context } = this;

        const groupInfo = this.options?.groupInfo || this.SyncPlay?.Manager.getGroupInfo();
        const currentUserId = this.apiClient?.getCurrentUserId?.();
        const isHost = Boolean(
            groupInfo?.HostUserId
            && currentUserId
            && groupInfo.HostUserId.toLowerCase() === currentUserId.toLowerCase()
        );
        this.isGroupHost = isHost;

        const groupSection = context.querySelector('#syncPlayGroupSettingsSection');
        const chkPrivate = context.querySelector('#chkGroupPrivate');
        const pinContainer = context.querySelector('#groupPinContainer');
        const togglePinVisibility = () => {
            pinContainer?.classList.toggle('hide', !chkPrivate.checked);
        };

        if (isHost && groupSection) {
            groupSection.classList.remove('hide');
            context.querySelector('#txtGroupName').value = groupInfo.GroupName || '';
            chkPrivate.checked = Boolean(groupInfo.IsPrivate);
            context.querySelector('#txtGroupPin').value = '';
            context.querySelector('#chkAllowPlaybackControl').checked = groupInfo.AllowAllPlaybackControl !== false;
            context.querySelector('#chkAllowQueueControl').checked = groupInfo.AllowAllQueueControl !== false;
            context.querySelector('#chkAllowReactions').checked = groupInfo.AllowAllReactions !== false;
            chkPrivate.addEventListener('change', togglePinVisibility);
            togglePinVisibility();
        }

        context.querySelector('#txtExtraTimeOffset').value = this.SyncPlay?.Manager.timeSyncCore.extraTimeOffset;
        context.querySelector('#chkSyncCorrection').checked = this.SyncPlay?.Manager.playbackCore.enableSyncCorrection;
        context.querySelector('#txtMinDelaySpeedToSync').value = this.SyncPlay?.Manager.playbackCore.minDelaySpeedToSync;
        context.querySelector('#txtMaxDelaySpeedToSync').value = this.SyncPlay?.Manager.playbackCore.maxDelaySpeedToSync;
        context.querySelector('#txtSpeedToSyncDuration').value = this.SyncPlay?.Manager.playbackCore.speedToSyncDuration;
        context.querySelector('#txtMinDelaySkipToSync').value = this.SyncPlay?.Manager.playbackCore.minDelaySkipToSync;
        context.querySelector('#chkSpeedToSync').checked = this.SyncPlay?.Manager.playbackCore.useSpeedToSync;
        context.querySelector('#chkSkipToSync').checked = this.SyncPlay?.Manager.playbackCore.useSkipToSync;
    }

    async save() {
        const { context } = this;
        const groupInfo = this.options?.groupInfo || this.SyncPlay?.Manager.getGroupInfo();

        if (this.isGroupHost && this.apiClient) {
            const isPrivate = context.querySelector('#chkGroupPrivate').checked;
            const pin = context.querySelector('#txtGroupPin').value.trim();

            if (isPrivate && !pin && !groupInfo?.IsPrivate) {
                toast(globalize.translate('MessageSyncPlayPinRequired'));
                return false;
            }

            loading.show();
            try {
                await this.apiClient.ajax({
                    type: 'POST',
                    url: this.apiClient.getUrl('SyncPlay/GroupSettings'),
                    data: JSON.stringify({
                        GroupName: context.querySelector('#txtGroupName').value.trim(),
                        IsPrivate: isPrivate,
                        Pin: pin || null,
                        AllowAllPlaybackControl: context.querySelector('#chkAllowPlaybackControl').checked,
                        AllowAllQueueControl: context.querySelector('#chkAllowQueueControl').checked,
                        AllowAllReactions: context.querySelector('#chkAllowReactions').checked
                    }),
                    contentType: 'application/json'
                });
            } catch (error) {
                loading.hide();
                console.error('[SettingsEditor] Failed to update group settings', error);
                toast(globalize.translate('MessageSyncPlayPinRequired'));
                return false;
            }
        }

        loading.show();
        await this.saveToAppSettings();
        loading.hide();
        toast(globalize.translate('SettingsSaved'));
        Events.trigger(this, 'saved');
        return true;
    }

    onSubmit() {
        this.save().then((saved) => {
            if (saved) {
                dialogHelper.close(this.context);
            }
        });
    }

    async saveToAppSettings() {
        const { context } = this;

        const extraTimeOffset = context.querySelector('#txtExtraTimeOffset').value;
        const syncCorrection = context.querySelector('#chkSyncCorrection').checked;
        const minDelaySpeedToSync = context.querySelector('#txtMinDelaySpeedToSync').value;
        const maxDelaySpeedToSync = context.querySelector('#txtMaxDelaySpeedToSync').value;
        const speedToSyncDuration = context.querySelector('#txtSpeedToSyncDuration').value;
        const minDelaySkipToSync = context.querySelector('#txtMinDelaySkipToSync').value;
        const useSpeedToSync = context.querySelector('#chkSpeedToSync').checked;
        const useSkipToSync = context.querySelector('#chkSkipToSync').checked;

        setSetting('extraTimeOffset', extraTimeOffset);
        setSetting('enableSyncCorrection', syncCorrection);
        setSetting('minDelaySpeedToSync', minDelaySpeedToSync);
        setSetting('maxDelaySpeedToSync', maxDelaySpeedToSync);
        setSetting('speedToSyncDuration', speedToSyncDuration);
        setSetting('minDelaySkipToSync', minDelaySkipToSync);
        setSetting('useSpeedToSync', useSpeedToSync);
        setSetting('useSkipToSync', useSkipToSync);

        Events.trigger(this.SyncPlay?.Manager, 'settings-update');
    }
}

export default SettingsEditor;
