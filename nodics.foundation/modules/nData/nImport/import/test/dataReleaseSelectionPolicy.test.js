/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/** @module import/test/dataReleaseSelectionPolicy @description Proves explicit selection without changing default Init activation or startup behavior. @layer test @owner import
 * @override Add project-specific cases in the contributing module’s test suite.
 */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const registration = require('../../../../nService/src/service/module/defaultModuleRegistrationAgentService');

test('explicit releases stay discoverable but require exact selection; existing Init remains automatic', async t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nodics-explicit-release-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const sections = {};
    for (const [code, selectionPolicy, sourceRoot] of [['baseline', undefined, 'init-v001'], ['optional', 'EXPLICIT', 'init-v002']]) {
        const file = sourceRoot + '/records/data.js';
        fs.mkdirSync(path.join(root, 'data', sourceRoot, 'records'), { recursive: true });
        const source = 'module.exports = [];\n';
        fs.writeFileSync(path.join(root, 'data', file), source);
        sections[code] = { kind: 'DATA_RELEASE', dataType: 'init', selectionPolicy, version: '1.0.0',
            owningDomain: 'example', lifecycle: 'OPERATIONAL_VERSIONED', destinationRole: 'PROCESS',
            environmentScope: ['ALL'], sensitivity: 'INTERNAL', versioningPolicy: 'IMMUTABLE',
            publicationPolicy: 'NONE', initialPublicationPolicy: 'NONE', removalPolicy: 'RETAIN', sourceRoot,
            files: { [file]: crypto.createHash('sha256').update(source).digest('hex') } };
    }
    const manifestPath = path.join(root, 'data/manifest.json');
    const writeManifest = () => fs.writeFileSync(manifestPath, JSON.stringify({ contractVersion: 2, module: 'example', sections }));
    writeManifest();
    const owner = { name: 'example', path: root };
    const fixture = require('./helpers/releaseExecution')({ modules: { example: owner }, runtimeRole: 'PROCESS' });
    const service = fixture.service;
    const releases = service.discoverReleases('init');
    assert.deepEqual(releases.map(release => release.releaseCode).sort(), ['example:baseline', 'example:optional']);
    assert.equal(service.publicRelease(releases.find(release => release.sectionCode === 'optional')).selectionPolicy, 'EXPLICIT');
    const packages = registration.buildActivationDataPackages('example', owner);
    assert.equal(packages.find(pack => pack.code === 'example:baseline').required, true);
    assert.equal(packages.find(pack => pack.code === 'example:baseline').trigger, 'ACTIVATION');
    assert.equal(packages.find(pack => pack.code === 'example:optional').required, false);
    assert.equal(packages.find(pack => pack.code === 'example:optional').trigger, 'USER');
    for (const selection of [{}, { modules: ['example'] }]) {
        const plan = await service.preparePlan({ releaseRequest: { dataType: 'init', ...selection } });
        assert.deepEqual(plan.releases.map(release => release.releaseCode), ['example:baseline']);
    }
    const explicit = await service.preparePlan({ releaseRequest: { dataType: 'init', releaseCodes: ['example:optional'] } });
    assert.deepEqual(explicit.releases.map(release => release.releaseCode), ['example:optional']);
    const profile = { label: 'Foundation', steps: [{ dataType: 'init' }] };
    const implicitProfile = await service.buildInitializationProfile('foundation', profile, {});
    assert.deepEqual(implicitProfile.steps[0].releases.map(release => release.releaseCode), ['example:baseline']);
    const selectedProfile = await service.buildInitializationProfile('selected', {
        ...profile, steps: [{ dataType: 'init', releaseCodes: ['example:optional'] }]
    }, {});
    assert.deepEqual(selectedProfile.steps[0].releases.map(release => release.releaseCode), ['example:optional']);
    const startup = { ...service, executePreparedPlan: async (request, plan) => plan };
    const startupPlan = await startup.installStartupReleases({});
    assert.deepEqual(startupPlan.releases.map(release => release.releaseCode), ['example:baseline']);
    service.configuration().initializationProfiles.selected = {
        enabled: true, label: 'Selected authority', description: 'Install one reviewed authority pack.',
        completionMessage: 'Reviewed authority installed.',
        steps: [{ dataType: 'init', releaseCodes: ['example:optional'] }]
    };
    service.configuration().types.init.startupProfileSelections = [{
        environmentCode: 'testEnvironment', serverCode: 'testServer', profileCodes: ['selected']
    }];
    const serverName = NODICS.getServerName;
    NODICS.getServerName = () => undefined;
    await assert.rejects(startup.installStartupReleases({}), /explicit environment and server/);
    NODICS.getServerName = () => 'otherServer';
    const unselectedStartup = await startup.installStartupReleases({});
    assert.deepEqual(unselectedStartup.releases.map(release => release.releaseCode), ['example:baseline']);
    NODICS.getServerName = serverName;
    const selectedStartupPlan = await startup.installStartupReleases({});
    assert.deepEqual(selectedStartupPlan.releases.map(release => release.releaseCode),
        ['example:baseline', 'example:optional']);
    // A capability can export reference data to an active owner without running its code here.
    const activeModules = NODICS.getActiveModules;
    NODICS.getActiveModules = () => [];
    service.configuration().contributions = [{ moduleName: 'example', sections: ['baseline', 'optional'] }];
    const inactiveSelected = await startup.installStartupReleases({ tenant: 'business-tenant' });
    assert.deepEqual((inactiveSelected.releases || []).map(release => release.releaseCode), ['example:optional']);
    assert.equal(inactiveSelected.tenant, 'business-tenant');
    assert.deepEqual(NODICS.getActiveModules(), [], 'data selection must not activate owner code');
    NODICS.getServerName = () => 'otherServer';
    assert.equal((await startup.installStartupReleases({ tenant: 'business-tenant' })).reason, 'NO_INIT_RELEASES');
    NODICS.getServerName = serverName;
    NODICS.getActiveModules = activeModules;
    delete service.configuration().contributions;
    service.configuration().initializationProfiles.selected.steps[0].releaseCodes = ['example:unavailable'];
    await assert.rejects(startup.installStartupReleases({}), /Selected startup Init release is unavailable: example:unavailable/);
    delete service.configuration().initializationProfiles.selected.steps[0].releaseCodes;
    await assert.rejects(startup.installStartupReleases({}), /require exact release codes/);
    service.configuration().initializationProfiles.selected.steps[0].releaseCodes = ['example:optional'];
    service.configuration().initializationProfiles.selected.steps.push({ dataType: 'core', releaseCodes: ['example:optional'] });
    await assert.rejects(startup.installStartupReleases({}), /Init releases only/);
    service.configuration().types.init.startupProfileSelections[0].profileCodes = ['missing'];
    await assert.rejects(startup.installStartupReleases({}), /profile is unavailable/);
    assert.equal(fixture.imports.length, 0);
    fixture.runtimeRole = 'RENAMED';
    assert.ok(await service.preparePlan({ releaseRequest: { dataType: 'init', releaseCodes: ['example:optional'] } }));
    service.configuration().types.init.startupProfileSelections[0].runtimeRole = 'PROCESS';
    await assert.rejects(startup.installStartupReleases({}), /selection is invalid/);
    for (const invalid of ['explicit', 'AUTO', false, null]) {
        sections.optional.selectionPolicy = invalid;
        writeManifest();
        assert.throws(() => service.inspectManifest(owner, 'init', manifestPath, sections.optional, 'optional', true), /selectionPolicy/);
        assert.throws(() => registration.buildActivationDataPackages('example', owner), /selectionPolicy/);
    }
});

