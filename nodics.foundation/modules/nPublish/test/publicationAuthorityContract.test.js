/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module publish/test/publicationAuthorityContract.test
 * @description Verifies publication route permissions and the authority required to create, approve, activate and reconcile.
 * @layer test
 * @owner publish
 * @override Add project-specific cases in the contributing module’s test suite.
 */
/** Verifies the generic nPublish authority contract remains domain-neutral and non-duplicative. */
const assert = require('assert');
const properties = require('../config/properties');
const schemas = require('../src/schemas/schemas');
const states = require('../src/utils/enums').PublicationState;
assert(schemas.publish.publicationRequest.model);
assert(schemas.publish.publicationAudit.model);
assert.strictEqual(schemas.publish.publicationRequest.isVersionedEnabled, false);
assert.strictEqual(schemas.publish.publicationAudit.isVersionedEnabled, false);
assert.strictEqual(schemas.publish.publicationRequest.router.enabled, true);
for (const schema of [schemas.publish.publicationRequest, schemas.publish.publicationAudit]) {
    assert.strictEqual(schema.backoffice.mutationMode, 'READ_ONLY');
    assert.deepStrictEqual(schema.backoffice.operations, ['search', 'read']);
}
assert(states.definition.includes('STAGED'));
assert(states.definition.includes('ONLINE'));
const transitions = properties.publish.lifecycle.transitions;
const reachable = new Set([...Object.keys(transitions), ...Object.values(transitions).flat()]);
assert.deepStrictEqual(new Set(states.definition), reachable);
assert(transitions.ONLINE.includes('WITHDRAWING'));
assert(transitions.WITHDRAWING.includes('WITHDRAWN'));
assert.strictEqual(schemas.publish.publicationRequest.definition.state.default, 'STAGED');
assert.strictEqual(properties.publish.lifecycle.initialState, undefined);
assert(properties.publish.lifecycle.transitions.APPROVED.includes('ACTIVATING'));
assert(properties.publish.lifecycle.transitions.ACTIVATING.includes('ONLINE'));
assert(properties.publish.lifecycle.transitions.FAILED.includes('VALIDATING'));

const routes = require('../src/router/routers').publish.publicationLifecycle;
const operations = require('../src/router/routers').publish.publicationOperations;
assert.deepStrictEqual(routes.create.authTokenTypes, ['access']);
assert.deepStrictEqual(routes.retry.authTokenTypes, ['access']);
const controller = require('../src/controller/defaultPublicationLifecycleController');
for (const name of ['approve', 'reject', 'activate']) {
    assert.equal(routes[name], undefined);
    assert.equal(controller[name], undefined);
}
assert.deepStrictEqual(operations.diagnostics.authTokenTypes, ['access']);
assert.strictEqual(operations.reconcile.permission, 'publish.operations.reconcile');
assert.strictEqual(operations.recover.permission, 'publish.operations.recover');
assert.strictEqual(
    properties.publish.providers.versionProvider,
    null,
    'nPublish must not embed a storage provider',
);
assert.deepStrictEqual(
    properties.publish.providers.domainAdapters,
    {},
    'business adapters must be contributed by owning modules',
);
let source = require('fs').readFileSync(require('path').join(__dirname, '../src/schemas/schemas.js'), 'utf8');
assert(!/cms|wcms|catalog/i.test(source), 'generic publication schemas must not embed a business domain');

const authoringPolicy = require('../../nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService');
global.CLASSES = {
    NodicsError: class extends Error {
        constructor(code, message) {
            super(message);
            this.code = code;
        }
    },
};
global.CONFIG = { get: () => ({ publication: 'STAGED' }) };
global.NODICS = { getModule: () => ({ rawSchema: schemas.publish }) };
for (const name of ['publicationRequest', 'publicationAudit']) {
    for (const operation of ['create', 'update', 'delete']) {
        assert.throws(
            () => authoringPolicy.assertMutationAllowed('publish', name, operation),
            /generic operation|read-only/,
        );
    }
}
console.log('nPublish authority contract validated');
