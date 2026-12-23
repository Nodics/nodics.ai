/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsDocumentationGovernanceService
 * @description Validates CMS-owned Axis documentation authoring, access, render, search, migration, and nPublish handoff contracts.
 * @layer test
 * @owner cms
 * @override Extend when Axis adds executable frontend authoring screens, but preserve CMS content-catalog ownership.
 */
const assert = require('assert');

const service = require('../src/service/documentation/defaultCmsDocumentationGovernanceService');
const routes = require('../src/router/routers').cms.cmsDocumentationGovernance;

function publication(targetType, targetCode) {
    return {
        code: 'pub' + targetType + targetCode,
        targetType,
        targetCode,
        lifecycleState: 'ONLINE',
        workflowRequired: true,
        workflowTriggers: service.WORKFLOW_TRIGGERS[targetType] || ['CONTENT_CHANGE'],
        active: true
    };
}

function search(targetType, targetCode, title, accessMode) {
    return {
        code: 'search' + targetType + targetCode,
        product: 'docsProduct',
        targetType,
        targetCode,
        title,
        summary: title + ' summary',
        searchText: title + ' schema configuration workflow',
        keywords: [title, 'schema', 'workflow'],
        facets: { targetType },
        accessPolicy: accessMode === 'PUBLIC' ? 'publicDocs' : 'authorDocs',
        accessMode,
        lifecycleState: 'ONLINE',
        indexState: 'INDEX_READY',
        active: true
    };
}

