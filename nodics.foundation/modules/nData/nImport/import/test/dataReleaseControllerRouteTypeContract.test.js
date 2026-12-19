/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module import/test/dataReleaseControllerRouteTypeContract
 * @description Verifies that route-owned Init, Core, and Sample catalogue endpoints preserve their data type before delegating to the release facade.
 * @layer test
 * @owner import
 * @override Project modules may add route-specific release catalogue tests, but must not allow fixed routes to return mixed release types.
 */

const assert = require('assert');
const controller = require('../src/controller/release/defaultDataReleaseController');

const observed = [];
const preflight = [];
global.FACADE = {
    DefaultDataReleaseFacade: {
        getCatalogue: request => {
            observed.push(request.dataType);
            return Promise.resolve({ code: 'SUC_IMP_00000', data: [] });
        },
        preflight: request => {
            preflight.push(request.releaseRequest);
            return Promise.resolve({ code: 'SUC_IMP_00000', data: [] });
        }
    }
};

(async function () {
    await controller.getInitCatalogue({ httpRequest: { query: {} } });
    await controller.getCoreCatalogue({ httpRequest: { query: {} } });
    await controller.getSampleCatalogue({ httpRequest: { query: {} } });
    await controller.getCatalogue({ httpRequest: { query: { dataType: 'core' } } });
    await controller.preflightInit({ httpRequest: { body: { releaseCodes: ['module:init'] } } });
    await controller.preflightCore({ httpRequest: { body: { releaseCodes: ['module:core'] } } });
    await controller.preflightSample({ httpRequest: { body: { releaseCodes: ['module:sample'] } } });

    assert.deepStrictEqual(observed, ['init', 'core', 'sample', 'core']);
    assert.deepStrictEqual(preflight.map(request => request.dataType), ['init', 'core', 'sample']);
    assert.deepStrictEqual(preflight.map(request => request.releaseCodes[0]), ['module:init', 'module:core', 'module:sample']);
    await verifyGovernedDispatch();
    console.log('Data release controller route type contract validated');
})().catch(error => {
    console.error(error);
    process.exit(1);
});