test('a signed Process operator can select a governed owner Init definition without changing normal discovery', async () => {
    const moduleName = 'copilotKnowledge';
    const releaseCode = moduleName + ':knowledgeSourceRefresh';
    const fixture = require('./helpers/releaseExecution')({
        modules: { [moduleName]: {
            name: moduleName,
            path: path.resolve(__dirname, '../../../../../../nodics.copilot/modules', moduleName),
            metaData: { nodics: { kind: 'capability' } },
        } },
        runtimeRole: 'PROCESS',
    });
    fixture.publication = 'OPERATIONAL';
    NODICS.getActiveModules = () => ['workflow'];
    const service = fixture.service;
    const workflow = '../../../../../../nodics.process/modules/workflow/';
    Object.assign(service.configuration().installers, require(workflow + 'config/properties').data.dataReleases.installers);
    SERVICE.DefaultProcessDefinitionContributionService =
        require(workflow + 'src/service/definition/defaultProcessDefinitionContributionService');
    const request = { tenant: 'default', authData: { tenant: 'default', tokenType: 'access', principalType: 'human' },
        releaseRequest: { dataType: 'init', releaseCodes: [releaseCode] } };
    let approved = false;
    SERVICE.DefaultProcessActionAdapterRegistryService = {
        async reviewApprovedRemoteActions(input) {
            assert.equal(input, request);
            return approved ? [{ moduleName }] : [];
        },
    };
    await assert.rejects(service.preparePlan(request), /Requested data release is unavailable/);
    approved = true;
    const plan = await service.preparePlan(request);
    assert.deepEqual(plan.releases.map(release => release.releaseCode), [releaseCode]);
    assert.equal(plan.releases[0].installer, 'PROCESS_DEFINITION');
    assert.deepEqual(service.discoverReleases('init'), []);
    assert.deepEqual((await service.getCatalogue({ tenant: 'default', dataType: 'init' })).data, []);
    approved = false;
    await assert.rejects(service.preflightPrerequisitePlan(request, plan), /changed before execution/);
    assert.deepEqual(fixture.installations, []);
});