function fixture() {
    return {
        products: [{
            code: 'docsProduct',
            name: 'Docs',
            product: 'docsProduct',
            contentCatalog: 'documentationContentCatalog',
            site: 'docsSite',
            publicRootPath: '/docs',
            accessPolicy: 'publicDocs',
            accessMode: 'PUBLIC',
            lifecycleState: 'ONLINE',
            active: true
        }],
        navigation: [{
            code: 'docsNavigation',
            product: 'docsProduct',
            name: 'Docs Navigation',
            accessPolicy: 'publicDocs',
            accessMode: 'PUBLIC',
            lifecycleState: 'ONLINE',
            active: true
        }],
        nodes: [
            {
                code: 'root',
                product: 'docsProduct',
                navigation: 'docsNavigation',
                nodeLevel: 'SECTION',
                nodeType: 'CONTAINER',
                nodeTitle: 'Root',
                nodeSummary: 'Root summary',
                nodeDashboard: 'rootDashboard',
                nodeOrder: 10,
                accessPolicy: 'publicDocs',
                accessMode: 'PUBLIC',
                lifecycleState: 'ONLINE',
                active: true
            },
            {
                code: 'publicPageLink',
                product: 'docsProduct',
                navigation: 'docsNavigation',
                parentNode: 'root',
                nodeLevel: 'PAGE_LINK',
                nodeType: 'PAGE',
                nodeTitle: 'Public Page',
                nodeSummary: 'Public page summary',
                targetDocumentationPage: 'publicPage',
                nodeOrder: 20,
                accessPolicy: 'publicDocs',
                accessMode: 'PUBLIC',
                lifecycleState: 'ONLINE',
                active: true
            },
            {
                code: 'authorPageLink',
                product: 'docsProduct',
                navigation: 'docsNavigation',
                parentNode: 'root',
                nodeLevel: 'PAGE_LINK',
                nodeType: 'PAGE',
                nodeTitle: 'Author Page',
                nodeSummary: 'Author-only page summary',
                targetDocumentationPage: 'authorPage',
                nodeOrder: 30,
                accessPolicy: 'authorDocs',
                accessMode: 'PERMISSION_BASED',
                lifecycleState: 'ONLINE',
                active: true
            }
        ],
        dashboards: [{
            code: 'rootDashboard',
            product: 'docsProduct',
            ownerType: 'SECTION',
            ownerCode: 'root',
            title: 'Root Dashboard',
            summary: 'Dashboard summary',
            contentArea: { intent: 'Guide readers' },
            cards: [],
            accessPolicy: 'publicDocs',
            accessMode: 'PUBLIC',
            lifecycleState: 'ONLINE',
            active: true
        }],
        pages: [
            {
                code: 'publicPage',
                product: 'docsProduct',
                documentId: 'docs.public',
                title: 'Public Page',
                summary: 'Detailed summary',
                businessSummary: 'Business summary',
                technicalSummary: 'Technical summary',
                visualRequirements: ['diagram'],
                diagrams: [],
                visualAssets: [],
                sourcePath: 'docs/public.md',
                sourceChecksum: 'a'.repeat(64),
                ownerFunctionalModule: 'nodics.docs',
                accessPolicy: 'publicDocs',
                accessMode: 'PUBLIC',
                lifecycleState: 'ONLINE',
                active: true
            },
            {
                code: 'authorPage',
                product: 'docsProduct',
                documentId: 'docs.author',
                title: 'Author Page',
                summary: 'Detailed summary',
                businessSummary: 'Business summary',
                technicalSummary: 'Technical summary',
                visualRequirements: ['table'],
                diagrams: [],
                visualAssets: [],
                sourcePath: 'docs/author.md',
                sourceChecksum: 'b'.repeat(64),
                ownerFunctionalModule: 'nodics.docs',
                accessPolicy: 'authorDocs',
                accessMode: 'PERMISSION_BASED',
                lifecycleState: 'ONLINE',
                active: true
            }
        ],
        accessPolicies: [
            {
                code: 'publicDocs',
                targetType: 'PRODUCT',
                targetCode: 'docsProduct',
                accessMode: 'PUBLIC',
                publiclyAvailable: true,
                requiresAuthentication: false,
                lifecycleVisibility: ['ONLINE'],
                active: true
            },
            {
                code: 'authorDocs',
                targetType: 'PRODUCT',
                targetCode: 'docsProduct',
                accessMode: 'PERMISSION_BASED',
                publiclyAvailable: false,
                requiresAuthentication: true,
                allowedPermissions: ['axis.documentation.read'],
                lifecycleVisibility: ['ONLINE'],
                active: true
            }
        ],
        publicationStates: [
            publication('PRODUCT', 'docsProduct'),
            publication('NAVIGATION', 'docsNavigation'),
            publication('NODE', 'root'),
            publication('NODE', 'publicPageLink'),
            publication('NODE', 'authorPageLink'),
            publication('DASHBOARD', 'rootDashboard'),
            publication('PAGE', 'publicPage'),
            publication('PAGE', 'authorPage'),
            publication('ACCESS_POLICY', 'publicDocs'),
            publication('ACCESS_POLICY', 'authorDocs'),
            publication('SEARCH_METADATA', 'searchPRODUCTdocsProduct'),
            publication('SEARCH_METADATA', 'searchNAVIGATIONdocsNavigation'),
            publication('SEARCH_METADATA', 'searchNODEroot'),
            publication('SEARCH_METADATA', 'searchNODEpublicPageLink'),
            publication('SEARCH_METADATA', 'searchNODEauthorPageLink'),
            publication('SEARCH_METADATA', 'searchDASHBOARDrootDashboard'),
            publication('SEARCH_METADATA', 'searchPAGEpublicPage'),
            publication('SEARCH_METADATA', 'searchPAGEauthorPage')
        ],
        searchMetadata: [
            search('PRODUCT', 'docsProduct', 'Docs', 'PUBLIC'),
            search('NAVIGATION', 'docsNavigation', 'Docs Navigation', 'PUBLIC'),
            search('NODE', 'root', 'Root', 'PUBLIC'),
            search('NODE', 'publicPageLink', 'Public Page', 'PUBLIC'),
            search('NODE', 'authorPageLink', 'Author Page', 'PERMISSION_BASED'),
            search('DASHBOARD', 'rootDashboard', 'Root Dashboard', 'PUBLIC'),
            search('PAGE', 'publicPage', 'Public Page', 'PUBLIC'),
            search('PAGE', 'authorPage', 'Author Page', 'PERMISSION_BASED')
        ]
    };
}

const model = service.authoringModel();
assert.strictEqual(model.contract, 'cms.documentation.authoring/v1');
assert.strictEqual(model.sequence.length, 96);
assert.deepStrictEqual(Object.keys(model.sequenceByGroup), [
    'Axis Documentation Workspace',
    'Navigation Authoring',
    'Page Content',
    'Visual Documentation Contract',
    'Publishing Workflow',
    'Access and Visibility',
    'Runtime Rendering',
    'Search and Discovery',
    'Migration, Validation, and Certification',
    'Documentation Closure and Certification'
]);
assert(model.panels.every(panel => panel.schemaName || panel.code === 'validation'));
assert(model.accessModes.includes('GROUP_BASED'));
assert(model.accessModes.includes('PERMISSION_BASED'));

