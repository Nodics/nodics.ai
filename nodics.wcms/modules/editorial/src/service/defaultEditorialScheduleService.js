/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialScheduleService
 * @description Contributes Editorial scheduling intent to workflow/cronjob without executing a scheduler.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialScheduleService through the service loader using the same artifact name.
 */
module.exports = {
    /** Creates Process-owned trigger metadata for a future Editorial publication. */
    schedule: async function (request) {
        const owner = SERVICE.DefaultEditorialDraftCommandService;
        owner.authorize(request, 'editorial.publish.schedule');
        const input = request.editorial || {};
        const articleCode = (request.httpRequest?.params || request.params)?.articleCode ?? input.articleCode;
        if (typeof articleCode !== 'string' || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(articleCode) ||
            typeof input.publishAt !== 'string' || !Number.isFinite(Date.parse(input.publishAt)) ||
            (input.articleCode !== undefined && input.articleCode !== articleCode)) {
            throw new CLASSES.NodicsError('ERR_EDT_00006', 'Editorial schedule is invalid');
        }
        const article = await owner.root(request, articleCode);
        if (article.status !== 'APPROVED' || !Number.isSafeInteger(article.revision) || article.revision < 1 ||
            (input.revision !== undefined && input.revision !== article.revision) ||
            typeof article.workflowInstanceCode !== 'string' || !article.workflowInstanceCode ||
            !Array.isArray(article.siteCodes) || !article.siteCodes.length || article.siteCodes.length > 20) {
            throw new CLASSES.NodicsError('ERR_EDT_00006', 'Select the saved approved article revision and its original review');
        }
        await owner.verifyReferenceGroups(request, [owner.siteGroup(request, article.siteCodes)]);
        const defaultCode = 'editorial-publish-' + articleCode;
        return SERVICE.DefaultEditorialWorkflowAdapterService.createProcessTrigger(request, {
            code: input.triggerCode || defaultCode,
            definitionCode: input.definitionCode || 'editorialPublication',
            triggerType: 'CRON',
            ownerModule: 'editorial',
            cronJobCode: input.cronJobCode || defaultCode,
            status: 'ACTIVE',
            schedule: {
                runAt: input.publishAt,
                subject: { articleCode, articleRevision: article.revision, reviewInstanceCode: article.workflowInstanceCode,
                    enterpriseCode: request.authData.enterpriseCode || request.authData.entCode },
            },
        });
    }
};
