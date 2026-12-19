/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/mediaSetSampleContributionContract
 * @description Checks scoped references, failed adoption, exact replay and operator-managed changes to imported Media sets.
 * @layer test
 * @owner media
 * @override Extend the cases when changing current-version Media reads or Sample adoption.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const service = require('../src/service/set/defaultMediaSetSampleContributionService');
const manager = require('../src/service/set/defaultMediaSetEntryManagementService');
const library = require('../src/service/defaultMediaLibraryService');
const defaults = require('../../../../nodics.foundation/modules/nDatabase/database/src/service/procs/save/defaultModelSaveInitializerService');

test('a current prerequisite never substitutes for live scoped assets or the original signed Media permission', async () => {
    const request = { tenant: 'a', authData: { tenant: 'a', entCode: 'enterprise', tokenType: 'access' },
        contribution: { dataType: 'sample', destinationRole: 'WCMS_STAGED', selectionPolicy: 'EXPLICIT', lifecycle: 'REFERENCE' } };
    const source = { contractVersion: 1, enterpriseCode: 'enterprise',
        set: { code: 'gallery', name: 'Gallery', description: 'Featured artwork', businessPurpose: 'EDITORIAL' },
        entries: ['blog', 'news'].map((code, index) => ({ code, mediaCode: code, formatCode: 'original',
            checksum: 'a'.repeat(64), position: index + 1, variantRole: 'Featured' })) };
    const assets = new Map(source.entries.map(entry => [entry.code, {
        code: entry.code, versionId: 1, status: 'READY', active: true, access: 'PUBLIC', mimeType: 'image/png',
        formatCode: 'original', businessPurpose: 'EDITORIAL', checksum: entry.checksum }]));
    const sets = new Map(), entries = new Map();
    const generated = (rows) => ({
        get: async ({ tenant, authData, query }) => {
            assert.equal(tenant, 'a'); assert.equal(authData.entCode, 'enterprise');
            return { code: 'SUC_FIND_00000', result: rows.has(query.code) ? [structuredClone(rows.get(query.code))] : [] };
        },
        save: async ({ tenant, authData, model, options }) => {
            assert.equal(tenant, 'a'); assert.equal(authData.entCode, 'enterprise'); assert.equal(options.insertOnly, true);
            assert.equal(rows.has(model.code), false);
            defaults.resolveDefaultProperty(['accessGroups'], model, ['userGroup']);
            rows.set(model.code, { active: true, ...model });
            return { code: 'SUC_SAVE_00000' };
        }
    });
    let permitted = true;
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.NODICS = { getModels: () => ({ media: { versioned: true, rawSchema: { versionedReadMode: 'CURRENT' } } }) };
    global.UTILS = { createModelName: () => 'media' };
    global.SERVICE = { DefaultMediaLibraryService: library, DefaultMediaSetEntryManagementService: manager,
        DefaultMediaSetService: generated(sets), DefaultMediaSetEntryService: generated(entries),
        DefaultDataReleaseService: { readContributionPayload: async () => structuredClone(source) },
        DefaultMediaService: generated(assets),
        DefaultMediaStoragePolicyService: { getFormatPolicy: code => ({ code }) },
        DefaultMediaLifecycleCoordinationService: { load: async req => library.current(req.mediaCode, req) },
        DefaultSecuredRequestPipelineService: { getGrantedPermissions: () => [], isPermissionGranted: code => permitted && code === 'media.set.manage' }
    };
    try {
        assert.equal((await service.preflightContribution(request)).ready, true);
        const original = assets.get('news');
        assets.delete('news'); await assert.rejects(service.preflightContribution(request)); await assert.rejects(service.installContribution(request));
        for (const change of [{ enterpriseCode: 'other' }, { status: 'FAILED' }, { access: 'PRIVATE' },
            { formatCode: 'thumbnail' }, { checksum: 'b'.repeat(64) }, { active: false }]) {
            assets.set('news', { ...original, ...change });
            await assert.rejects(service.preflightContribution(request)); await assert.rejects(service.installContribution(request));
        }
        assets.set('news', original);
        permitted = false; await assert.rejects(service.installContribution(request)); permitted = true;
        await assert.rejects(service.installContribution({ ...request, tenant: 'other' }));
        assert.equal(sets.size + entries.size, 0);
        await service.installContribution(request); const first = JSON.stringify([...entries]);
        assert.equal(sets.size, 1); assert.equal(entries.size, 2);
        assert.equal((await service.preflightContribution(request)).present, true); await service.installContribution(request);
        assert.equal(JSON.stringify([...entries]), first);
        entries.delete('news'); await service.installContribution(request); assert.equal(JSON.stringify([...entries]), first);
        entries.get('news').variantRole = 'Edited by operator';
        await assert.rejects(service.installContribution(request)); assert.equal(entries.get('news').variantRole, 'Edited by operator');
    } finally { delete global.SERVICE; delete global.NODICS; delete global.UTILS; delete global.CLASSES; }
});
