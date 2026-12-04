/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/test/MediaRetainedStorageContract
 * @description Exercises real temporary-file exclusive retention and registry fail-closed provider dispatch.
 * @layer test
 * @owner media
 * @override Extend the media test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const local = require('../src/service/storage/provider/defaultLocalMediaStorageProviderService');
const registry = require('../src/service/storage/defaultMediaStorageProviderRegistryService');
const keyService = require('../src/service/storage/defaultMediaStorageKeyService');

test('local provider retains create-only bytes; ordinary overwrite, copy and delete reject reserved placements', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-media-retained-'));
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.SERVICE = { DefaultMediaStorageKeyService: { ...keyService, uuid: () => 'fixed-test-id' } };
    const provider = { ...local, resolveBasePath: () => root,
        resolveLocation(request) {
            const storageKey = request.storageKey || request.schemaName + '/' + request.mediaCode + '.png';
            return { providerCode: 'local', storageKey, internalAbsolutePath: path.join(root, storageKey) };
        } };
    try {
        const buffer = Buffer.from('retained bytes');
        const descriptor = await provider.storeRetained({ buffer, storageKey: 'untrusted', trustedStorageKey: true });
        assert.equal(descriptor.storageKey, 'mediaPublicationRetention/fixed-test-id.png');
        assert.deepEqual(await provider.read({ ...descriptor, maximumBytes: 100 }), buffer);
        await assert.rejects(provider.storeRetained({ buffer: Buffer.from('replacement') }), error => error.code === 'EEXIST');
        await assert.rejects(provider.store({ ...descriptor, buffer: Buffer.from('replacement') }), /cannot be mutated/);
        await assert.rejects(provider.remove(descriptor), /cannot be mutated/);
        await assert.rejects(provider.transfer({ ...descriptor, sourceStorageKey: descriptor.storageKey }), /cannot be mutated/);
        assert.deepEqual(await provider.read({ ...descriptor, maximumBytes: 100 }), buffer);
        const custom = { ...provider, resolveLocation: () => ({ providerCode: 'local', storageKey: 'unsafe.png', internalAbsolutePath: path.join(root, 'unsafe.png') }) };
        await assert.rejects(custom.storeRetained({ buffer }), /isolation/);
    } finally { await fs.rm(root, { recursive: true, force: true }); }
});

test('registry uses qualified retained method and never falls back to mutable provider store', async () => {
    let called = false;
    const base = { ...registry, resolveProvider: () => ({ code: 'local', policy: { provider: {}, storage: {} }, service: { store() { called = true; } } }) };
    assert.throws(() => base.storeRetained({}), /does not support/);
    assert.equal(called, false);
    const custom = { ...base, resolveProvider: () => ({ code: 'partner', policy: { provider: {}, storage: {} },
        service: { storeRetained: async request => ({ providerCode: request.providerCode, retained: true }) } }) };
    assert.deepEqual(await custom.storeRetained({}), { providerCode: 'partner', retained: true });
});

test('a failed exclusive retained write closes its file, removes its partial placement and permits retry', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'nodics-media-partial-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.SERVICE = { DefaultMediaStorageKeyService: { ...keyService, uuid: () => 'item' } };
    const fileName = path.join(root, 'mediaPublicationRetention', 'item');
    const provider = { ...local, resolveLocation: () => ({
        providerCode: 'local', storageKey: 'mediaPublicationRetention/item', internalAbsolutePath: fileName
    }) };
    const realOpen = fs.open.bind(fs);
    const injected = t.mock.method(fs, 'open', async (...input) => {
        const handle = await realOpen(...input);
        if (input[1] === 'wx') {
            const write = handle.writeFile.bind(handle);
            handle.writeFile = async () => { await write(Buffer.from('partial')); throw new Error('controlled write failure'); };
        }
        return handle;
    });
    await assert.rejects(provider.storeRetained({ buffer: Buffer.from('source') }), /controlled write failure/);
    await assert.rejects(fs.stat(fileName), { code: 'ENOENT' });
    injected.mock.restore();
    const result = await provider.storeRetained({ buffer: Buffer.from('complete') });
    assert.equal(result.sizeBytes, 8);
    assert.deepEqual(await fs.readFile(fileName), Buffer.from('complete'));
    await assert.rejects(provider.storeRetained({ buffer: Buffer.from('different') }), { code: 'EEXIST' });
    assert.deepEqual(await fs.readFile(fileName), Buffer.from('complete'));
});

test('cross-provider reads keep tenant and caller, and invalid source bytes never reach target storage', async () => {
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    const authData = { tenant: 'dedicated' };
    const input = { tenant: 'dedicated', authData, sourceProviderCode: 'source', targetProviderCode: 'target',
        sourceStorageKey: 'stored', maximumBytes: 4 };
    let body = Buffer.from('four'), reads = 0, writes = 0;
    const adapters = {
        source: { read: async request => {
            reads++;
            assert.equal(request.tenant, 'dedicated');
            assert.equal(request.authData, authData);
            assert.equal(request.maximumBytes, 4);
            return body;
        } },
        target: { store: async request => { writes++; assert.equal(request.tenant, 'dedicated'); return request.buffer; } }
    };
    const subject = { ...registry, resolveProvider: request => {
        assert.equal(request.tenant, 'dedicated');
        return { code: request.providerCode, policy: { provider: {}, storage: {} }, service: adapters[request.providerCode] };
    } };
    assert.deepEqual(await subject.transfer(input), body);
    for (const invalid of [undefined, 0, -1, 1.5, '4']) {
        await assert.rejects(subject.transfer({ ...input, maximumBytes: invalid }), { code: 'ERR_MED_00012' });
    }
    assert.equal(reads, 1);
    for (const invalid of [Buffer.alloc(5), 'word', undefined]) {
        body = invalid;
        await assert.rejects(subject.transfer(input), { code: 'ERR_MED_00012' });
    }
    body = Buffer.from('late');
    await assert.rejects(subject.transfer({ ...input, buffer: Buffer.from('four') }), { code: 'ERR_MED_00012' });
    assert.equal(writes, 1);
});
