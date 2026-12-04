/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module media/data/init-v001/records/jobs/mediaReplicationRetryJobData
 * @description Contributes the Media-owned scheduled replication retry job for Cron execution.
 * @owner media
 * @layer data
 * @override Extend the Media Replication Retry Job dataset through its owner’s Init release and keep its CRON destination.
 */
module.exports = {
    record1: {
        code: 'mediaReplicationRetryJob',
        name: 'Media Replication Retry Job',
        description: 'Retries due failed media replication obligations for content, product, import, export, and custom media owners.',
        runOnNode: 'node0',
        runOnInit: false,
        active: false,
        logResult: true,
        jobDetail: {
            internal: {
                module: 'media',
                connectionName: 'cmsStaged',
                connectionType: 'abstract',
                method: 'POST',
                uri: '/publication/replication/retry-pending',
                body: {
                    batchSize: 100,
                    source: 'cronjob'
                },
                timeoutMs: 60000
            }
        },
        trigger: {
            expression: '0 */5 * * * *'
        },
        emails: [{
            email: 'nodics.framework@nodics.com'
        }],
        start: new Date('2026-01-01T00:00:00.000Z'),
        priority: 900,
        status: 'NEW',
        state: 'NEW'
    }
};
