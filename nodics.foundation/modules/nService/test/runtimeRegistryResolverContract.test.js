/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module nService/test/RuntimeRegistryResolverContract
 * @description Covers the case “local snapshot preserves a reviewed owner and an empty refresh retires its lease”.
 * @layer test
 * @owner nService
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('assert');
const resolver = require('../src/service/module/defaultRuntimeRegistryResolverService');

let selected = resolver.resolveFromOwners({
    moduleName: 'system',
    connectionName: 'wcmsStaged',
    targetAuthority: {
        server: 'wcmsStagedServer',
        publication: 'STAGED'
    }
}, [
    { moduleName: 'system', instanceId: 'process-1', environment: 'kickoffLocal', server: 'processServer',
        runtimeRole: { code: 'PROCESS', publication: 'OPERATIONAL' }, endpoint: 'http://localhost:4330/nodics/system',
        clientCallable: true, state: 'UP', lastSeenAt: '2026-08-24T13:43:28.000Z' },
    { moduleName: 'system', instanceId: 'wcms-staged-1', environment: 'kickoffLocal', server: 'wcmsStagedServer',
        runtimeRole: { code: 'WCMS_STAGED', publication: 'STAGED' }, endpoint: 'http://localhost:4312/nodics/system',
        clientCallable: true, state: 'UP', lastSeenAt: '2026-08-24T13:43:20.000Z' }
]);

assert.strictEqual(selected.instanceId, 'wcms-staged-1');
assert.strictEqual(selected.server, 'wcmsStagedServer');
assert.strictEqual(selected.endpoint, 'http://localhost:4312/nodics/system');

console.log('Runtime registry resolver contract validated');

const hostedOwner = { moduleName: 'wallet', endpoint: 'http://localhost:4350/wallet',
    runtimeRole: { code: 'COMMERCE', publication: 'OPERATIONAL' } };
for(const targetAuthority of ['LOYALTY',{code:'LOYALTY'},{runtimeRole:{publication:'ONLINE'}},{server:'one'},{publication:'ONLINE',unknown:true},null]) {
    assert.throws(()=>resolver.resolveFromOwners({moduleName:'wallet',targetAuthority},[]),/authority/);
}
assert.equal(resolver.ownerMatches({moduleName:'wallet',targetAuthority:{publication:'STAGED'}},hostedOwner),false);

assert.throws(()=>resolver.resolveFromOwners({moduleName:'wallet'},[
    {...hostedOwner,server:'one'}, {...hostedOwner,server:'two'}]),/Ambiguous/);
assert.ok(resolver.resolveFromOwners({moduleName:'wallet'},[
    {...hostedOwner,server:'one',instanceId:'replica1'}, {...hostedOwner,server:'one',instanceId:'replica2'}]));
assert.throws(()=>resolver.resolveFromOwners({moduleName:'wallet'},[
    {...hostedOwner,server:'one',runtimeRole:{code:'AUTHOR',publication:'STAGED'}},
    {...hostedOwner,server:'two',runtimeRole:{code:'DELIVERY',publication:'ONLINE'}}]),/publication context/);


const previousNodics = global.NODICS;
try {
    global.NODICS = {getRawModule: name => name === 'system' ? {metaData:require('../../nSystem/package.json')} : undefined};
    const local = server => ({moduleName:'system',server,environment:'local',projectCode:'p',
        runtimeRole:{publication:'OPERATIONAL'},endpoint:'http://localhost:4400/system',clientCallable:true});
    assert.throws(()=>resolver.resolveFromOwners({moduleName:'system'},[local('one'),local('two')]),/explicit logical server/);
    assert.equal(resolver.resolveFromOwners({moduleName:'system',targetAuthority:{server:'two',publication:'OPERATIONAL'}},[local('one'),local('two')]).server,'two');
    const agent=require('../src/service/module/defaultModuleRegistrationAgentService');
    const functional={moduleName:'wallet',ownershipScope:'runtimeLocal',runtime:{ownership:'runtimeLocal'}};
    const coordinates={projectCode:'p',environment:'local',server:'one',runtimeRole:{publication:'ONLINE'}};
    assert.equal(agent.getModuleOwnershipKey(coordinates,functional),agent.getModuleOwnershipKey({...coordinates,server:'two'},functional));
} finally {global.NODICS=previousNodics;}

// A named client keeps its preference when multiple published nodes satisfy the same owner.
const { getModuleClientTarget } = require('../src/utils/utils');
const typed = { publication: 'OPERATIONAL' };
const nodes = [
    { ...hostedOwner, server: 'one', instanceId: 'first', connectionName: 'wallet', lastSeenAt: '2026-08-24T13:00:00Z' },
    { ...hostedOwner, server: 'one', instanceId: 'latest', connectionName: 'preferred', lastSeenAt: '2026-08-24T13:05:00Z' }
];
for (const [settings, expected] of [[{}, 'first'], [{ connectionName: 'wallet' }, 'first'], [{ connectionName: 'preferred' }, 'latest']]) {
    const client = getModuleClientTarget('wallet', settings);
    assert.strictEqual(resolver.resolveFromOwners({ ...client, targetAuthority: typed }, nodes).instanceId, expected);
}
assert.strictEqual(resolver.resolveFromOwners({ moduleName: 'wallet', targetAuthority: typed }, nodes).instanceId, 'latest');
for (const value of ['', ' ', null, undefined, true, 1, {}]) {
    assert.strictEqual(getModuleClientTarget('wallet', { connectionName: value }), undefined);
}

const { test } = require('node:test');
test('local snapshot preserves a reviewed owner and an empty refresh retires its lease', async () => {
    const service = Object.create(resolver);
    service._owners = [];
    const original = { ...hostedOwner, instanceId: 'replica', connectionName: 'preferred',
        runtimeRole: { publication: 'OPERATIONAL' }, authorityClaims: [{ authorityKey: 'owner.original' }] };
    const saved = service.registerOwner(original);
    const snapshots = [original, saved, service.getOwners()[0], service.getSnapshot().owners[0]];
    for (const copy of snapshots) {
        copy.runtimeRole.publication = 'STAGED';
        copy.authorityClaims[0].authorityKey = 'changed';
    }
    assert.equal(service.getSnapshot().owners[0].runtimeRole.publication, 'OPERATIONAL');
    assert.equal(service.getOwners()[0].authorityClaims[0].authorityKey, 'owner.original');
    assert.notEqual(service.getOwnerKey({ ...saved, projectCode: 'a' }), service.getOwnerKey({ ...saved, projectCode: 'b' }));
    for (const expiresAt of [NaN, Infinity, 'unconfirmed']) {
        assert.equal(service.resolveFromOwners({ moduleName: 'wallet' }, [{ ...saved, expiresAt }]), undefined);
    }
    assert.equal(service.resolveFromOwners({ moduleName: 'wallet', connectionName: 'other' }, [{ ...saved, connectionName: undefined }]), undefined);
    const previous = global.SERVICE;
    try {
        global.SERVICE = {};
        assert.ok(await service.resolveOwner({ moduleName: 'wallet' }));
        service.refreshSnapshot([]);
        assert.equal(await service.resolveOwner({ moduleName: 'wallet' }), undefined);
    } finally { global.SERVICE = previous; }
});
