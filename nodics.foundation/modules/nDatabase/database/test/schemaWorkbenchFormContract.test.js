/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module database/test/schemaApiFormContract
 * @description Protects effective-schema business forms and later-layer customization.
 * @layer test
 * @owner database
 * @override Exercise project-specific behavior in the contributing module’s tests and retain the database owner checks.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const service = require('../src/service/schema/defaultSchemaUtilityService');
const defaults = require('../config/properties').schemaApi;

global.CONFIG = { get: name => name === 'schemaApi' ? defaults : undefined };
const effective = Object.assign({}, service, {
    buildFields: (_moduleName, schema) => Object.entries(schema.definition).map(([name, field]) => ({ name, ...field })),
});

test('project fields are appended, deleted fields disappear, and required fields cannot be hidden', () => {
    const schema = { definition: { name: { required: true }, customerNumber: {}, generated: { readOnly: true } } };
    const form = effective.buildForm('example', schema, { form: {
        hiddenFields: ['name'], sections: { basic: { label: 'Business details', fields: ['name', 'removedField'] } },
    } });
    assert.deepEqual(form.sections, [
        { id: 'basic', label: 'Business details', fields: ['name'] },
        { id: 'additional', label: 'Additional details', fields: ['customerNumber'] },
    ]);
    assert.deepEqual(form.hiddenFields, []);
    assert.equal(form.copy.reviewLabel, 'Review');
});

test('only an existing CREATE aggregate may manage required input fields', () => {
    global.NODICS = { getRouters: () => ({}) };
    const schema = { definition: { tenant: { required: true } } };
    const config = { form: { createOperation: 'setup', managedCreateFields: ['tenant'] } };
    assert.deepEqual(effective.buildForm('example', schema, config).managedCreateFields, []);
    config.aggregateOperations = { setup: { controller: 'Owner', operation: 'setup', purpose: 'CREATE' } };
    const form = effective.buildForm('example', schema, config);
    assert.equal(form.createOperation, 'setup');
    assert.deepEqual(form.managedCreateFields, ['tenant']);
    assert.equal(JSON.stringify(form).includes('Owner'), false);
});

test('completion links cannot escape Axis and project copy can override defaults', () => {
    const schema = { definition: { name: {} } };
    const config = { form: { reviewLabel: 'Check details', completionAction: { label: 'Next', path: '//external.example' } } };
    const form = effective.buildForm('example', schema, config);
    assert.equal(form.completionAction, undefined);
    assert.equal(form.copy.reviewLabel, 'Check details');
});

test('the effective form retains an explicit replacement while schema copy can override the selected labels', t => {
    const bindings = require('../../../nConfig/src/service/defaultConfigurationBindingService');
    const selected = bindings.resolve({ form: { $config: 'replace', value: { reviewLabel: 'Confirm' } } }, defaults, {});
    const settings = bindings.merge(defaults, selected);
    t.mock.method(global.CONFIG, 'get', () => settings);
    const schema = { definition: { name: {} } };
    const descriptor = effective.buildForm('example', schema, { form: { reviewLabel: 'Check' } });
    assert.deepEqual(descriptor.copy, { reviewLabel: 'Check' });
    assert.equal(descriptor.sections[0].label, defaults.form.detailsLabel);
});

test('form copy composes ordinary project deltas while an explicit empty replacement stays empty', t => {
    const bindings = require('../../../nConfig/src/service/defaultConfigurationBindingService');
    const schema = { definition: { name: {} } };
    let policy;
    t.mock.method(global.CONFIG, 'get', () => policy);
    const read = () => effective.buildForm('example', schema, {});
    const overlay = { form: { reviewLabel: 'Confirm', createLabel: 'Create item' } };
    policy = bindings.merge(defaults, bindings.resolve(overlay, defaults));
    const inherited = read();
    assert.deepEqual(inherited.copy, { ...defaults.form, ...overlay.form });
    const replacement = { form: { $config: 'replace', value: {} } };
    policy = bindings.merge(defaults, bindings.resolve(replacement, defaults));
    const empty = read();
    assert.deepEqual(empty.copy, {});
    assert.equal(empty.sections[0].label, defaults.form.detailsLabel);
});
