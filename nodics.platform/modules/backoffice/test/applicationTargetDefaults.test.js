/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module backoffice/test/applicationTargetDefaults
 * @description Proves shared technical targets, customer deployment selections and profile/node overrides.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require('node:assert/strict');
const test = require('node:test');
const service = require('../src/service/defaultBackofficeApplicationInitializationService');
const defaults = require('../config/properties').backofficeApplicationInitialization;
test('shared presentation defaults apply to unrelated projects while explicit choices retain precedence', t => {
    const before = global.CONFIG;
    t.after(() => { global.CONFIG = before; });
    global.CONFIG = { get: () => defaults };
    const authored = { code: 'partner.warehouse', presentation: { category: 'application',
        activationPolicy: { requiredDataTrigger: 'USER' } } };
    const resolved = service.resolveProfile(authored);
    assert.equal(resolved.presentation.kind, 'PROJECT');
    assert.deepEqual(resolved.presentation.activationPolicy, {
        approvalRequiredForOnline: true, sampleDataTrigger: 'USER', requiredDataTrigger: 'USER'
    });
    assert.deepEqual(authored.presentation.activationPolicy, { requiredDataTrigger: 'USER' });
    const documentation = service.resolveProfile({ code: 'partner.guides', type: 'DOCUMENTATION_BUNDLE' });
    assert.equal(documentation.presentation.kind, 'DOCUMENTATION');
    assert.equal(documentation.presentation.category, 'documentation');
    const partnerGuides = service.resolveProfile({ type: 'DOCUMENTATION_BUNDLE', presentation: { category: 'operator-guides' } });
    assert.equal(partnerGuides.presentation.category, 'operator-guides');
    assert.deepEqual(documentation.presentation.requiredServers, ['Platform', 'WCMS Staged', 'WCMS Online', 'Process']);
    const overridden = service.resolveProfile({ ...authored, presentation: { ...authored.presentation,
        kind: 'EXTENSION', requiredServers: ['Customer Runtime'], activationPolicy: { sampleDataTrigger: 'ADMIN', requiredDataTrigger: 'USER' } } });
    assert.equal(overridden.presentation.kind, 'EXTENSION');
    assert.deepEqual(overridden.presentation.requiredServers, ['Customer Runtime']);
    assert.equal(overridden.presentation.activationPolicy.approvalRequiredForOnline, true);
    assert.equal(overridden.presentation.activationPolicy.sampleDataTrigger, 'ADMIN');
});
test('the configured map key supplies an omitted profile code without changing explicit aliases', t => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE };
    t.after(() => Object.assign(global, previous));
    const authored = {
        type: 'STOREFRONT_DOMAIN_BUNDLE', owner: 'partner.catalogue',
        applicationCode: 'partnerCatalogue', siteCode: 'partnerSite',
        baselineCode: 'partnercatalogue',
    };
    const configuration = {
        ...defaults,
        target: { ...defaults.target, connectionName: 'partnerAuthoring' },
        profiles: { partnercatalogue: authored, alternate: { ...authored, code: 'explicit' } },
    };
    global.CONFIG = { get: key => key === 'backofficeApplicationInitialization' ? configuration : undefined };
    global.SERVICE = { DefaultBackofficeApplicationInitializationService: service };
    const observer = require('../../../../nodics.foundation/modules/nPublish/src/service/defaultPublicationSetupObservationService');
    assert.equal(service.profile('partnercatalogue').code, 'partnercatalogue');
    assert.equal(service.profile('alternate').code, 'explicit');
    assert.deepEqual(service.profiles().map(profile => profile.code), ['explicit', 'partnercatalogue']);
    assert.equal(observer.profile('partnercatalogue').code, 'partnercatalogue');
    assert.strictEqual(service.resolveProfileIdentity(authored, 'invalid.code'), authored);
    assert.equal(Object.hasOwn(authored, 'code'), false);
});
test('Module-owned project-context defaults resolve through nConfig for unrelated projects and preserve later overrides', t => {
    const path = require('node:path');
    const foundation = '../../../../nodics.foundation/modules/nConfig/src/service/';
    const binding = require(foundation + 'defaultConfigurationBindingService');
    const before = global.CONFIG;
    t.after(() => { global.CONFIG = before; });
    for (const projectCode of ['example.catalogue', 'example.recovery']) {
        const root = path.resolve('/workspace', projectCode);
        const context = { projectCode, roots: { project: root }, environmentVariables: {} };
        const resolved = binding.resolve({ backofficeApplicationInitialization: defaults }, {}, context);
        const project = { ...resolved, runtimeRole: { code: 'RELOCATED_HOST' } };
        assert.equal(Object.hasOwn(defaults, 'runtimeRoleProfiles'), false);
        global.CONFIG = { get: () => project.backofficeApplicationInitialization };
        assert.equal(service.projectCode({}), projectCode);
        assert.equal(service.projectRoot(), root);
        assert.deepEqual(project.backofficeApplicationInitialization.profiles, {});
        assert.equal(project.backofficeApplicationInitialization.target.connectionName, undefined);
        const bound = binding.resolve({ backofficeApplicationInitialization: defaults }, {}, {
            ...context, environmentVariables: { NODICS_PROJECT_CODE: 'deployment.override' },
        });
        assert.equal(bound.backofficeApplicationInitialization.projectCode, 'deployment.override');
        const later = binding.merge(project, { backofficeApplicationInitialization: { projectCode: 'customer.override', projectRoot: '/workspace/other' } });
        assert.equal(later.backofficeApplicationInitialization.projectCode, 'customer.override');
        assert.equal(later.backofficeApplicationInitialization.projectRoot, '/workspace/other');
    }
    assert.throws(() => binding.resolve({ backofficeApplicationInitialization: defaults }, {}, { environmentVariables: {} }),
        /trusted absolute base/);
});

