/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - governed by the repository LICENSE. */
/**
 * @module cms/test/cmsFreshSourceOwnership
 * @description Tests only explicitly known fresh CMS website sources, not live adoption.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */
const path = require('node:path');
const { registerSourceOwnershipTests } = require('./helpers/freshSourceOwnership');
const repoRoot = path.resolve(__dirname, '../../../..');
require('node:test').test('fresh framework CMS ownership preserves governed versions in consolidated source roots', () => {
    const assert = require('node:assert/strict');
    for (const [owner, code, version] of [
        ['nodics.wcms/modules/cms', 'init-v001', '0.0.0'],
        ['nodics.platform/modules/axis', 'axisBaseline', '0.0.0']
    ]) {
        const section = require(path.join(repoRoot, owner, 'data/manifest.json')).sections[code];
        assert.equal(section.version, version, owner);
        assert(Object.keys(section.files).every(file => file.startsWith('init-v001/')), owner);
    }
});
registerSourceOwnershipTests(repoRoot, [
    {
        header: 'nodics.accelerators/modules/nexus/modules/nexus.web/data/sample-v001/content/headers/media/nexusMediaReferenceHeader.js',
        dir: 'nodics.accelerators/modules/nexus/modules/nexus.web/data/sample-v001/content/records/media',
        site: 'nexusCorporateSite', catalog: 'nexusContentCatalog',
        prefixes: ['nexusComponentMediaData'],
    },
    {
        header: 'nodics.accelerators/modules/nexus/modules/nexus.web/data/sample-v001/content/headers/wcms/nexusCorporateContentHeader.js',
        dir: 'nodics.accelerators/modules/nexus/modules/nexus.web/data/sample-v001/content/records/wcms/corporate',
        site: 'nexusCorporateSite', catalog: 'nexusContentCatalog',
        prefixes: ['nexusSiteData', '010_nexusTypeCodeData', 'nexusRendererData', 'nexusComponentTypeGroupData',
            'nexusSlotData', 'nexusTemplateData', 'nexusComponentData', 'nexusPageData', 'nexusRouteData', 'nexusNavigationData'],
    },
    {
        "header": "nodics.wcms/modules/cms/data/init-v001/headers/content/defaultCmsSiteDataHeader.js",
        "dir": "nodics.wcms/modules/cms/data/init-v001/records/content",
        "site": "defaultCmsSite",
        "catalog": "defaultContentCatalog",
        "prefixes": [
            "defaultCmsSiteData"
        ]
    },
    {
        "header": "nodics.platform/modules/axis/data/init-v001/headers/axis/axisContentCatalogHeader.js",
        "dir": "nodics.platform/modules/axis/data/init-v001/records/axis",
        "site": "axisCmsSite",
        "catalog": "axisContentCatalog",
        "prefixes": [
            "axisCmsSiteData",
            "axisCmsTypeCodeData",
            "axisCmsRendererData",
            "axisCmsSlotData",
            "axisCmsTemplateData",
            "axisCmsComponentData",
            "axisCmsPageData",
            "axisCmsRouteData"
        ]
    },
    {
        "header": "nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/headers/000_nodicsDocumentationContentPackHeader.js",
        // Historical immutable source, not the current editable documentation selection.
        "sealedHistoricalSource": true,
        "dir": "nodics.docs/test/fixtures/historicalOwnerReleases/nodics.docs/predecessor/docs-v001/records/documentation",
        "site": "nodicsDocumentationSite",
        "catalog": "documentationContentCatalog",
        "prefixes": [
            "nodicsDocumentationComponentData",
            "nodicsDocumentationPageData",
            "nodicsDocumentationRouteData",
            "nodicsDocumentationSiteData",
            "nodicsDocumentationTypeCodeData",
            "nodicsDocumentationRendererData",
            "nodicsDocumentationSlotData",
            "nodicsDocumentationTemplateBootstrapData",
            "nodicsDocumentationTemplateData"
        ]
    },
    {
        "header": "nodics.platform/modules/axis/data/docs-v001/headers/axisDocumentationContentPackHeader.js",
        "sealedHistoricalSource": true,
        "dir": "nodics.platform/modules/axis/data/docs-v001/records/documentation",
        "site": "axisDocumentationSite",
        "catalog": "documentationContentCatalog",
        "prefixes": [
            "axisDocumentationSiteData",
            "axisDocumentationTypeCodeData",
            "axisDocumentationRendererData",
            "axisDocumentationTemplateData",
            "axisDocumentationSlotData",
            "axisDocumentationComponentData",
            "axisDocumentationPageData",
            "axisDocumentationRouteData"
        ]
    },
    {
        "header": "nodics.accelerators/modules/waste/modules/eWaste/test/fixtures/circaReferenceDocumentationFrozen005/docs-v001/headers/circaDocumentationRelease004ContentPackHeader.js",
        "sealedHistoricalSource": true,
        "dir": "nodics.accelerators/modules/waste/modules/eWaste/data/docs-v001/records/documentation",
        "site": "circaDocumentationSite",
        "catalog": "documentationContentCatalog",
        "prefixes": [
            "circaDocumentationSiteData"
        ]
    }
]);
