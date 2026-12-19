/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/test/cmsDocumentationOptionalNavigation
 * @description Proves optional documentation navigation uses exact immutable publication availability
 *   without mutating source records.
 * @layer test
 * @owner cms
 * @override Extend the cms test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const delivery = require('../src/service/delivery/defaultCmsDeliveryService');

test('published documentation navigation excludes missing and cross-scope routes without importing anything', () => {
    const scope = { site: 'docsSite', locale: 'en', channel: 'web', accessMode: 'PUBLIC' };
    const snapshot = { ...scope, page: { components: [{ renderer: 'documentation.component.navigation',
        properties: { items: [{ route: '/docs/available' }, { route: '/docs/missing' }, { route: '/docs/private' }, { route: '/docs/french' }, { route: '/docs/foreign' }] } }] } };
    const before = JSON.stringify(snapshot);
    const routes = [{ ...scope, path: '/docs/available' }, { ...scope, path: '/docs/private', accessMode: 'AUTHENTICATED' },
        { ...scope, path: '/docs/french', locale: 'fr' }, { ...scope, path: '/docs/foreign', site: 'otherSite' }];
    const result = delivery.filterDocumentationNavigation(snapshot, routes);
    assert.deepEqual(result.page.components[0].properties.items, [{ route: '/docs/available' }]);
    assert.equal(JSON.stringify(snapshot), before);
});

test('related guides resolve exact owners and anchors only inside the immutable published scope', () => {
    const scope = { site: 'docsSite', locale: 'en', channel: 'web', accessMode: 'PUBLIC' };
    const target = { renderer: 'documentation.component.article', properties: { code: 'shared.guide', title: 'Shared guide',
        source: { owner: 'sharedModule' }, headings: [{ anchor: 'verified-section' }] } };
    const article = { renderer: 'documentation.component.article', properties: {
        previous: { route: '/docs/missing' }, next: { route: '/docs/shared' },
        relatedLinks: [{ title: 'Untrusted projection', route: '/docs/missing' }],
        references: [{ documentId: 'shared.guide', owner: 'sharedModule', anchor: 'verified-section' },
            { documentId: 'shared.guide', owner: 'sharedModule', anchor: 'verified-section' },
            { documentId: 'shared.guide', owner: 'wrongOwner' },
            { documentId: 'shared.guide', owner: 'sharedModule', anchor: 'missing-section' },
            { documentId: 'private.guide', owner: 'sharedModule' }, { documentId: 'missing.guide', owner: 'sharedModule' }] } };
    const snapshot = { ...scope, page: { components: [article] } };
    const routes = [{ ...scope, path: '/docs/shared', page: { components: [{ componentRef: 'sharedArticle' }] } },
        { ...scope, path: '/docs/private', accessMode: 'AUTHENTICATED', page: { components: [{ ...target,
            properties: { ...target.properties, code: 'private.guide' } }] } }];
    const before = JSON.stringify({ snapshot, routes, target });
    const result = delivery.filterDocumentationNavigation(snapshot, routes, { sharedArticle: target });
    assert.deepEqual(result.page.components[0].properties.relatedLinks, [{ title: 'Shared guide', route: '/docs/shared#verified-section' }]);
    assert.equal(result.page.components[0].properties.previous, undefined);
    assert.deepEqual(result.page.components[0].properties.next, { route: '/docs/shared' });
    assert.equal(JSON.stringify({ snapshot, routes, target }), before);
});

test('retained article headings link to their own block and preserve signed source and original fragments', async () => {
    const heading = (text, anchor) => ({ kind: 'heading', text, anchor, level: 2 });
    const blocks = [heading('First', 'release'), heading('Second', 'release'), heading('Existing link', 'release-2'),
        heading('Second', 'release'), { kind: 'paragraph', text: 'Read the release' }];
    const headings = blocks.filter(row => row.kind === 'heading').map(({ kind, ...row }) => row);
    const article = { renderer: 'documentation.component.article', properties: { blocks, headings } };
    const untouched = { renderer: 'other', properties: { blocks, headings } };
    const page = { components: [{ components: [article, untouched] }] };
    const original = JSON.stringify(page);
    const result = delivery.documentationPageHeadings(page);
    const actual = result.components[0].components[0].properties;
    const anchors = ['release', 'release-3', 'release-2', 'release-4'];
    assert.deepEqual(actual.blocks.filter(row => row.kind === 'heading').map(row => row.anchor), anchors);
    assert.deepEqual(actual.headings.map(row => row.anchor), anchors);
    assert.strictEqual(result.components[0].components[1], untouched);
    assert.strictEqual(delivery.documentationPageHeadings(result), result);
    assert.equal(JSON.stringify(page), original);

    const caller = { ...delivery, normalizeContext: () => ({ site: 'docsSite', locale: 'en', channel: 'web', path: '/docs' }),
        resolveAccessMode: () => 'PUBLIC', employeeCompositionScope: () => undefined,
        immutableDelivery: async () => false, resolveRoute: async () => ({ page: 'docs' }),
        getSingle: async () => ({ code: 'docs' }), resolveGraph: async () => ({ docs: page.components }),
        projectPage: () => page };
    const previous = global.SERVICE;
    try {
        global.SERVICE = { DefaultCmsPageService: {} };
        assert.deepEqual((await caller.resolvePage({})).result.page, result);
        caller.immutableDelivery = async () => true;
        caller.getSingle = async (storage, request, query) => query.manifestCode || query.path
            ? { ...query, manifestCode: 'example' } : { ...query, snapshot: { ...caller.normalizeContext(),
                accessMode: 'PUBLIC', contractVersion: 1, page } };
        assert.deepEqual((await caller.resolvePage({})).result.page, result);
    } finally {
        if (previous === undefined) delete global.SERVICE;
        else global.SERVICE = previous;
    }
});
