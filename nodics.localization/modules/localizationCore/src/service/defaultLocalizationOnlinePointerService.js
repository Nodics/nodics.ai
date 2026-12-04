/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { isDeepStrictEqual: same } = require('node:util');

/** @module localizationCore/service/DefaultLocalizationOnlinePointerService
 * @description Adopts only missing Core localization references through the generated tenant-scoped service.
 * @layer service @owner localizationCore
 * @override A later active module can extend DefaultLocalizationOnlinePointerService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Proves the two pre-write rejections from the retained Core release using its original
     * receipt, its sealed source and uncached owner records. Called only by nImport recovery.
     * Never retries an import or changes a pointer.
     */
    proveFailedBootstrapNoWrite: async function ({ tenant, authData, release, run, installation,
        executionCode, sameOwnerInstallations, sourceSnapshot }) {
        const repository = SERVICE.DefaultLocalizationRepositoryService;
        const reject = () => { throw repository.error('ERR_LOC_00004', 'Original bootstrap has no verified no-write proof'); };
        const exactOriginal = '3c48100fe3d340fd978ef82291cf9793d7053f111dfed3fe71aaea40a8f52894';
        const prerequisite = 'dbc227319aa20954e847f34941e0a0c862b60b7f54952f5df56f20d5d115bf11';
        if (!tenant || !executionCode || !run?.runId || !run.requestedBy || run.tenant !== tenant ||
            !same(run.targetTenants, [tenant]) || !same(run.modules, ['localizationCore']) ||
            run.status !== 'FAILED' || run.validationOnly !== false || run.validationErrorCount !== 0 ||
            run.failureCount !== 2 || run.failures?.length !== 2 || run.dataReleases?.length !== 1 ||
            release?.moduleName !== 'localizationCore' || release.releaseCode !== 'localizationCore:core-v001' ||
            release.version !== '0.0.2' || release.checksum !== exactOriginal ||
            release.sourceRoot !== 'core-v001' || run.dataReleases[0].releaseCode !== release.releaseCode ||
            run.dataReleases[0].version !== release.version || run.dataReleases[0].checksum !== exactOriginal ||
            installation?.executionId !== executionCode || installation.status !== 'FAILED' ||
            installation.tenant !== tenant || installation.releaseCode !== release.releaseCode ||
            installation.availableVersion !== release.version || installation.availableChecksum !== exactOriginal ||
            installation.version || installation.checksum || installation.runId ||
            !Array.isArray(sameOwnerInstallations) || !(sourceSnapshot?.files instanceof Map)) reject();
        const summary = run.summary;
        if (!summary || summary.recordsRead !== 10 || summary.recordsFinalized !== 10 ||
            summary.recordsDispatched !== 2 || summary.recordsFailed !== 2 || summary.recordsSucceeded !== 0 ||
            summary.recordsSkipped !== 0 || summary.totalRecordsHandled !== 2) reject();
        const prerequisites = sameOwnerInstallations.filter(row => row.tenant === tenant &&
            row.releaseCode === 'localizationCore:bootstrapRuntimeBundles');
        const base = prerequisites[0];
        if (prerequisites.length !== 1 || base.status !== 'CURRENT' || base.active === false ||
            base.version !== '0.0.1' || base.checksum !== prerequisite || base.availableVersion !== base.version ||
            base.availableChecksum !== prerequisite || !base.runId) reject();

        // These are the retained original owner members. No caller-supplied file can execute here.
        const members = [
            ['Key', 'defaultLocalizationKeyData', ['namespace', 'key']],
            ['Value', 'defaultLocalizationValueData', ['namespace', 'key', 'locale', 'scopeType', 'scopeCode']],
            ['Release', 'bootstrapLocalizationReleaseData', ['version']],
            ['OnlinePointer', 'bootstrapLocalizationOnlinePointerData', ['scopeCode', 'channel', 'locale']]
        ];
        const source = new Map();
        for (const [schema, filename] of members) {
            const relative = 'core-v001/records/localization/' + filename + '.js';
            const pinned = sourceSnapshot.files.get(relative);
            const archive = path.join(__dirname, '../../test/evidence/release-replay/data');
            const file = path.join(archive, relative);
            const retained = require(path.join(archive, 'manifest.json')).retainedRoots[release.sourceRoot];
            const original = SERVICE.DefaultDataReleaseService.retainedMemberBytes(fs.readFileSync(file), relative, retained);
            if (!Buffer.isBuffer(pinned) || !original.equals(pinned)) reject();
            source.set(schema, Object.values(require(file)));
        }
        const pointers = source.get('OnlinePointer');
        const recordKeys = pointers.map(pointer => global.UTILS.generateHash(JSON.stringify(pointer)));
        if (recordKeys.length !== 2 || new Set(recordKeys).size !== 2 ||
            !same([...recordKeys].sort(), run.failures.map(failure => failure.recordKey).sort())) reject();
        const pipelines = new Set();
        for (const failure of run.failures) {
            const error = failure.error;
            if (failure.tenant !== tenant || failure.owningModule !== 'localizationCore' ||
                failure.targetModule !== 'localizationCore' || failure.schemaName !== 'localizationOnlinePointer' ||
                failure.operation !== 'ensureBootstrapAll' || failure.fileName !== 'bootstrapLocalizationOnlinePointerData_js_0_0_js' ||
                error?.name !== 'DataImportError' || error.code !== 'ERR_LOC_00002' || String(error.responseCode) !== '403' ||
                error.message !== 'Localization scope or exposure is not authorized: Localization release does not belong to the requested scope' ||
                !Array.isArray(error.contexts) || error.contexts.length !== 3) reject();
            const [dispatch, end, record] = error.contexts;
            if (!dispatch?.pipelineId || dispatch.layer !== 'pipeline' || dispatch.pipelineName !== 'processModelImportPipeline' ||
                dispatch.nodeName !== 'insertModel' || dispatch.handler !== 'DefaultModelImportProcessService.insertModel' ||
                dispatch.importRunId !== run.runId || dispatch.tenant !== tenant ||
                !['owningModule', 'targetModule', 'schemaName', 'operation'].every(key => dispatch[key] === failure[key]) ||
                end?.layer !== 'pipeline' || end.phase !== 'errorEnd' || end.nodeName !== 'handleError' ||
                end.pipelineName !== dispatch.pipelineName || end.pipelineId !== dispatch.pipelineId || end.tenant !== tenant) reject();
            if (record?.layer !== 'import' || record.runId !== run.runId || record.dataType !== release.dataType ||
                !['tenant', 'owningModule', 'targetModule', 'fileName', 'recordKey', 'schemaName', 'operation']
                    .every(key => record[key] === failure[key])) reject();
            pipelines.add(dispatch.pipelineId);
        }
        if (pipelines.size !== 2) reject();
        const scope = { tenant, authData, options: { skipItemCache: true }, searchOptions: { pageNumber: 1, pageSize: 2 } };
        for (const [schema, , identity] of members) {
            const service = SERVICE['DefaultLocalization' + schema + 'Service'];
            for (const expected of source.get(schema)) {
                const coordinate = Object.fromEntries(identity.map(key => [key, expected[key]]));
                const rows = repository.unwrap(await service.get({ ...scope, query: { $or: [{ code: expected.code }, coordinate] } }));
                if (!Array.isArray(rows)) reject();
                if (schema === 'OnlinePointer') {
                    if (rows.length !== 0) reject();
                    await repository.assertBootstrapPointerTarget(expected, scope);
                } else {
                    if (rows.length !== 1 || rows[0].tenant !== tenant ||
                        !Object.entries(expected).every(([key, value]) => value instanceof Date
                            ? new Date(rows[0][key]).getTime() === value.getTime() : same(rows[0][key], value))) reject();
                }
            }
        }
        return { runId: run.runId, executionCode, releaseCode: release.releaseCode, checksum: exactOriginal, recordKeys, noWrite: true };
    },
    /** Keeps authored records and delegates source adoption to the Localization repository. */
    ensureBootstrapAll: function (request) {
        return SERVICE.DefaultLocalizationRepositoryService.ensureBootstrapAll(this, 'localizationOnlinePointer', request);
    }
};
