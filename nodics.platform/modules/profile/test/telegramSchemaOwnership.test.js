/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
/**
 * @module profile/test/telegramSchemaOwnership
 * @description Verifies inert identity-schema ownership and layered credential selection independently of
 *   host roles.
 * @layer test
 * @owner profile
 * @override Extend the profile test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const bindings = require('../../../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const schemaOwner = require('../../../../nodics.foundation/modules/nSystem/src/service/config/defaultRuntimeConfigurationSchemaService');
const externalIdentity = require('../src/service/identity/defaultExternalIdentityService');
const { runtimeConfigurationSchemas: defaults, profileExternalIdentity } = require('../config/properties');

test.beforeEach(t => {
    const before = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, _: global._ };
    t.after(() => Object.assign(global, before));
    global._ = require('lodash');
    global.SERVICE = { DefaultExternalIdentityService: externalIdentity };
});

test('Profile schema discovery preserves credential admission without role projection', async () => {
    assert.equal(Object.hasOwn(defaults, 'runtimeRoleProfiles'), false);
    for (const role of ['PLATFORM', 'WCMS_STAGED', 'RELOCATED_HOST']) {
        const schemas = bindings.resolve(defaults, {}, {});
        const schema = schemas.telegramExternalIdentity;
        assert.equal(schema.ownerModule, 'profile');
        assert.equal(schema.updatePermission, 'runtime.config.request.create');
        assert.equal(schema.fields[0].sensitive, true);
        assert.equal(schema.fields[0].credentialReference, undefined);
        assert.equal(schema.fields[0].credentialReferenceResolver, 'DefaultExternalIdentityService');
        const effective = { runtimeRole: { code: role }, runtimeConfigurationSchemas: schemas, profileExternalIdentity };
        global.CONFIG = { get: key => effective[key] };
        const status = await schemaOwner.getEffectiveConfiguration({ schemaCode: 'telegramExternalIdentity' });
        assert.equal(status.data.status, 'UNCONFIGURED');
        assert.equal(status.data.secretPersistence.ready, false);
        assert.deepEqual(status.data.values.botToken.sourcePath, ['credentials', 'telegram.bot.identity', 'value']);
        assert.equal(effective.credentials, undefined);
    }
});

test('an intentional credential override inherits sensitive-field validation', async () => {
    const schemas = bindings.merge(defaults, { telegramExternalIdentity: { fields: [{ credentialReference: 'customer.identity.bot' }] } });
    const schema = await schemaOwner.resolveSchemaCredentials('telegramExternalIdentity', schemas.telegramExternalIdentity, 'default');
    const [field] = schema.fields;
    assert.equal(field.code, 'botToken');
    assert.equal(field.required, true);
    assert.equal(field.sensitive, true);
    assert.equal(field.pattern, defaults.telegramExternalIdentity.fields[0].pattern);
    assert.deepEqual(schemaOwner.resolveFieldPath(field), ['credentials', 'customer.identity.bot', 'value']);
    assert.equal(defaults.telegramExternalIdentity.fields[0].credentialReference, undefined);
    assert.equal(defaults.telegramExternalIdentity.fields[0].defaultCredentialReference, 'telegram.bot.identity');
});
