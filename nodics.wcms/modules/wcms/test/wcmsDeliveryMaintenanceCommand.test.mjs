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
import { parseOptions, selections } from '../src/service/maintenance/defaultWcmsDeliveryMaintenanceCommand.mjs';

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