const pack = fixture();
const readiness = service.validateAuthoringRecords({ documentation: { records: pack } });
assert.strictEqual(readiness.status, 'READY');
assert.strictEqual(readiness.issueCount, 0);

const conflicting = fixture();
conflicting.publicationStates.push({ ...conflicting.publicationStates[0], code: 'otherState', lifecycleState: 'STAGED' });
const emptyHandoff = service.publicationHandoff({ documentation: { records: {} } });
assert.strictEqual(emptyHandoff.status, 'BLOCKED');
assert(emptyHandoff.readiness.issues.some(issue => issue.rule === 'missing-publication-product'));
const wrongRoot = service.publicationHandoff({ documentation: { records: pack, productCode: 'otherProduct' } });
assert.strictEqual(wrongRoot.status, 'BLOCKED');
assert(wrongRoot.readiness.issues.some(issue => issue.rule === 'unknown-publication-product'));
const derivedRoot = service.publicationHandoff({ documentation: { records: pack } });
assert.strictEqual(derivedRoot.status, 'READY_FOR_NPUBLISH');
assert.strictEqual(derivedRoot.publication.rootCode, 'docsProduct');

const conflict = service.publicationHandoff({ documentation: { records: conflicting } });
assert.strictEqual(conflict.status, 'BLOCKED');
assert(conflict.readiness.issues.some(issue => issue.rule === 'duplicate-publication-state' && issue.target === 'PRODUCT:docsProduct'));

const extraState = fixture();
extraState.publicationStates.push({ ...extraState.publicationStates[0], targetCode: 'outsidePack' });
const extraTarget = fixture();
extraTarget.products.push({ ...extraTarget.products[0] });
const missingCode = fixture();
missingCode.pages[0].code = ' ';
for (const [invalid, expected] of [
    [extraState, 'unknown-publication-target'],
    [extraTarget, 'duplicate-publication-target'],
    [missingCode, 'missing-publication-target-code'],
]) {
    const result = service.publicationHandoff({ documentation: { records: invalid } });
    assert.strictEqual(result.status, 'BLOCKED');
    assert(result.readiness.issues.some(issue => issue.rule === expected));
}

const invalidPack = fixture();
invalidPack.pages[0].visualRequirements = [];
assert.strictEqual(
    service.validateAuthoringRecords({ documentation: { records: invalidPack } }).status,
    'BLOCKED'
);

const nexusProjection = service.renderProjection({ documentation: { records: pack, channel: 'PUBLIC' } });
assert.strictEqual(nexusProjection.channel, 'PUBLIC');
assert.deepStrictEqual(nexusProjection.pages.map(page => page.code), ['publicPage']);
assert.deepStrictEqual(nexusProjection.navigation[0].children.map(node => node.code), ['publicPageLink']);

const stricterPolicy = fixture();
stricterPolicy.dashboards[0].accessPolicy = 'authorDocs';
const dashboard = { documentation: { records: stricterPolicy, channel: 'PUBLIC' } };
assert.deepStrictEqual(service.renderProjection(dashboard).dashboards, []);
assert(!service.search(dashboard).results.some(result => result.targetCode === 'rootDashboard'));
dashboard.documentation.channel = 'EMPLOYEE';
dashboard.documentation.principal = { authenticated: true };
assert.deepStrictEqual(service.renderProjection(dashboard).dashboards, []);
dashboard.documentation.principal.permissions = ['axis.documentation.read'];
assert.deepStrictEqual(service.renderProjection(dashboard).dashboards.map(row => row.code), ['rootDashboard']);
stricterPolicy.accessPolicies[1].active = false;
assert.deepStrictEqual(service.renderProjection(dashboard).dashboards, []);
assert(!service.search(dashboard).results.some(result => result.targetCode === 'rootDashboard'));

const ambiguousIndex = fixture();
ambiguousIndex.pages.push({ ...ambiguousIndex.pages[0], accessPolicy: 'authorDocs' });
ambiguousIndex.searchMetadata.push(search('PAGE', 'absent', 'No target', 'PUBLIC'));
ambiguousIndex.searchMetadata.find(row => row.targetType === 'NODE').product = 'otherProduct';
ambiguousIndex.dashboards[0].accessPolicy = 'missing-policy';
const ambiguousResult = service.search({ documentation: { records: ambiguousIndex, channel: 'PUBLIC' } });
assert(!ambiguousResult.results.some(row => ['root', 'publicPage', 'absent', 'rootDashboard'].includes(row.targetCode)));
assert.deepStrictEqual(service.renderProjection({ documentation: { records: ambiguousIndex, channel: 'PUBLIC' } }).dashboards, []);

