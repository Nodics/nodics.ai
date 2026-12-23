/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nTooling/test/projectRemoteModuleReview
 * @description Guards read-only target discovery, exact placement and intentional omissions.
 * @owner nTooling
 * @layer test
 * @override Exercise additional deployment shapes without introducing a grant catalogue.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const review = require('../src/service/project/defaultProjectRemoteModuleReviewService');
const command = require('../src/service/command/defaultProjectCommandService');

/** Builds an independent deployment with two publication roles and an intentionally omitted registry request.
 * @returns {Object} Caller selection, private properties and isolated topology.
 */
function fixture() {
    const selection = { server: 'jobs', environment: 'qa' };
    const identity = { projectCode: 'shop', remoteModules: ['orders', 'identity'] };
    const properties = {
        runtimeIdentity: identity, profileModuleName: 'identity',
        backofficeRegistration: { enabled: true, moduleName: 'registry', secret: 'private' }
    };
    const peer = (serverCode, modules, publication) => ({
        projectCode: 'shop', environmentCode: 'qa', serverCode, nodeCode: null,
        modules, remoteModules: [], runtimeRole: { publication }, remoteModuleGrants: []
    });
    const topology = [
        { ...peer('jobs', ['tasks'], 'OPERATIONAL'), remoteModuleGrants: identity.remoteModules.slice() },
        peer('control', ['identity', 'registry'], 'OPERATIONAL'),
        peer('draft', ['orders'], 'STAGED'),
        peer('deliver', ['orders'], 'ONLINE'),
        { ...peer('proxy', ['orders'], 'STAGED'), remoteModules: ['orders'] },
        { ...peer('foreign', ['orders'], 'STAGED'), projectCode: 'other' },
        { ...peer('foreign', ['orders'], 'STAGED'), environmentCode: 'other' }
    ];
    return { selection, properties, topology };
}

test('keeps explicit order and all owner placements, excluding foreign and remote-only sources', () => {
    const f = fixture();
    f.topology[0].remoteModuleGrants.reverse();
    const original = structuredClone(f);
    const result = review.describe(f.selection, f.properties, f.topology, []);
    assert.deepEqual(result.declared.map(row => row.moduleName), ['orders', 'identity']);
    assert.deepEqual(result.declared[0].owners, [
        { server: 'draft', publication: 'STAGED' }, { server: 'deliver', publication: 'ONLINE' }
    ]);
    assert.deepEqual(result.declared[0].sources, ['integration']);
    assert.deepEqual(result.declared[1].sources, ['profileModuleName']);
    assert.deepEqual(result.unrequested.map(row => row.moduleName), ['registry']);
    assert.equal(JSON.stringify(result).includes('private'), false);
    assert.deepEqual(f, original);
});

test('respects disabled registration, local ownership and a deliberately withheld target', () => {
    const { selection, properties, topology } = fixture();
    properties.backofficeRegistration.enabled = false;
    topology[0].modules.push('identity');
    properties.runtimeIdentity.remoteModules = [];
    topology[0].remoteModuleGrants = [];
    assert.deepEqual(review.describe(selection, properties, topology, []), {
        server: 'jobs', declared: [], unrequested: []
    });
    topology[0].remoteModules.push('identity');
    const row = review.describe(selection, properties, topology, []);
    assert.deepEqual(row.declared, []);
    assert.deepEqual(row.unrequested.map(item => item.moduleName), ['identity']);
});

test('groups available actions without granting a callback or copying private adapter options', () => {
    const { selection, properties, topology } = fixture();
    const remote = { targetAuthority: { publication: 'STAGED' }, token: 'secret-value' };
    const actions = [
        { moduleName: 'tasks', operation: 'local' },
        { moduleName: 'identity', operation: 'check', remote: { targetAuthority: { publication: 'OPERATIONAL' } } },
        { moduleName: 'reviews', operation: 'approve', remote },
        { moduleName: 'reviews', operation: 'reject', callbackTarget: remote }
    ];
    const result = review.describe(selection, properties, topology, actions);
    assert.deepEqual(result.declared[1].sources, ['profileModuleName', 'workflow']);
    assert.deepEqual(result.unrequested.map(row => row.moduleName), ['registry', 'reviews']);
    assert.deepEqual(result.unrequested[1].actions, [
        { operation: 'approve', publication: 'STAGED' }, { operation: 'reject', publication: 'STAGED' }
    ]);
    assert.deepEqual(result.unrequested[1].owners, []);
    assert.equal(JSON.stringify(result).includes('secret-value'), false);
    assert.deepEqual(properties.runtimeIdentity.remoteModules, ['orders', 'identity']);
});

test('keeps node choices separate and refuses missing, conflicting or repeated scopes', () => {
    const { selection, properties, topology } = fixture();
    const node = { ...topology[0], nodeCode: 'second', remoteModuleGrants: ['identity'] };
    selection.node = node.nodeCode;
    const inspect = () => review.describe(selection, properties, topology, []);
    assert.throws(inspect, /disagree/);
    topology.push(node);
    assert.throws(inspect, /disagree/);
    properties.runtimeIdentity.remoteModules = ['identity'];
    assert.equal(inspect().node, 'second');
    node.remoteModuleGrants.push('identity');
    properties.runtimeIdentity.remoteModules.push('identity');
    assert.throws(inspect, /disagree/);
});

test('uses the deployment name constraint and rejects malformed action metadata', () => {
    const { selection, properties, topology } = fixture();
    properties.authSecurity = { internalToken: { moduleNamePattern: '^[a-z]+$' } };
    properties.profileModuleName = 'invalid/name';
    assert.throws(() => review.describe(selection, properties, topology, []), /Invalid remote module/);
    properties.profileModuleName = 'identity';
    const malformed = { moduleName: 'orders', remote: { targetAuthority: { publication: 'STAGED' } } };
    assert.throws(() => review.describe(selection, properties, topology, [malformed]), /Incomplete Workflow/);
});

test('validation requires an explicit environment for optional discovery', async () => {
    await assert.rejects(command.run.call({
        validateProject() {}, resolveProjectCode: () => 'shop'
    }, { command: { operation: 'validate' }, args: ['--remote-modules'] }), /requires --environment/);
    assert.throws(() => review.review('/unused', '../escape'), /valid environment/);
});