test('profile targets resolve through current deployment defaults and explicit profile differences', t => {
    const previous = global.SERVICE;
    t.after(() => { if (previous === undefined) delete global.SERVICE; else global.SERVICE = previous; });
    let receiver;
    global.SERVICE = { DefaultDeploymentModuleOwnershipService: { functionalModuleReceiver: (moduleName, publication) => {
        assert.equal(moduleName, 'cms');
        assert.equal(publication, 'STAGED');
        return receiver;
    } } };
    let settings = {
        ...defaults,
        profiles: {
            warehouse: {
                code: 'warehouse',
                owner: 'customer.warehouse',
                applicationCode: 'warehouse',
                siteCode: 'warehouseSite',
                baselineCode: 'warehouse',
            },
        },
    };
    global.CONFIG = { get: () => settings };
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) {
                super(message);
                this.code = code;
            }
        },
    };
    assert.throws(() => service.profile('warehouse'), /unavailable/);
    receiver = { server: 'contentReviewRuntime', connectionName: 'contentReview' };
    assert.equal(service.profile('warehouse').target.connectionName, 'contentReview');
    settings.target = { ...defaults.target, connectionName: 'stagedContent' };
    const first = service.profile('warehouse');
    assert.equal(first.target.moduleName, 'cms');
    assert.equal(first.target.timeoutMs, 120000);
    assert.equal(first.target.connectionName, 'stagedContent');
    settings.target.connectionName = 'otherCustomerContent';
    assert.equal(service.profile('warehouse').target.connectionName, 'otherCustomerContent');
    assert.equal(first.target.connectionName, 'stagedContent');
    settings.profiles.warehouse.target = {
        connectionName: 'isolatedContent',
        timeoutMs: 20000,
    };
    assert.equal(service.profile('warehouse').target.connectionName, 'isolatedContent');
    assert.equal(service.profile('warehouse').target.timeoutMs, 20000);
    settings.profiles.warehouse.enabled = false;
    assert.throws(() => service.profile('warehouse'), /unavailable/);
    assert.throws(() => service.profile('../invalid'), /invalid/);
});

test('Framework Local reset defaults declare policy and no deployment targets', () => {
    const policy = require('../config/properties').backofficeReset;
    assert.equal(policy.enabled, false);
    assert.deepEqual(policy.environmentAllowlist, []);
    assert.equal(policy.providerTimeoutMs, 30000);
    assert.equal(Object.hasOwn(policy, 'providers'), false);
});

test('server-side media uses the admitted Axis origin with request and deployment precedence', t => {
    const previous = { CONFIG: global.CONFIG, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete global[key];
            else global[key] = value;
        }
    });
    const axis = 'https://axis.example';
    const cors = { enabled: true, originEndpoints: { axis } };
    const policy = { enabled: true, cors };
    const setup = {};
    global.CONFIG = { get: key => ({ backofficeApplicationInitialization: setup, httpHardening: policy })[key] };
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    global.SERVICE = { DefaultHttpHardeningService: require('../../../../nodics.foundation/modules/nRouter/src/service/defaultHttpHardeningService') };
    assert.equal(service.operatorOrigin({}), axis);
    cors.originEndpointOverrides = { axis: false };
    assert.throws(() => service.operatorOrigin({}), { code: "ERR_BOF_00083" });
    setup.operatorOrigin = 'https://operator.example';
    assert.equal(service.operatorOrigin({}), setup.operatorOrigin);
    assert.equal(service.operatorOrigin({ headers: { origin: 'https://review.example' } }), 'https://review.example');
    delete setup.operatorOrigin;
    delete cors.originEndpointOverrides;
    policy.enabled = false;
    assert.throws(() => service.operatorOrigin({}), { code: "ERR_BOF_00083" });
});
