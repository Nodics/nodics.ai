/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialSyndicationService
 * @description Builds bounded RSS and sitemap projections from already-visible delivery records.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialSyndicationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Allows an extension with a feed cache to invalidate it after publication. */
    invalidate: function () { return Promise.resolve(true); },
    /** Bounds already-visible items by the effective tenant's feed limit. */
    boundedItems: function (items, tenant) {
        const maximum = CONFIG.get('editorial', tenant)?.syndication?.maximumItems;
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new CLASSES.NodicsError('ERR_EDT_00001', 'Invalid Editorial feed limit');
        return (items || []).slice(0, maximum);
    },
    /** Builds bounded RSS items. */
    rss: function (items, tenant) {
        return this.boundedItems(items, tenant).map(item => ({ title: item.title, link: item.slug, description: item.summary, pubDate: item.publishFrom }));
    },
    /** Builds bounded sitemap entries. */
    sitemap: function (items, tenant) {
        return this.boundedItems(items, tenant).map(item => ({ loc: item.slug, lastmod: item.publishedAt || item.publishFrom }));
    }
};
