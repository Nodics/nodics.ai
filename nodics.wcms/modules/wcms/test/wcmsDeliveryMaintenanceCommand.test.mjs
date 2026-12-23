/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module wcms/test/wcmsDeliveryMaintenanceCommand
 * @description Verifies private command input for individual and grouped Enterprise delivery decisions.
 * @owner wcms
 * @layer test
 * @override Add command acceptance cases here when the supported signed selection shape changes.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Readable } from 'node:stream';
import projection from '../../../../nodics.foundation/modules/nConfig/src/service/defaultDeploymentConfigurationProjectionService.js';
import { parseOptions, selections, projectMaintenance } from '../src/service/maintenance/defaultWcmsDeliveryMaintenanceCommand.mjs';

const common = ['--mode=preflight', '--environment=example', '--server=exampleServer'];
const item = { enterpriseCode: 'shop', releaseCode: 'project:policy', version: '0.0.0', checksum: 'a'.repeat(64), token: 'fixture.input' };
const input = value => Readable.from([value]);

test('a single selection takes the bearer solely from its private input', async () => {
    const options = parseOptions([...common, '--enterprise=shop', '--release=project:policy', '--version=0.0.0', '--checksum=' + item.checksum]);
    assert.deepEqual(await selections(options, input(item.token)), [item]);
    for (const extra of ['--tenant=other','--token=secret','--server=another','--url=https://localhost'])
        assert.throws(() => parseOptions([...common,extra]));
    assert.throws(() => parseOptions([...common,'--release=project:policy']));
});

test('grouped maintenance takes only original Enterprise selections and rejects repeated or ambiguous instructions', async () => {
    const options=parseOptions(common);
    assert.deepEqual(await selections(options,input(JSON.stringify([item]))),[item]);
    for (const batch of [[],[item,item],[{...item,tenant:'other'}],[{...item,enterpriseCode:'*'}],[{...item,token:''}]])
        await assert.rejects(selections(options,input(JSON.stringify(batch))));
    await assert.rejects(selections(options,Object.assign(input('token'),{isTTY:true})));
});

test('only a selected explicit release with exact pins reaches the maintenance window', t => {
    const source = { moduleName: 'project', sectionCode: 'policy', dataType: 'sample',
        version: item.version, checksum: item.checksum, selectionPolicy: 'EXPLICIT' };
    const snapshot = { dataReleaseSources: [source] };
    const read = t.mock.method(projection, 'read', () => snapshot);
    assert.equal(projectMaintenance({}, [item, { ...item, enterpriseCode: 'other' }]), snapshot);
    assert.deepEqual(read.mock.calls[0].arguments, [{ dataReleaseSources: [
        { moduleName: 'project', sectionCode: 'policy', dataType: 'sample',
            installer: 'RUNTIME_RECEIVER_APPROVALS', payloadName: 'runtimeReceiverApprovals.json' },
    ] }]);
    for (const rows of [[], [source, source], [{ ...source, version: '0.0.1' }], [{ ...source, checksum: 'b'.repeat(64) }],
        [{ ...source, selectionPolicy: 'DEFAULT' }], [{ ...source, sectionCode: 'other' }]]) {
        snapshot.dataReleaseSources = rows;
        assert.throws(() => projectMaintenance({}, [item]), /No matching explicit/);
    }
});
