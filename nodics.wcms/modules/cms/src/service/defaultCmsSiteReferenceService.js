/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module cms/service/DefaultCmsSiteReferenceService @description Exposes a bounded tenant-scoped CMS Site projection to internal Store and commerce consumers. @layer service @owner cms @override Projects may extend safe fields while preserving service-only access, bounded lookup, and CMS Site authority. */

module.exports = {
    /** Initializes Site reference lookup. */ init: function () { return Promise.resolve(true); },
    /** Completes initialization. */ postInit: function () { return Promise.resolve(true); },
    /** Resolves one active Site under the original service identity and tenant. */
    resolve: async function (request) {
        const auth = request?.authData;
        const code = request?.body?.cmsSiteCode;
        if (auth?.tokenType !== 'service') throw new CLASSES.NodicsError('ERR_CMS_00080');
        if (typeof code !== 'string' || code.length > 128 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(code)) {
            throw new CLASSES.NodicsError('ERR_CMS_00081');
        }
        const tenant = request.tenant;
        if (typeof tenant !== 'string' || !tenant.trim() || tenant !== tenant.trim() ||
            (auth.tenant !== undefined && auth.tenant !== tenant)) throw new CLASSES.NodicsError('ERR_CMS_00080');
        const result = await SERVICE.DefaultCmsSiteService.get({ tenant, authData: auth, query: { code, active: true },
            options: { recursive: false }, searchOptions: { pageNumber: 1, pageSize: 2 } });
        if (result?.code !== 'SUC_FIND_00000' || result.acknowledged === false || result.success === false ||
            result.error || (result.errors !== undefined && (!Array.isArray(result.errors) || result.errors.length)) ||
            !Array.isArray(result.result) || result.result.length > 1 ||
            (result.count !== undefined && result.count !== result.result.length)) throw new CLASSES.NodicsError('ERR_CMS_00119');
        if (!result.result.length) return { found: false, cmsSiteCode: code };
        const site = result.result[0];
        if (site?.code !== code || site.active !== true || (site.tenant !== undefined && site.tenant !== tenant) ||
            typeof site.catalog !== 'string' || !site.catalog.trim() ||
            (site.name != null && typeof site.name !== 'string')) throw new CLASSES.NodicsError('ERR_CMS_00119');
        return { found: true, site: { cmsSiteCode: code, name: site.name, catalogCode: site.catalog } };
    }
};
