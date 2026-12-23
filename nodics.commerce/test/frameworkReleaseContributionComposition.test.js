/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Copyright (c) 2026 Nodics. Governed by the root LICENSE. */
'use strict';
/**
 * @module commerce/test/frameworkReleaseContributionComposition
 * @description Qualifies selected cross-group source composition and destination ownership without runtime
 *   writes.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const fs = require('node:fs'), os = require('node:os');
const fixtureProject = fs.mkdtempSync(require('node:path').join(os.tmpdir(), 'nodics-group-defaults-'));
fs.writeFileSync(require('node:path').join(fixtureProject, 'package.json'), JSON.stringify({ name: 'independentReceiver', nodics: { kind: 'application' } }));
test.after(() => fs.rmSync(fixtureProject, { recursive: true, force: true }));
const context = { roots: { framework: require('node:path').resolve(__dirname, '../..'), project: fixtureProject } };
context.readModuleProperty = require('../../nodics.foundation/modules/nConfig/src/service/DefaultFrameworkInitializerService').createModulePropertyReader(context);
const bindings = require('../../nodics.foundation/modules/nConfig/src/service/defaultConfigurationBindingService');
const discovery = require('../../nodics.foundation/modules/nConfig/src/utils/utils');
const base = require('../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
const authoring = require('../../nodics.foundation/modules/nDatabase/database/src/service/schema/defaultSchemaAuthoringPolicyService');
const groups = ['nodics.commerce', 'nodics.loyalty', 'nodics.wcms', 'nodics.waste', 'nodics.rulesEngine', 'nodics.platform/modules/axis'];
const reviewOwners = ['product', 'pricing', 'promotion', 'inventory', 'tax'];
const expectedCounts = [28, 10, 0, 4, 1, 1];
const properties = groups.map(group => require(path.join(root, group, 'config/properties')));
const importDefaults = require('../../nodics.foundation/modules/nData/nImport/import/config/properties').data.dataReleases;
function compose(values) {
    return values.reduce((result, next) => {
        const contributions = next.data.dataReleases?.contributions;
        if (contributions === undefined) return result;
        const layer = { data: { dataReleases: { contributions } } };
        return bindings.merge(result, bindings.resolve(layer, result, context));
    }, { data: { dataReleases: structuredClone(importDefaults) } });
}
const records = [], owners = {};
for (const group of groups) discovery.collectModuleRecords(path.join(root, group), records, null);
discovery.indexModuleRecords(records, owners);
const schemas = names => Object.fromEntries(names.map(name => [name, { model: true }]));
const modules = {
    profile: { rawSchema: schemas(['permission', 'userGroup', 'enterpriseRole', 'enterprise', 'address']) },
    workflow: { rawSchema: schemas(['processDefinition']) },
    locationType: { rawSchema: schemas(['locationCategory', 'locationCapability', 'locationType']) },
    locationCore: { rawSchema: schemas(['location']) },
    catalog: { rawSchema: schemas(['catalog']) },
    cms: { rawSchema: Object.fromEntries(['cmsSite', 'cmsTypeCode', 'cmsTypeCode2Renderer', 'cmsSlotDefinition',
        'cmsPageTemplate', 'cmsComponent', 'cmsPage', 'cmsPageRoute'].map(name => [name,
        { model: true, backoffice: { lifecycle: 'PUBLISHABLE' } }])) }
};
function fixture(t, host, publication = 'OPERATIONAL') {
    const previous = Object.fromEntries(['CONFIG', 'NODICS', 'SERVICE'].map(key => [key, global[key]]));
    t.after(() => { for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete global[key]; else global[key] = value;
    } });
    const config = compose(properties);
    config.runtimeRole = { code: 'DESCRIPTIVE_ONLY', publication };
    config.environment = { class: 'LOCAL' };
    const active = host === 'location' ? ['locationCore', 'locationType'] : host === 'cms' ? ['cms', 'catalog'] : [host];
    global.CONFIG = { get: key => config[key] };
    global.NODICS = { getActiveModules: () => active.slice(), getModule: name => active.includes(name) ? modules[name] : undefined,
        getRawModule: name => owners[name], getSelectedEnvironmentName: () => 'isolated', getServerName: () => 'selected' };
    global.SERVICE = { DefaultSchemaAuthoringPolicyService: authoring,
        DefaultDataInstallationService: { get() { throw Error('receipt read forbidden'); } },
        DefaultImportService: { importInitData() { throw Error('import forbidden'); } } };
    if (host === 'workflow') {
        config.data.dataReleases.installers.PROCESS_DEFINITION = 'SelectedProcessInstaller';
        SERVICE.SelectedProcessInstaller = {
            preflightContribution() { throw Error('installer preflight forbidden'); },
            installContribution() { throw Error('installer execution forbidden'); }
        };
    }
    const service = { ...base, error: (code, message) => Object.assign(new Error(message), { code }) };
    const selected = config.data.dataReleases.contributions.flatMap(entry => entry.sections.map(sectionCode => {
        const manifest = require(path.join(owners[entry.moduleName].path, 'data/manifest.json'));
        const release = service.discoverManifestRelease({ moduleName: entry.moduleName, sectionCode }, manifest.sections[sectionCode].dataType);
        return { release, manifest: manifest.sections[sectionCode] };
    }));
    return { config, service, selected, active };
}

test('six group layers compose without positional replacement or duplicated owners', () => {
    const before = JSON.stringify(properties);
    properties.forEach((value, index) => {
        assert.equal(value.data.dataReleases?.runtimeRoleProfiles, undefined);
        const list = compose([value]).data.dataReleases.contributions;
        assert.equal(list.reduce((sum, item) => sum + item.sections.length, 0), expectedCounts[index]);
    });
    for (const values of [properties, properties.slice().reverse()]) {
        const list = compose(values).data.dataReleases.contributions;
        assert.equal(list.length, 16);
        assert.equal(new Set(list.map(item => item.moduleName)).size, list.length);
        assert.equal(list.reduce((sum, item) => sum + item.sections.length, 0), expectedCounts.reduce((a, b) => a + b, 0));
        for (const owner of [...reviewOwners, 'media']) {
            const sections = list.find(item => item.moduleName === owner)?.sections || [];
            assert.equal(sections.some(section => section.endsWith('PublicationWorkflow')), false);
        }
        assert.equal(list.some(item => item.moduleName === 'cms'), false);
        for (const owner of ['bidding', 'cart']) {
            const ref = 'data.dataReleases.contributionDefaults.' + owner + '.accessDefinitions';
            const entry = properties[0].data.dataReleases.contributions.entries.find(row => row.moduleName === owner);
            assert.deepEqual(entry.sections.value, { $config: 'ref', module: owner, path: ref });
            assert.deepEqual(list.find(item => item.moduleName === owner).sections, context.readModuleProperty(owner, ref));
        }
        const wallet = list.find(item => item.moduleName === 'loyaltyWallet');
        const recipe = context.readModuleProperty('loyaltyWallet', 'data.dataReleases.contributionDefaults.loyaltyWallet.accessDefinitions');
        assert.deepEqual(wallet.sections, recipe);
    }
    assert.equal(JSON.stringify(properties), before);
});

for (const host of ['profile', 'workflow', 'location', 'cms', 'unrelated']) {
    test('manifest targets admit only the selected ' + host + ' destination', t => {
        const f = fixture(t, host, host === 'cms' ? 'STAGED' : 'OPERATIONAL');
        let admitted = 0;
        for (const { release, manifest } of f.selected) {
            assert.equal(release.invalidManifest, undefined);
            assert.equal(release.selectionPolicy, manifest.selectionPolicy || 'DEFAULT');
            assert.equal(release.version, manifest.version);
            const targets = release.installer ? [] : f.service.releaseDestinationTargets(release);
            assert(release.installer || targets.length, release.releaseCode + ' needs real targets');
            const expected = release.installer ? host === 'workflow' :
                targets.every(target => f.active.includes(target.moduleName));
            assert.equal(f.service.isDestinationCompatible(release), expected, release.releaseCode);
            if (expected) { admitted++; assert.equal(f.service.validateDestination(release), true); }
            else assert.throws(() => f.service.validateDestination(release), /destination|Staged/);
            if (!f.active.includes(release.moduleName))
                assert.notEqual(f.service.discoveryOwners().find(item => item.moduleName === release.moduleName).active, true);
        }
        assert.equal(admitted, { profile: 41, workflow: 1, location: 1, cms: 1, unrelated: 0 }[host]);
    });
}

test('CMS Online cannot admit the Axis Init release or inherit the retired empty role allowance', t => {
    const f = fixture(t, 'cms', 'ONLINE');
    assert.equal(f.config.data.dataReleases.allowedDestinationRoles, undefined);
    for (const { release } of f.selected.filter(item => item.release.moduleName === 'axis')) {
        assert.equal(f.service.isDestinationCompatible(release), false);
        assert.throws(() => f.service.validateDestination(release), /Staged/);
    }
});

test('source discovery does not select inactive releases for startup or enable owner modules', async t => {
    const f = fixture(t, 'profile');
    const before = f.active.slice();
    assert.deepEqual(await f.service.installStartupReleases({ tenant: 'default', modules: before }),
        { skipped: true, reason: 'NO_INIT_RELEASES' });
    assert.deepEqual(f.active, before);
    assert.deepEqual(f.service.ownedInitializationProfiles(), {});
    assert.deepEqual(f.service.selectedStartupProfileCodes(f.config.data.dataReleases.types.init), []);
});

test('customer keyed selection narrows a real two-section source and preserves the Axis baseline', t => {
    const f = fixture(t, 'profile');
    const selected = bindings.merge(f.config, { data: { dataReleases: { contributions: {
        $config: 'keyed', key: 'moduleName', entries: [{ moduleName: 'cart',
            sections: { $config: 'replace', value: ['permissionCatalogue'] } }], remove: ['product']
    } } } });
    const original = f.config.data.dataReleases.contributions;
    const narrowed = selected.data.dataReleases.contributions;
    assert.deepEqual(original.find(item => item.moduleName === 'cart').sections, ['permissionCatalogue', 'participantTransactionAccess']);
    assert.deepEqual(narrowed.find(item => item.moduleName === 'cart').sections, ['permissionCatalogue']);
    assert.equal(narrowed.some(item => item.moduleName === 'product'), false);
    assert.deepEqual(narrowed.find(item => item.moduleName === 'axis').sections, ['axisBaseline']);
});

test('offline property projection resolves the same bounded list through actual nConfig bindings', () => {
    const layers = properties.map((value, index) => ({ properties: value,
        directory: path.join(root, groups[index], 'config') }));
    const projected = bindings.resolveLayeredProperty(layers, ['data', 'dataReleases', 'contributions'], context);
    assert.deepEqual(projected, compose(properties).data.dataReleases.contributions);
    assert(projected.every(entry => Array.isArray(entry.sections)));
});
