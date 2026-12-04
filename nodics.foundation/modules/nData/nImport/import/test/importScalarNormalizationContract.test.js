/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/importScalarNormalizationContract
 * @description Verifies finalized import payloads are normalized against the
 * effective schema before generated persistence receives them.
 * @layer test
 * @owner import
 * @override Later import format modules may add richer parsing while preserving
 * schema-aware scalar normalization before persistence.
 */

const assert = require('assert');

const service = require('../src/service/process/model/defaultModelImportProcessService');

const header = {
    rawSchema: {
        definition: {
            validatedAt: { type: 'date' },
            version: { type: 'int' },
            enabled: { type: 'bool' },
            ratio: { type: 'number' },
            name: { type: 'string' }
        }
    }
};

const [model] = service.normalizeModelsForSchema(header, [{
    validatedAt: '2026-08-11T00:00:00.000Z',
    version: '0',
    enabled: 'true',
    ratio: '1.5',
    name: 'Nexus'
}]);

assert(model.validatedAt instanceof Date);
assert.strictEqual(model.validatedAt.toISOString(), '2026-08-11T00:00:00.000Z');
assert.strictEqual(model.version, 0);
const [nonzeroVersion] = service.normalizeModelsForSchema(header, [{ version: '3' }]);
assert.strictEqual(nonzeroVersion.version, 3, 'Scalar normalization preserves business versions rather than incrementing them');
assert.strictEqual(model.enabled, true);
assert.strictEqual(model.ratio, 1.5);
for (const invalid of ['12-units', '1.5', '9007199254740993', 'Infinity', false, 3.5, NaN])
    assert.throws(() => service.normalizeModelsForSchema(header, [{ version: invalid }]), /safe integer/);
for (const invalid of ['1e999', '2-parts', 'Infinity', Infinity, '', {}])
    assert.throws(() => service.normalizeModelsForSchema(header, [{ ratio: invalid }]), /finite number/);
assert.deepEqual(service.normalizeModelsForSchema(header, [{ version: ' +12.0 ', ratio: '-.25e2' }, { version: null }]),
    [{ version: 12, ratio: -25 }, { version: null }]);
assert.strictEqual(model.name, 'Nexus');

global.NODICS = {
    getModule: function () {
        return {};
    },
    getModules: function () {
        return {
            catalog: { rawSchema: {} },
            promotion: {
                rawSchema: {
                    promotion: {
                        definition: {
                            validFrom: { type: 'date' },
                            revision: { type: 'int' }
                        }
                    }
                }
            }
        };
    }
};

const resolvedSchema = service.resolveRawSchema('composedPromotionHeader', 'promotion');
assert(resolvedSchema, 'schema fallback should resolve active-module raw schema');
const [resolvedModel] = service.normalizeModelsForSchema({ rawSchema: resolvedSchema }, [{
    validFrom: '2026-01-01T00:00:00.000Z',
    revision: '0'
}]);
assert(resolvedModel.validFrom instanceof Date);
assert.strictEqual(resolvedModel.validFrom.toISOString(), '2026-01-01T00:00:00.000Z');
assert.strictEqual(resolvedModel.revision, 0);

const firstOwner = { rawSchema: { promotion: resolvedSchema } };
const secondOwner = { rawSchema: { promotion: { definition: {} } } };
global.NODICS = { getModule: name => name === 'first' ? firstOwner : undefined,
    getModules: () => ({ first: firstOwner, alias: firstOwner, second: secondOwner }) };
global.CLASSES = { DataImportError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
assert.equal(service.resolveRawSchema('first', 'promotion'), resolvedSchema);
assert.throws(() => service.resolveRawSchema('header', 'promotion'), { code: 'ERR_IMP_00003' });
NODICS.isModuleActive = name => name !== 'second';
assert.equal(service.resolveRawSchema('header', 'promotion'), resolvedSchema);
assert.equal(service.resolveSchemaModuleName('header', 'promotion'), 'first');
assert.equal(service.resolveRawSchema('header', 'toString'), undefined);

console.log('Import scalar normalization contract validated');

// Finalized JSON holds retain the persisted target type, including protected null and absent expiration.
const reservation = { definition: { expiresAt: { type: ['date', 'null'] } } };
const stamp = '2026-09-01T10:20:00.000Z';
const [ordinary, auction, external] = service.normalizeModelsForSchema({ rawSchema: reservation }, [
    { expiresAt: stamp }, { expiresAt: null }, {},
]);
assert.deepEqual(ordinary.expiresAt, new Date(stamp));
assert.equal(auction.expiresAt, null);
assert.equal(Object.hasOwn(external, 'expiresAt'), false);
assert.deepEqual(service.normalizeScalarValue(['null', 'date'], stamp), new Date(stamp));
assert.equal(service.normalizeScalarValue(['date', 'string'], stamp), stamp);
assert.equal(service.normalizeScalarValue(['date', 'null'], 'invalid'), 'invalid');
