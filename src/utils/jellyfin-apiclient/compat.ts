import { type Api, Jellyfin, type JellyfinParameters } from '@jellyfin/sdk';
import type { ApiClient } from 'jellyfin-apiclient';

import { areBadgesEnabled } from 'components/badges/badgeSettings';
import { addStreamFieldToUrl, isCardListUrl } from 'components/badges/badges';
import { getLanguages } from 'lib/globalize';
import { safeDecodeURIComponent } from 'utils/url';

const getParameters = (apiClient: ApiClient): JellyfinParameters => ({
    // The SDK encodes these values when creating the authorization header,
    // so we need to decode them here to avoid double encoding.
    clientInfo: {
        name: safeDecodeURIComponent(apiClient.appName()),
        version: safeDecodeURIComponent(apiClient.appVersion())
    },
    deviceInfo: {
        name: safeDecodeURIComponent(apiClient.deviceName()),
        id: safeDecodeURIComponent(apiClient.deviceId()),
        languages: getLanguages()
    }
});

/**
 * Returns an SDK Api instance using the same parameters as the provided ApiClient.
 * @param {ApiClient} apiClient The (legacy) ApiClient.
 * @returns {Api} An equivalent SDK Api instance.
 */
export const toApi = (apiClient: ApiClient): Api => {
    const api = (new Jellyfin(getParameters(apiClient)))
        .createApi(
            apiClient.serverAddress(),
            apiClient.accessToken()
        );

    // Posters can show badges drawn from a file's streams, which list requests leave out unless asked.
    api.axiosInstance.interceptors.request.use(config => {
        // Only a poster list is worth looking at the settings for; everything else goes straight through.
        if (config.url && isCardListUrl(config.url) && areBadgesEnabled()) {
            config.url = addStreamFieldToUrl(config.url);
        }

        return config;
    });

    return api;
};

/**
 * Updates the SDK Api instance of the provided ApiClient with the same parameters as the ApiClient.
 * @param {ApiClient} apiClient The (legacy) ApiClient.
 */
export const updateApiClientSdk = (apiClient: ApiClient) => {
    const { clientInfo, deviceInfo } = getParameters(apiClient);
    apiClient._sdk?.update({
        basePath: apiClient.serverAddress(),
        accessToken: apiClient.accessToken(),
        clientInfo,
        deviceInfo
    });
};
