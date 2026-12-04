/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module localizationCore/test/localizationSuggestionAdmission
 * @description Verifies exact tenant exposure and ICU parameter admission through translation memory and machine suggestions.
 * @layer test
 * @owner localizationCore
 * @override Preserve optional provider selection, actor scope, source parameters and non-publishing suggestions.
 */
'use strict';
const { test } = require('node:test');
const generated = require('../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const assert = require('node:assert/strict');
const memory = require('../src/service/defaultLocalizationTranslationMemoryPortService');
const machine = require('../src/service/defaultLocalizationMachineTranslationService');
const operations = require('../src/service/defaultLocalizationOperationsService');
const validation = require('../src/service/defaultLocalizationMessageValidationService');
const defaults = require('../config/properties').localization.authority;

/** Installs scoped synthetic owner readers, with optional controls for their documented replies. */
function fixture(t) {
    const tenant = 'retail';
    const request = { tenant, authData: { tenant }, namespaces: ['app'], locales: ['fr'], sourceMessage: 'Welcome {name}',
        targetLocale: 'fr', namespace: 'app', key: 'welcome', parameters: ['name'] };
    const authority = { ...defaults, allowedExposures: ['PUBLIC', 'INTERNAL'] };
    const key = { code: 'original-key', tenant, namespace: 'app', key: 'welcome', defaultMessage: request.sourceMessage, exposure: 'PUBLIC', ownerModule: 'app' };
    const value = { code: 'original-value', tenant, namespace: 'app', key: 'welcome', locale: 'fr', state: 'APPROVED', scopeType: 'TENANT',
        scopeCode: tenant, revision: 8, message: 'Bonjour {name}' };
    const counts = { keyReads: 0, valueReads: 0, provider: 0 };
    const old = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, UTILS: global.UTILS };
    global.UTILS = generated;
    t.after(() => { for (const [key, value] of Object.entries(old)) { if (value === undefined) delete global[key]; else global[key] = value; } });
    global.CONFIG = { get(name, scope) { assert.equal(name, 'localization'); assert.equal(scope, tenant); return { authority }; } };
    global.SERVICE = {
        DefaultLocalizationTranslationMemoryPortService: memory, DefaultLocalizationMessageValidationService: validation,
        DefaultLocalizationKeyService: { async get(input) { counts.keyReads++; assert.equal(input.tenant, tenant); assert.equal(input.options.skipItemCache, true); return { code: 'SUC_FIND_00000', result: [key] }; } },
        DefaultLocalizationValueService: { async get(input) { counts.valueReads++; assert.equal(input.tenant, tenant); assert.equal(input.options.skipItemCache, true); return { code: 'SUC_FIND_00000', result: [value] }; } },
        DefaultLocalizationReleaseManagementService: { repository: () => ({ listKeys: async () => [key], listValues: async () => [value] }) },
        SampleMachine: { async suggest() { counts.provider++; return { message: 'Salut {name}', provider: 'sample', confidence: 0.8 }; } },
    };
    return { request, authority, key, value, counts };
}

test('an existing approved translation respects the current tenant exposure in both suggestion and secured memory', async t => {
    const { request, authority, key, counts } = fixture(t);
    assert.equal((await machine.suggest(request)).source, 'MEMORY');
    assert.equal((await operations.memory(request)).entries.length, 1);
    const reads = counts.valueReads;
    for (const exposure of ['AUTHENTICATED', 'UNDECLARED', 'INTERNAL']) {
        key.exposure = exposure;
        assert.equal(await memory.find(request), undefined);
        assert.deepEqual(await operations.memory(request), { enabled: true, entries: [] });
    }
    assert.equal(counts.valueReads, reads);
    authority.allowedExposures = ['AUTHENTICATED'];
    key.exposure = 'AUTHENTICATED';
    assert.equal((await machine.suggest(request)).source, 'MEMORY');
    assert.equal((await operations.memory(request)).entries.length, 1);
    authority.allowedExposures = [];
    const queries = counts.keyReads;
    assert.equal(await memory.find(request), undefined);
    assert.equal(counts.keyReads, queries);
    assert.deepEqual(await operations.memory(request), { enabled: true, entries: [] });
});

test('memory and machine suggestions must honor exact ICU placeholders; invalid memory never initiates a provider call', async t => {
    const { request, authority, value, counts } = fixture(t);
    authority.machineTranslationEnabled = true;
    authority.machineTranslationProviderService = 'SampleMachine';
    value.message = 'Bonjour {someoneElse}';
    await assert.rejects(machine.suggest(request), { code: 'ERR_LOC_00001' });
    assert.equal(counts.provider, 0);
    value.message = 'Bonjour {name}';
    assert.deepEqual(await machine.suggest(request), { message: value.message, source: 'MEMORY', confidence: 1, publishable: false });
    authority.translationMemoryEnabled = false;
    assert.equal((await machine.suggest(request)).publishable, false);
    SERVICE.SampleMachine.suggest = async () => null;
    await assert.rejects(machine.suggest(request), { code: 'ERR_LOC_00001' });
});

test('uncertain memory evidence never triggers paid provider dispatch and in-flight withdrawal is effective', async t => {
    const { request, authority, key, value, counts } = fixture(t);
    authority.machineTranslationEnabled = true;
    authority.machineTranslationProviderService = 'SampleMachine';
    for (const reply of [{ code: 'SUC_SAVE_00000', result: [] }, { code: 'SUC_FIND_00000', failed: true, result: [key] },
        { code: 'SUC_FIND_00000', count: 1, result: [] }]) {
        SERVICE.DefaultLocalizationKeyService.get = async () => reply;
        await assert.rejects(machine.suggest(request), { code: 'ERR_LOC_00007' });
    }
    assert.equal(counts.provider, 0);
    await assert.rejects(machine.suggest({ ...request, authData: { tenant: 'other' } }), { code: 'ERR_LOC_00002' });
    SERVICE.DefaultLocalizationKeyService.get = async () => ({ code: 'SUC_FIND_00000', result: [key] });
    SERVICE.DefaultLocalizationValueService.get = async () => {
        authority.allowedExposures = [];
        return { code: 'SUC_FIND_00000', result: [value] };
    };
    assert.equal(await memory.find(request), undefined);
    SERVICE.SampleMachine.suggest = async () => {
        authority.machineTranslationEnabled = false;
        return { message: 'Bonjour {name}', provider: 'sample' };
    };
    await assert.rejects(machine.suggest(request), { code: 'ERR_LOC_00007' });
});
