/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationCore/config/properties
 * @description Configures translation validation, scoped overrides, publication and the repository port.
 * @layer config
 * @owner localizationCore
 * @override Project, environment, server, node, tenant, or customer layers may override these defaults through Nodics configuration layering.
 * @property {Object} dataResetProvider Lists localizationCore resources for an explicitly authorized reset. This inventory cannot enable reset.
 * @property {Object} publish Registers localizationCore adapters and version readers with the publication service.
 * @property {Object} localization Defines locale selection and translation handling for localized content.
 */
module.exports = {
    // Inert inventory; an allowed local server must explicitly select this capability.
    dataResetProvider: {
        "contributions": {
            "localizationCore": {
                "serviceNames": {
                    "DefaultLocalizationKeyService": true,
                    "DefaultLocalizationOnlinePointerService": true,
                    "DefaultLocalizationReleaseService": true,
                    "DefaultLocalizationValueService": true
                }
            }
        }
    },

    publish: {
        providers: {
            domainAdapters: { localization: 'DefaultLocalizationPublicationAdapterService' },
            versionProviders: { localization: 'DefaultLocalizationPublicationVersionProviderService' }
        }
    },
    localization: {
        authority: {
            repositoryService: 'DefaultLocalizationRepositoryService',
            eventService: 'DefaultEventService',
            maximumKeysPerRelease: 10000,
            maximumMessageLength: 10000,
            maximumParametersPerMessage: 50,
            allowedExposures: ['PUBLIC', 'AUTHENTICATED', 'OPERATOR', 'INTERNAL'],
            publicExposures: ['PUBLIC'],
            protectedOverrideGroups: ['localizationProtectedAdminUserGroup'],
            allowedOverrideScopes: ['STANDARD', 'PROJECT', 'TENANT'],
            defaultFallbackLocales: ['en'],
            maximumQueueItems: 1000,
            maximumAnalyticsAuditEntries: 10000,
            machineTranslationProviderService: undefined,
            machineTranslationEnabled: false,
            translationMemoryEnabled: true,
            requireCompleteDefaultLocale: true,
            contributionFormatVersion: 1
        }
    }
};
