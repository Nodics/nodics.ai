/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
/**
 * @module commerce/test/consolidatedDataReleases
 * @description Checks source-only baseline placement, checksums and import identity uniqueness.
 * @layer test
 * @owner nodics.commerce
 * @override Extend the nodics.commerce test fixtures and expectations when this owner contract changes.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const release = require('../../nodics.foundation/modules/nData/nImport/import/src/service/release/defaultDataReleaseService');
const root = path.resolve(__dirname, '..');
const files = directory => fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry =>
    entry.isDirectory() ? files(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const manifests = files(root).filter(file => file.endsWith('/data/manifest.json'))
    .map(file => ({file, data: path.dirname(file), manifest: require(file)}));
const checksum = section => hash(Object.keys(section.files).sort()
    .map(file => file + ':' + section.files[file]).join('|') +
    (section.prerequisites?.length ? '|prerequisites:' + JSON.stringify(section.prerequisites) : ''));

test('Product baseline retains the newer typed publication approval decision', () => {
    const workflow = require('../modules/baseCommerce/modules/product/data/init-v001/records/process/productPublicationWorkflowDefinitionData');
    const definition = workflow.definitions.find(row => row.code === 'productPublicationApproval');
    const review = definition.graph.nodes.find(node => node.code === 'productReview');
    assert.deepEqual(review.policy.decisionContract, {
        contractVersion: 1, kind: 'APPROVAL', approveLabel: 'Approve', rejectLabel: 'Reject',
        reasonLabel: 'Reason', rejectionReasonRequired: true, maximumReasonLength: 1000
    });
});

for (const {data, manifest} of manifests) {
    test(manifest.module + ': publication reviews satisfy the canonical import contract', () => {
        for (const [name, section] of Object.entries(manifest.sections)) {
            if (section.publicationReview === undefined) continue;
            assert.deepEqual(release.validatePublicationReview(section.publicationReview, manifest.module, name),
                section.publicationReview, name);
        }
    });
    test(manifest.module + ': consolidated files, exact hashes and independent selection', () => {
        const declared = new Set();
        const selectedIdentities = new Map();
        assert.equal(Object.hasOwn(manifest, 'retainedRoots'), false);
        for (const [name, section] of Object.entries(manifest.sections)) {
            assert.equal(Object.hasOwn(section, 'retainedRoots'), false, name);
            const hashes = section.files || section.generatedHashes || {};
            const identities = new Set();
            for (const [file, expected] of Object.entries(hashes)) {
                declared.add(file);
                assert.equal(hash(fs.readFileSync(path.join(data, file))), expected, name + ':' + file);
                if (!file.includes('/headers/')) continue;
                for (const [owner, routes] of Object.entries(require(path.join(data, file)))) {
                    for (const route of Object.values(routes)) {
                        if (route.options?.enabled === false || !route.options?.dataFilePrefix) continue;
                        const records = Object.keys(hashes).filter(candidate => candidate.includes('/records/') &&
                            path.basename(candidate, '.js') === route.options.dataFilePrefix);
                        assert.equal(records.length, 1, name + ':' + route.options.dataFilePrefix);
                        for (const row of Object.values(require(path.join(data, records[0])))) {
                            const query = Object.fromEntries(Object.entries(route.query || {}).map(([key, value]) =>
                                [key, typeof value === 'string' && value.startsWith('$') ? row[value.slice(1)] : value]));
                            const identity = owner + ':' + route.options.schemaName + ':' + JSON.stringify(query);
                            assert.ok(!identities.has(identity), name + ': duplicate ' + identity);
                            assert.ok(!selectedIdentities.has(identity), name + ': overlaps section ' + selectedIdentities.get(identity) + ': ' + identity);
                            identities.add(identity);
                            selectedIdentities.set(identity, name);
                        }
                    }
                }
            }
            for (const pin of section.prerequisites || []) {
                const dependency = manifests.find(item => item.manifest.module === pin.moduleName)
                    ?.manifest.sections[pin.sectionCode];
                if (!dependency) continue;
                assert.equal(pin.version, dependency.version, name + ': prerequisite version');
                assert.equal(pin.checksum, checksum(dependency), name + ': prerequisite checksum');
            }
        }
        for (const file of files(data)) {
            const relative = path.relative(data, file);
            if (!/^(init|core|sample|docs)-v\d{3}\//.test(relative)) continue;
            assert.match(relative, /^(init|core|sample|docs)-v001\//);
            assert.ok(declared.has(relative), 'undeclared retained source: ' + relative);
        }
    });
}

test('nImport prepares each distinct employee publication definition without replacing an original owner release', async t => {
    const previous = { CONFIG: global.CONFIG, NODICS: global.NODICS, SERVICE: global.SERVICE, CLASSES: global.CLASSES };
    t.after(() => Object.assign(global, previous));
    const workflowRoot = '../../nodics.process/modules/workflow/src/service/';
    const installer = require(workflowRoot + 'definition/defaultProcessDefinitionContributionService');
    const validator = require(workflowRoot + 'designer/defaultProcessGraphValidationService');
    const fixture = require('../../nodics.foundation/modules/nData/nImport/import/test/helpers/releaseExecution');
    const config = structuredClone(require('../../nodics.foundation/modules/nData/nImport/import/config/properties').data.dataReleases);
    config.installers.PROCESS_DEFINITION = 'DefaultProcessDefinitionContributionService';
    global.CLASSES = { NodicsError: class extends Error { constructor(code, message) { super(message); this.code = code; } } };
    for (const name of ['product', 'pricing', 'tax', 'promotion', 'inventory']) {
        const owner = { name, path: path.join(root, 'modules/baseCommerce/modules', name) };
        const h = fixture({ modules: { [name]: owner }, runtimeRole: 'PROCESS', configuration: config });
        h.publication = 'OPERATIONAL';
        const definitions = new Map();
        global.SERVICE.DefaultProcessDefinitionContributionService = installer;
        global.SERVICE.DefaultProcessGraphValidationService = validator;
        global.SERVICE.DefaultProcessDefinitionLifecycleService = {
            findDefinition: async (_, code) => definitions.get(code),
            createDefinition: async ({ processDefinition: row }) => {
                assert.equal(definitions.has(row.code), false);
                definitions.set(row.code, { ...structuredClone(row), status: 'DRAFT' });
            },
            publishDraft: async ({ definitionCode }) => {
                const row = definitions.get(definitionCode);
                Object.assign(row, { status: 'PUBLISHED', currentVersion: 1 });
                return { data: structuredClone(row) };
            },
        };
        const settings = require(path.join(owner.path, 'config/properties'));
        assert.equal(settings.data?.dataReleases?.contributionDefaults?.[name]?.processDefinitions, undefined);
        const registry = require(workflowRoot + 'operation/defaultProcessActionAdapterRegistryService');
        const key = name + '.applyPublicationDecision';
        const action = registry.selectedAction(key, name, settings.process.actionAdapters.definitions[key]);
        global.SERVICE.DefaultProcessActionAdapterRegistryService = registry;
        global.SERVICE.DefaultPublicationApprovalWorkflowService =
            require('../../nodics.foundation/modules/nPublish/src/service/defaultPublicationApprovalWorkflowService');
        global.SERVICE.DefaultDeploymentModuleOwnershipService = {
            selectedModuleMetadata: () => [{ moduleName: name, value: 'capability' }],
            readSelectedModuleProperty: (moduleName, parts, publication) => {
                assert.deepEqual([moduleName, publication], [name, 'STAGED']);
                return parts.reduce((value, part) => value[part], settings);
            },
        };
        const sections = installer.reviewSections([action], () => h.service.processReviewSources(owner));
        const original = name + 'PublicationWorkflow';
        const successor = name + 'EmployeePublicationWorkflow';
        assert(sections.includes(original) && sections.includes(successor));
        let before;
        for (const section of [original, successor]) {
            const code = name + ':' + section;
            const plan = await h.service.preparePlan({ releaseRequest: { dataType: 'init', releaseCodes: [code] } });
            assert.deepEqual(plan.releases.map(item => item.releaseCode), [code]);
            const [contribution] = plan.releases;
            assert.equal(contribution.version, '0.0.0');
            assert.equal(contribution.selectionPolicy, 'EXPLICIT');
            assert.equal(contribution.destinationRole, 'PROCESS');
            assert.equal(contribution.installer, 'PROCESS_DEFINITION');
            const result = await installer.installContribution({ tenant: 'default', contribution });
            assert.equal(result.data.releaseCode, code);
            if (section === original) before = structuredClone(definitions.get(name + 'PublicationApproval'));
        }
        assert.deepEqual(definitions.get(name + 'PublicationApproval'), before);
        const next = definitions.get(name + 'EmployeePublicationApproval');
        const task = next.graph.nodes.find(node => node.type === 'TASK');
        assert.equal(next.contributionOwner, name);
        assert.deepEqual(next.policy.actorPolicy, { permission: 'publish.lifecycle.approve',
            enterpriseContextField: 'enterpriseCode', requesterContextField: 'requestedBy' });
        assert.equal(task.policy.decisionContract.kind, 'APPROVAL');
        assert.equal(task.policy.decisionContract.rejectionReasonRequired, true);
        assert.deepEqual(next.graph.nodes.find(node => node.type === 'ACTION').action,
            { moduleName: name, operation: 'applyPublicationDecision' });
        assert.equal(definitions.size, 2);
    }
});