const pageOnly = service.renderProjection({ documentation: { records: { pages: pack.pages }, channel: 'PUBLIC' } });
assert.deepStrictEqual(pageOnly.pages.map(page => page.code), ['publicPage']);
assert.strictEqual(pageOnly.emptyState, null);

const dashboardOnly = service.renderProjection({ documentation: { records: { dashboards: pack.dashboards }, channel: 'PUBLIC' } });
assert.strictEqual(dashboardOnly.dashboards.length, 1);
assert.strictEqual(dashboardOnly.emptyState, null);

const unattachedSection = { ...pack.nodes[0], parentNode: 'unavailableParent' };
const emptyProjection = service.renderProjection({ documentation: { records: { nodes: [unattachedSection] }, channel: 'PUBLIC' } });
assert.deepStrictEqual(emptyProjection.navigation, []);
assert.ok(emptyProjection.emptyState);

const axisProjection = service.renderProjection({
    documentation: {
        records: pack,
        channel: 'EMPLOYEE',
        principal: { authenticated: true, permissions: ['axis.documentation.read'] }
    }
});
assert.deepStrictEqual(axisProjection.pages.map(page => page.code), ['publicPage', 'authorPage']);

const publicSearch = service.search({ documentation: { records: pack, query: 'author', channel: 'PUBLIC' } });
assert.strictEqual(publicSearch.total, 0);
assert(publicSearch.noResultGuidance.includes('configuration key'));

const authorSearch = service.search({
    documentation: {
        records: pack,
        query: 'author',
        channel: 'EMPLOYEE',
        principal: { authenticated: true, permissions: ['axis.documentation.read'] }
    }
});
assert.strictEqual(authorSearch.total, 2);

const handoff = service.publicationHandoff({ documentation: { records: pack, productCode: 'docsProduct' } });
assert.strictEqual(handoff.status, 'READY_FOR_NPUBLISH');
assert.strictEqual(handoff.publicationAuthority, 'nPublish');
assert.strictEqual(handoff.domain, 'cms.documentation');
assert.strictEqual(handoff.rootType, 'documentationContentCatalog');
assert(handoff.targets.some(target => target.targetType === 'PAGE' && target.targetCode === 'publicPage'));
assert.strictEqual(handoff.validation.status, 'READY');
assert.strictEqual(handoff.publication.domain, 'cms.documentation');
assert.strictEqual(handoff.publication.rootType, 'documentationContentCatalog');

const migration = service.migrationPlan({ documentation: { records: pack, source: 'nodics.docs' } });
assert.strictEqual(migration.recordCount, 2);
assert.strictEqual(migration.sourceEvidence.length, 2);
assert(migration.actions.includes('enableAxisManagement'));
assert.strictEqual(migration.pageCount, 2);
assert(migration.pages.every(page => page.preserveSourceEvidence));

assert.deepStrictEqual(Object.keys(routes), [
    'authoringModel',
    'validateAuthoringRecords',
    'renderProjection',
    'search',
    'publicationHandoff',
    'migrationPlan'
]);
assert(Object.values(routes).every(route => route.controller === 'DefaultCmsDocumentationGovernanceController'));
assert.strictEqual(routes.publicationHandoff.permission, 'documentation.submitReview');

console.log('CMS documentation governance service contract validated');

// A missing review trigger or an unrelated route or template cannot claim publication readiness.
for (const mutate of [
    records => { records.publicationStates[0].workflowTriggers = []; },
    records => { records.routes = [{ code: 'foreign' }]; },
    records => { records.templates = [{ code: 'foreign' }]; }
]) {
    const records = fixture();
    mutate(records);
    assert.strictEqual(service.publicationHandoff({ documentation: { records } }).status, 'BLOCKED');
}

// An inherited reader mode has a single decision. A separate, narrower policy must still pass.
{
    let checks = 0;
    const reader = { ...service, admitsReader(...args) { checks++; return service.admitsReader(...args); } };
    const principal = { authenticated: true, groups: [] };
    assert.equal(reader.canView({}, { accessMode: 'AUTHENTICATED' }, principal), true);
    assert.equal(checks, 1);
    assert.equal(reader.canView({ accessMode: 'AUTHENTICATED' },
        { accessMode: 'GROUP_BASED', allowedGroups: ['staff'] }, principal), false);
    assert.equal(checks, 3);
}
