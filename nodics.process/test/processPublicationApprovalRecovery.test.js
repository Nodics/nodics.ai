/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.process/test/processPublicationApprovalRecovery.test
 * @description Exercises recovery of an existing waiting human task in the publication approval workflow.
 * @layer test
 * @owner nodics.process
 * @override Extend the nodics.process test fixtures and expectations when this owner contract changes.
 */

'use strict';

const assert = require('assert');

global.CLASSES = { NodicsError: class NodicsError extends Error {} };
global.SERVICE = {};

const approval = require('../modules/workflow/src/service/operation/defaultProcessPublicationApprovalService');

const instance = {
    code: 'cmsPublicationApproval-test',
    definitionCode: 'cmsPublicationApproval',
    version: 1,
    status: 'WAITING',
    currentNode: 'approval'
};
let created;
SERVICE.DefaultProcessTaskService = {
    get: async input => {
        assert.strictEqual(input.tenant, 'default');
        assert.deepStrictEqual(input.query, { instanceCode: instance.code });
        assert.strictEqual(input.options.skipItemCache, true);
        return { code: 'SUC_FIND_00000', count: 0, result: [] };
    }
};
SERVICE.DefaultProcessRuntimeLifecycleService = {
    requireVersion: async () => ({ status: 'PUBLISHED', graph: { nodes: [{ code: 'approval', type: 'TASK' }] } }),
    findNode: (graph, code) => graph.nodes.find(node => node.code === code),
    createTaskForNode: async (request, currentInstance, node, body) => {
        created = { request, currentInstance, node, body };
        return { code: body.taskCode, status: 'OPEN' };
    }
};

(async () => {
    const request = { tenant: 'default', authData: { serviceId: 'cms' } };
    const task = await approval.repairWaitingTask(request, instance);
    assert.strictEqual(task.status, 'OPEN');
    assert.strictEqual(created.body.taskCode, 'cmsPublicationApproval-test-approval');

    created = undefined;
    for (const status of ['OPEN', 'COMPLETED']) {
        const task = { code: 'existing', instanceCode: instance.code, status };
        SERVICE.DefaultProcessTaskService.get = async () => ({ code: 'SUC_FIND_00000', count: 1, result: [task] });
        assert.strictEqual(await approval.repairWaitingTask(request, instance), task);
        assert.strictEqual(created, undefined, 'an existing decision must never be duplicated');
    }
    for (const result of [
        { result: [] },
        { code: 'SUC_FIND_00000', count: 1, result: [] },
        { code: 'SUC_FIND_00000', count: 1, result: [{ code: 'existing', instanceCode: 'another' }] }
    ]) {
        SERVICE.DefaultProcessTaskService.get = async () => result;
        await assert.rejects(approval.repairWaitingTask(request, instance), /ERR_PROCESS_00028/);
        assert.strictEqual(created, undefined, 'unconfirmed reads must never authorize task creation');
    }

    console.log('Process publication approval recovery contract passed');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
