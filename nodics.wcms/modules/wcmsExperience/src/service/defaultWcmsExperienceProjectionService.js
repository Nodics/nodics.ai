/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const settings = require('./defaultWcmsExperienceSettingsService');

/**
 * @module wcmsExperience/service/defaultWcmsExperienceProjectionService
 * @description Projection seam for locating indexed WCMS Experience placements.
 * @layer service
 * @owner wcmsExperience
 * @override Provider/project modules may replace this seam with Discovery/Elasticsearch-backed lookup.
 */
module.exports = {
    /** Finds candidate placements for resolver context. @param {Object} context Resolver context. @returns {Promise<Array<Object>>} Candidate placements. */
    findPlacements: async function (context) {
        if (this.projectionConfig(context.tenant).provider !== 'DISCOVERY') throw this.unavailable();
        const preview = this.config(context.tenant).stagedPreview;
        if (context.previewMode === true) {
            if (preview?.enabled !== true || !SERVICE.DefaultWcmsExperiencePreviewPreparationService) throw this.unavailable();
            return SERVICE.DefaultWcmsExperiencePreviewPreparationService.readPrepared(context.sourceRequest, context);
        }
        const online = SERVICE.DefaultWcmsExperienceOnlinePublicationService;
        if (typeof online?.read !== 'function') throw this.unavailable();
        try {
            return await online.read(context);
        } catch {
            throw this.unavailable();
        }
    },

    /** Returns WCMS Experience configuration. @returns {Object} Configuration. */
    config: function (tenant) {
        return settings.current().config(tenant);
    },

    /** Returns projection configuration. @returns {Object} Projection configuration. */
    projectionConfig: function (tenant) {
        return this.config(tenant).projection || {};
    },

    /** Determines whether the Discovery runtime adapter should be used. @returns {boolean} Discovery adapter state. */
    shouldUseDiscovery: function (tenant) {
        let projection = this.projectionConfig(tenant);
        return projection.provider === 'DISCOVERY' &&
            typeof SERVICE !== 'undefined' &&
            SERVICE.DefaultDiscoveryRuntimeService &&
            typeof SERVICE.DefaultDiscoveryRuntimeService.search === 'function';
    },

    /** Creates a client-safe owner error without provider internals. @returns {Error} Unavailable error. */
    unavailable: function () {
        const resolver = global.SERVICE?.DefaultWcmsExperienceResolverService || require('./defaultWcmsExperienceResolverService');
        return resolver.error('ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE');
    },

    /** Finds placements through the generic Discovery runtime service. @param {Object} context Resolver context. @returns {Promise<Array<Object>>} Placements. */
    findDiscoveryPlacements: async function (context) {
        if (!this.shouldUseDiscovery(context.tenant)) throw this.unavailable();
        let projection = this.projectionConfig(context.tenant);
        let records = await SERVICE.DefaultDiscoveryRuntimeService.search({
            tenant: context.tenant,
            authData: context.authData,
            targetAuthority: {publication: context.previewMode === true ? 'STAGED' : 'ONLINE'},
            ownerType: settings.current().text(projection, 'ownerType'),
            indexConfiguration: {
                code: settings.current().text(projection, 'indexConfigurationCode'),
                indexName: settings.current().text(projection, 'indexName')
            },
            indexConfigurationCode: settings.current().text(projection, 'indexConfigurationCode'),
            query: this.discoveryQuery(context),
            searchOptions: this.discoverySearchOptions(context)
        });
        return this.normalizeDiscoveryRecords(records);
    },

    /** Builds a narrow Discovery query for placement resolution. @param {Object} context Resolver context. @returns {Object} Query. */
    discoveryQuery: function (context) {
        let projection = this.projectionConfig(context.tenant);
        let query = {
            ownerType: settings.current().text(projection, 'ownerType'),
            indexConfigurationCode: settings.current().text(projection, 'indexConfigurationCode'),
            status: settings.current().text(projection, 'status'),
            site: context.site,
            pageType: context.pageType,
            targetType: [context.targetType, settings.current().text(this.config(context.tenant).resolver, 'fallbackTargetType')],
            targetCode: [context.targetCode, settings.current().text(this.config(context.tenant).resolver, 'fallbackTargetCode')],
            locale: context.locale,
            channel: context.channel
        };
        if (context.region) query.region = context.region;
        if (context.device && context.deviceAuthored === true) query.device = context.device;
        return query;
    },

    /** Builds bounded Discovery search options for placement resolution. @returns {Object} Search options. */
    discoverySearchOptions: function (context) {
        let resolver = this.config(context?.tenant).resolver || {};
        return {
            pageSize: settings.current().bound(resolver, 'maxComponents'),
            pageNumber: 1,
            sort: [
                { specificity: 'desc' },
                { priority: 'desc' },
                { updatedAt: 'desc' },
                { code: 'asc' }
            ]
        };
    },

    /** Converts Discovery documents into placement payloads. @param {Array<Object>} records Discovery records. @returns {Array<Object>} Placements. */
    normalizeDiscoveryRecords: function (records) {
        if (!Array.isArray(records)) throw this.unavailable();
        return records.map(record => record && record.payload ? record.payload : record).filter(Boolean);
    }
};