async function verifyGovernedDispatch() {
    const release = require('../src/service/release/defaultDataReleaseService');
    const owner = require('../../../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
    const secured = require('../../../../nRouter/src/service/request/defaultSecuredRequestPipelineService');
    const operation = require('../../../../nRouter/src/service/router/defaultRouterOperationService');
    const routes = require('../src/router/routers').import.dataReleases;
    const registered = Object.fromEntries(['preflightSample', 'executeSample', 'preflightInit', 'executeInit'].map(name => {
        const routeName = ('import_dataReleases_' + name).toLowerCase();
        return [routeName, { ...routes[name], active: true, moduleName: 'import', method: 'post', routerName: routeName }];
    }));
    let exposed = true, local = true, allowToken = true, authorizeTenant = true, alterActor = false;
    const auth = { principalType: 'human', tokenType: 'access', tenant: 'tenant-a',
        entCode: 'enterprise-a', loginId: 'operator', authVersion: 7, userGroups: ['userGroup'],
        permissions: ['import.release.validate', 'import.sample.run'] };
    const calls = [];
    global.CLASSES = {
        NodicsError: class extends Error {
            constructor(code, message) { super(message || code); this.code = code; }
        }
    };
    global.CONFIG = { get: key => ({
        apiExposure: { categories: { dataImport: { enabled: exposed } } },
        routeActionAuthorization: { enabled: true, strict: true },
        profile: { tenantProvisioning: { enabled: true } },
    })[key] };
    global.UTILS = { isBlank: value => value == null || value === '' };
    global.NODICS = { getRouter: (name, module) => module === 'import' && registered[name] };
    global.CONTROLLER = { DefaultDataReleaseController: controller };
    global.SERVICE = {
        DefaultDataReleaseService: release,
        DefaultModuleService: { isLocalModuleActive: module => module === 'import' && local },
        DefaultRequestHandlerPipelineService: owner,
        DefaultSecuredRequestPipelineService: secured,
        DefaultRouterOperationService: operation,
        DefaultAuthorizationProviderService: {
            authorizeToken: async ({ authToken, moduleName, router, authData }) => {
                assert.equal(authToken, 'operator.jwt.proof');
                assert.equal(moduleName, 'import');
                assert.ok(Object.values(registered).includes(router));
                assert.equal(authData, undefined);
                if (!allowToken) throw new Error('expired or revoked');
                return { code: 'SUC_SYS_00000', result: structuredClone(auth) };
            },
        },
        DefaultLoggerService: { inheritRequestPrivacy() {}, hasPrivateCaptureProtection: () => false },
        DefaultEnterpriseHandlerService: {
            ensureAuthenticatedEnterprise: async request => {
                assert.equal(request.tenant, auth.tenant);
                assert.equal(request.authData.entCode, auth.entCode);
                if (alterActor) request.authData.entCode = "foreign";
                return authorizeTenant;
            }
        },
    };
    global.FACADE = {
        DefaultDataReleaseFacade: Object.fromEntries(['preflight', 'execute'].map(mode => [mode, async request => {
            calls.push({ mode, request });
            return { code: 'SUC_IMP_00000', data: { dataType: request.releaseRequest.dataType } };
        }])),
    };
    const originalRequest = () => ({
        tenant: auth.tenant, entCode: auth.entCode, authData: structuredClone(auth),
        httpRequest: { headers: { authorization: 'Bearer operator.jwt.proof', 'x-enterprise-code': auth.entCode } },
    });
    const invoke = (extra = {}) => release.dispatchGovernedRelease({
        originalRequest: originalRequest(), authorization: 'Bearer operator.jwt.proof', dataType: 'sample',
        mode: 'preflight', releaseRequest: { releaseCodes: ['owner:sample'], expectedReleases: { 'owner:sample': '0.0.1' } },
        ...extra,
    });
    const denied = async (extra = {}) => assert.rejects(invoke(extra), { code: 'ERR_AUTH_00003' });

    assert.deepStrictEqual((await invoke()).data, { dataType: 'sample' });
    assert.deepStrictEqual(calls[0].request.authData, auth);
    const executionCode = 'releaseExecution_' + 'a'.repeat(64);
    await invoke({ mode: 'execute', idempotencyKey: 'setup:group:exact',
        releaseRequest: { releaseCodes: ['owner:sample'], continuation: true, executionCode } });
    assert.strictEqual(calls[1].request.httpRequest.headers['idempotency-key'], 'setup:group:exact');
    assert.strictEqual(calls[1].request.idempotencyKey, 'setup:group:exact');
    assert.strictEqual(calls[1].request.releaseRequest.executionCode, executionCode);
    const canonicalWhitespace = originalRequest();
    canonicalWhitespace.httpRequest.headers.authorization = 'bEaReR \t   operator.jwt.proof';
    assert.ok(await invoke({ originalRequest: canonicalWhitespace,
        authorization: canonicalWhitespace.httpRequest.headers.authorization }));

    const foreignTenant = originalRequest(); foreignTenant.tenant = 'other';
    await denied({ originalRequest: foreignTenant });
    const foreignEnterprise = originalRequest(); foreignEnterprise.httpRequest.headers['x-enterprise-code'] = 'other';
    await denied({ originalRequest: foreignEnterprise });
    const fabricatedGrants = originalRequest(); fabricatedGrants.authData.permissions.push('import.init.run');
    await denied({ originalRequest: fabricatedGrants });
    const conflictingAuth = originalRequest(); conflictingAuth.httpRequest.headers.Authorization = 'Bearer another.jwt.proof';
    await denied({ originalRequest: conflictingAuth });
    await denied({ authorization: 'Bearer another.jwt.proof' });
    allowToken = false; await denied(); allowToken = true;
    auth.principalType = 'service'; await denied(); auth.principalType = 'human';
    auth.tokenType = 'refresh'; await denied(); auth.tokenType = 'access';
    auth.userGroups = []; await denied(); auth.userGroups = ['userGroup'];
    auth.permissions = ['import.release.validate']; await denied({ mode: 'execute' });
    auth.permissions = ['import.core.run']; assert.ok(await invoke(), 'preflight retains the effective alternate route permission');
    exposed = false; await denied(); exposed = true;
    local = false; await denied(); local = true;
    authorizeTenant = false; await denied(); authorizeTenant = true;
    alterActor = true; await denied(); alterActor = false;
    registered.import_datareleases_preflightsample.active = false;
    await denied(); registered.import_datareleases_preflightsample.active = true;
    registered.import_datareleases_preflightsample.requestPrivacy = { sensitive: true };
    await denied(); delete registered.import_datareleases_preflightsample.requestPrivacy;
    await assert.rejects(invoke({ releaseRequest: { releaseCodes: ['owner:sample'], forceCurrent: true } }),
        { code: 'ERR_IMP_00003' });
    await assert.rejects(invoke({ releaseRequest: { releaseCodes: [] } }), { code: 'ERR_IMP_00003' });
    assert.equal(calls.length, 4);

    auth.permissions = ['import.release.validate', 'import.init.run'];
    const body = { releaseCodes: ['cms:cmsPublicationApproval'] };
    const typed = name => ({
        ...originalRequest(), moduleName: 'import', method: 'POST',
        router: registered[('import_dataReleases_' + name).toLowerCase()],
        releaseRequest: { ...body, dataType: 'init' },
        httpRequest: { headers: originalRequest().httpRequest.headers, body },
    });
    assert.equal(await release.verifiedDefinitionImport(typed('preflightInit')), true);
    assert.equal(await release.verifiedDefinitionImport(typed('executeInit'), 'executeInit'), true);
    await assert.rejects(release.verifiedDefinitionImport(typed('preflightInit'), 'executeInit'), { code: 'ERR_AUTH_00003' });
    const shadow = typed('executeInit');
    shadow.router = { ...shadow.router };
    await assert.rejects(release.verifiedDefinitionImport(shadow), { code: 'ERR_AUTH_00003' });
    const unsigned = typed('executeInit');
    delete unsigned.httpRequest.headers.authorization;
    await assert.rejects(release.verifiedDefinitionImport(unsigned), { code: 'ERR_AUTH_00003' });
    const changed = typed('executeInit');
    changed.releaseRequest.releaseCodes = ['cms:unselected'];
    await assert.rejects(release.verifiedDefinitionImport(changed), { code: 'ERR_AUTH_00003' });
    const actor = typed('executeInit');
    actor.authData.entCode = 'other-enterprise';
    await assert.rejects(release.verifiedDefinitionImport(actor), { code: 'ERR_AUTH_00003' });
    await invoke({ dataType: 'init', mode: 'execute', releaseRequest: body });
    const localRequest = calls.at(-1).request;
    assert.equal(await release.verifiedDefinitionImport(localRequest), true);
    allowToken = false;
    await assert.rejects(release.verifiedDefinitionImport(localRequest, 'executeInit'), { code: 'ERR_AUTH_00003' });
    allowToken = true;
    auth.permissions = ['import.release.validate'];
    await assert.rejects(release.verifiedDefinitionImport(typed('executeInit'), 'executeInit'), { code: 'ERR_AUTH_00003' });

    // Exercise the real CMS manifest and Workflow graph on the selected Process receiver.
    const path = require('node:path');
    const framework = path.resolve(__dirname, '../../../../../..');
    const cms = { name: 'cms', path: path.join(framework, 'nodics.wcms/modules/cms') };
    const workflowRoot = path.join(framework, 'nodics.process/modules/workflow');
    const definitionOwner = require(path.join(workflowRoot, 'src/service/definition/defaultProcessDefinitionContributionService'));
    const graph = require(path.join(workflowRoot, 'src/service/designer/defaultProcessGraphValidationService'));
    const nativeRoutes = require(path.join(workflowRoot, 'src/router/routers')).workflow.processDefinitions;
    const basePolicy = require('../config/properties').data.dataReleases;
    const workflowPolicy = require(path.join(workflowRoot, 'config/properties')).data.dataReleases;
    const importPolicy = { ...basePolicy, installers: { ...basePolicy.installers, ...workflowPolicy.installers } };
    const baseGet = CONFIG.get;
    CONFIG.get = key => ({ data: { dataReleases: importPolicy },
        runtimeRole: { code: 'PROCESS', publication: 'OPERATIONAL' },
        apiExposure: { categories: { dataImport: { enabled: true }, processManagement: { enabled: true } } },
    })[key] || baseGet(key);
    NODICS.getRawModule = name => name === 'cms' && cms;
    const originalRouter = NODICS.getRouter;
    NODICS.getRouter = (key, moduleName) => moduleName === 'workflow' ? registered[key] : originalRouter(key, moduleName);
    for (const [name, route] of Object.entries(nativeRoutes)) {
        const key = ('workflow_processDefinitions_' + name).toLowerCase();
        registered[key] = { ...route, moduleName: 'workflow', active: true, method: route.method.toLowerCase() };
    }
    SERVICE.DefaultProcessGraphValidationService = graph;
    SERVICE.DefaultProcessDefinitionLifecycleService = { findDefinition: async () => undefined };
    SERVICE.DefaultProcessDefinitionContributionService = definitionOwner;
    let deploymentChecks = 0;
    SERVICE.DefaultProcessActionAdapterRegistryService = { reviewDeployedActions: async () => { deploymentChecks++; return []; } };
    const deployed = { ...release, discoveryOwners: () => [
        { moduleName: 'cms', sections: ['cmsPublicationApproval'], processOnly: true, requiresActionApproval: true }
    ] };
    const source = deployed.discoverManifestRelease({ moduleName: 'cms', sectionCode: 'cmsPublicationApproval' }, 'init');
    assert.equal(source.invalidManifest, undefined);
    source.tenant = auth.tenant;
    auth.userGroups = ['userGroup', 'runtimeConfigAdminUserGroup'];
    auth.permissions = ['import.init.run', 'process.definition.create', 'process.definition.publish'];
    await deployed.assertDeployedProcessReleases(typed('executeInit'), [source], 'executeInit');
    assert.equal(deploymentChecks, 0);
    auth.permissions.pop();
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), [source], 'executeInit'), { code: 'ERR_AUTH_00003' });
    auth.permissions.push('process.definition.publish');
    const originalChecksum = source.checksum;
    source.checksum = 'a'.repeat(64);
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), [source]), /changed after selection/);
    source.checksum = originalChecksum;
    const correctInstaller = source.installer;
    source.installer = 'PROCESS_TRIGGER';
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), [source]), /outside the approved action scope/);
    assert.equal(deploymentChecks, 1);
    source.installer = correctInstaller;
    await assert.rejects(deployed.assertDeployedProcessReleases({}, [source]), /outside the approved action scope/);
    assert.equal(deploymentChecks, 2);

    // Use Digital's actual Init files. Only the inactive rows pass the receiver's existing authoring rights.
    const digital = {name: 'digitalCore', path: path.join(framework, 'nodics.commerce/modules/digitalCommerce/modules/digitalCore')};
    const cronRoot = path.join(framework, 'nodics.process/modules/cronjob');
    CLASSES.CronJobError = CLASSES.NodicsError;
    NODICS.getRawModule = name => name === digital.name ? digital : cms;
    NODICS.getActiveModules = () => ['workflow', 'cronjob'];
    NODICS.getModule = name => ({rawSchema: name === 'workflow' ?
        {processTrigger: {model: true}} : {cronJob: {model: true}}});
    SERVICE.DefaultSchemaAuthoringPolicyService = {describe: () => ({authoringAllowed:true})};
    const nativeCreate = require(path.join(cronRoot, 'src/router/routers')).cronjob.scheduleDrafts.create;
    const routerFor = NODICS.getRouter;
    NODICS.getRouter = (key, moduleName) => key === 'cronjob_scheduledrafts_create' && moduleName === 'cronjob' ?
        {...nativeCreate, active: true, moduleName, method: 'post'} : routerFor(key, moduleName);
    const sections = ['couponReminderTrigger', 'couponReminderSchedule'];
    deployed.discoveryOwners = () => [{moduleName: digital.name, sections, processOnly: true, requiresActionApproval: true}];
    const drafts = sections.map(sectionCode => ({moduleName: digital.name, sectionCode}))
        .map(id => deployed.discoverManifestRelease(id, 'init'));
    for (const draft of drafts) draft.tenant = auth.tenant;
    body.releaseCodes = drafts.map(draft => draft.releaseCode);
    auth.permissions.push('cronjob.lifecycle.manage', 'process.trigger.manage');
    const triggerRoute = require(path.join(workflowRoot, 'src/router/routers')).workflow.processOperations.createTrigger;
    registered.workflow_processoperations_createtrigger = {...triggerRoute, active:true, moduleName:'workflow', method:'post'};
    let definitionOwnerCode = digital.name;
    const lifecycle = require(path.join(workflowRoot, 'src/service/operation/defaultProcessRuntimeLifecycleService'));
    SERVICE.DefaultProcessRuntimeLifecycleService = {...lifecycle,
        requireDefinition: async () => ({status:'PUBLISHED', contributionOwner:definitionOwnerCode}),
        requireTrigger: async (_request, code) => ({code, triggerType:'CRON', ownerModule:definitionOwnerCode, active:false, status:'DRAFT',
            cronJobCode:'digitalCouponExpiryReminderJob'})};
    const cron = require(path.join(cronRoot, 'src/service/cronjob/defaultCronJobScheduleDraftService'));
    let targets = [{code:'expiryReminder', context:{}, triggerCode:'digitalCouponExpiryReminderTrigger', runOnNode:'node0', expressions:['0 0 * * * *']}];
    SERVICE.DefaultCronJobScheduleDraftService = {...cron, targets: async () => targets};
    await deployed.assertDeployedProcessReleases(typed('executeInit'), drafts, 'executeInit');
    auth.permissions.pop();
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), drafts), {code:'ERR_AUTH_00003'});
    auth.permissions.push('process.trigger.manage');
    definitionOwnerCode = 'otherOwner';
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), drafts), {code:'ERR_PROCESS_00014'});
    definitionOwnerCode = digital.name;
    // Keep the real release, typed authorization, Cron review, run binding and schema operation.
    const initializer = require('../src/service/system/defaultSystemDataImportInitializerService');
    const processor = require('../src/service/process/model/defaultModelImportProcessService');
    SERVICE.DefaultModelImportProcessService = processor;
    const schedule = drafts[1];
    const declared = deployed.inactiveWorkflowDraft(schedule);
    const saved = [], statuses = [];
    const jobService = SERVICE.DefaultCronJobService = {
        saveAll: async operation => {
            assert.equal(operation.options.insertOnly, true);
            saved.push(...operation.models);
            return {code: 'SUC_SAVE_00000', result: operation.models};
        }
    };
    let beforeSave = () => {};
    const writer = SERVICE.DefaultDataReleaseService = {
        ...deployed,
        validateReleaseTargets: async () => {},
        operationReleases: async () => [{releaseCode: schedule.releaseCode, status: 'NOT_INSTALLED'}],
        recordInstallation: async (_plan, _release, _run, status) => { statuses.push(status); },
        resolveCompositionSources: async () => [schedule],
        createImportRequest: () => ({tenant: auth.tenant, dataReleasePlan:[schedule], modules:[digital.name], options:{}}),
    };
    SERVICE.DefaultImportService = {
        importInitData: async input => {
            input.dataType = 'init';
            initializer.initImportRun(input);
            const header = {
                options: {moduleName:'cronjob', schemaName:'cronJob', dataFilePrefix:declared.dataFilePrefix,
                    insertOnly:true, operation:'saveAll'}, rawSchema:{definition:{start:{type:'date'}}}
            };
            const operation = {tenant: input.tenant, options:{insertOnly:true},
                models:processor.normalizeModelsForSchema(header, structuredClone(declared.rows))};
            beforeSave(input, operation);
            const result = await processor.executeAdmittedSchemaOperation({...input, header}, operation, jobService);
            input.importRun.summary.recordsSucceeded = processor.readSchemaOperationResult(result, 'saveAll', true).length;
            input.importRun.status = 'COMPLETED';
            return result;
        }
    };
    const execute = () => writer.executePreparedPlan(typed('executeInit'),
        {tenant:auth.tenant, dataType:'init', releases:[schedule]});
    await assert.rejects(writer.insertReviewedDraft({}, {}, jobService), {code:'ERR_IMP_00003'});
    const originalTargets = structuredClone(targets);
    for (const change of [
        input => { input.importRun = {}; },
        (_, op) => { op.models[0].priority++; },
        (_, op) => { op.options.insertOnly = false; },
        (_, op) => { op.tenant = 'other'; },
        () => { targets[0].code = 'replacement'; },
        () => { targets = []; },
        () => { allowToken = false; },
    ]) {
        beforeSave = change;
        await assert.rejects(execute(), error => ['ERR_JOB_00009','ERR_AUTH_00003','ERR_IMP_00003'].includes(error.code));
        assert.equal(statuses.at(-1), 'FAILED');
        targets = structuredClone(originalTargets);
        allowToken = true;
    }
    assert.equal(saved.length, 0);
    beforeSave = () => {};
    assert.equal((await execute()).code, 'SUC_IMP_00000');
    assert.equal(statuses.at(-1), 'CURRENT');
    assert.equal(saved.length, 1);
    const [job] = saved;
    const receipt = job.jobDetail.scheduleDraft;
    assert.deepEqual({...job, jobDetail:declared.rows[0].jobDetail, start:job.start.toISOString()}, declared.rows[0]);
    assert.equal(receipt.definitionDigest, cron.definitionDigest(job));
    assert.equal(receipt.targetCode, targets[0].code);
    assert.equal(receipt.actor, auth.loginId);
    assert.equal(receipt.tenantCode, auth.tenant);
    assert.equal(receipt.enterpriseCode, auth.entCode);
    assert.equal(declared.rows[0].jobDetail.scheduleDraft, undefined);
    const registry = SERVICE.DefaultProcessActionAdapterRegistryService;
    registry.reviewDeployedActions = async () => [{moduleName:'foreign'}];
    await assert.rejects(execute(), /outside the approved action scope/);
    registry.reviewDeployedActions = async () => [{moduleName:digital.name}];
    assert.deepEqual((await writer.preflightPrerequisitePlan(typed('executeInit'), {releases:[schedule]}))
        .get(schedule).models[0].jobDetail, job.jobDetail);
    registry.reviewDeployedActions = async () => [];
    deployed.discoveryOwners = () => [{moduleName:digital.name, sections, processOnly:true, requiresActionApproval:false}];
    const direct = deployed.discoverManifestRelease(schedule, 'init');
    direct.tenant = auth.tenant;
    assert.deepEqual((await deployed.preflightPrerequisitePlan(typed('executeInit'), {releases:[direct]}))
        .get(direct).models[0].jobDetail, job.jobDetail);
    assert.equal(saved.length, 1);
    targets = [];
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), drafts), {code:'ERR_JOB_00009'});
    const triggerDraft = deployed.inactiveWorkflowDraft(drafts[0]);
    await assert.rejects(triggerDraft.owner.assertInactiveDraftImport(typed('executeInit'), digital.name,
        [{...triggerDraft.rows[0], active:true}]), {code:'ERR_PROCESS_00014'});
    const cronDraft = deployed.inactiveWorkflowDraft(drafts[1]);
    await assert.rejects(cronDraft.owner.assertInactiveDraftImport(typed('executeInit'), digital.name,
        [{...cronDraft.rows[0], runOnInit:true}]), {code:'ERR_JOB_00009'});
    SERVICE.DefaultProcessActionAdapterRegistryService.reviewDeployedActions = async () => {throw new Error('revoked')};
    await assert.rejects(deployed.assertDeployedProcessReleases(typed('executeInit'), drafts), /revoked/);


}
