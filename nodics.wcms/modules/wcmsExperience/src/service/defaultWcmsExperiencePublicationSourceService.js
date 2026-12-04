/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
const settings = require('./defaultWcmsExperienceSettingsService');
const crypto = require('node:crypto');
const { isCompleteGeneratedFind } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
/** @module wcmsExperience/service/defaultWcmsExperiencePublicationSourceService
 * @description Freezes bounded CMS placement values in the existing nPublish dependency journal before review.
 * @layer service @owner wcmsExperience
 * @override Preserve immutable reviewed values and referenced CMS graph ownership. */
module.exports = {
    /** Hashes the exact inert, allowlisted source value. */
    digest: function (value) { return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'); },
    /** Freezes only placements referencing components in this reviewed route graph. */
    freeze: async function (route, dependencies, request) {
        const codes = dependencies.filter(item => item.schema === 'cmsComponent').map(item => item.code);
        if (!codes.length) return [];
        const { site, locale, channel } = route;
        const { tenant } = request;
        const maximum = settings.current().bound(settings.current().config(tenant).indexing, 'maximumPlacements', 'ERR_WCMS_EXPERIENCE_INDEX_SERVICE_UNAVAILABLE');
        const response = await SERVICE.DefaultCmsExperiencePlacementService.get({tenant, authData: request.authData,
            options: { skipItemCache: true }, query: {site, active: true, component: {$in: codes}}, searchOptions: {pageNumber: 1, limit: maximum + 1, pageSize: maximum + 1}});
        const rows = response?.result;
        if (request.tenant !== tenant || !isCompleteGeneratedFind(response, maximum) ||
            rows.some(row => row.site !== site || row.active !== true || !codes.includes(row.component) ||
                (row.tenant !== undefined && row.tenant !== tenant)))
            throw new Error('EXPERIENCE_PUBLICATION_SOURCE_UNCONFIRMED');
        const fields = ['code','site','pageType','slot','targetType','targetCode','component','rendererKey','contractVersion','properties','media',
            'specificity','priority','locale','channel','region','device','customerSegments','validFrom','validTo','fallbackComponent','deliveryStatus','revision'];
        return rows.filter(row => (!row.locale || row.locale === locale) && (!row.channel || row.channel === channel)).map(row => {
            const snapshot = SERVICE.DefaultDiscoveryProjectionTransportService.data(Object.fromEntries(fields.filter(key => row[key] !== undefined).map(key => [key,row[key]])));
            const resolver = SERVICE.DefaultWcmsExperienceResolverService;
            if (!snapshot.code ||
                typeof snapshot.slot !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(snapshot.slot) || ['constructor','prototype'].includes(snapshot.slot) ||
                typeof snapshot.rendererKey !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(snapshot.rendererKey) ||
                !Number.isSafeInteger(snapshot.contractVersion) || snapshot.contractVersion < 0 ||
                !resolver.validateContext(resolver.normalizeContext({tenant: request.tenant, experience: snapshot})).valid ||
                !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
                [snapshot.priority, snapshot.specificity].some(value => value !== undefined && !Number.isFinite(value)))
                throw new Error('EXPERIENCE_PUBLICATION_SOURCE_INVALID');
            return {schema: 'cmsExperiencePlacement', code: snapshot.code, version: this.digest(snapshot), snapshot};
        }).sort((a,b) => a.code.localeCompare(b.code));
    },
    /** Reads the exact journaled value without consulting mutable authoring records. */
    load: function (identity) {
        if (identity.schema !== 'cmsExperiencePlacement' || !identity.snapshot || identity.snapshot.code !== identity.code ||
            identity.version !== this.digest(identity.snapshot)) throw new Error('EXPERIENCE_PUBLICATION_SOURCE_INTEGRITY');
        return JSON.parse(JSON.stringify(identity.snapshot));
    }
};
