/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module backoffice/test/backofficeOperationalReadinessService
 * @description Validates deployment configuration invariants and stable READY, DEGRADED, and NOT_READY
 *   operational assessment.
 * @layer test
 * @owner backoffice
 * @override Extend the backoffice test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
let registry = require('../config/properties').backofficeRegistry;
let bootstrapIdentity = {
    source: 'localSample',
    adminPassword: 'local-admin-password-12345',
};
let defaultAuthDetail = {
    apiKey: 'local-runtime-api-key-with-at-least-thirty-two-characters',
};
let tooling = {
    acceptance: {
        platformCommand: "acceptance:local",
        browserValidation: {
            enabled: true,
            reason: 'Local validation can run browser smoke checks against developer-visible applications.'
        }
    }
};
global.CONFIG = { get: key => key === 'backofficeRegistry' ? registry :
    key === 'bootstrapIdentity' ? bootstrapIdentity :
        key === 'defaultAuthDetail' ? defaultAuthDetail :
            key === 'runtimeRole' ? { code: 'arbitrary-host', publication: 'OPERATIONAL' } :
                key === 'tooling' ? tooling :
                    key === 'search' ? { default: { options: { enabled: false, fallback: false, engine: 'elastic' } },
                        discoveryProjection: { options: { enabled: true } } } : undefined };
let readinessContributor;
let publishedAlerts = [];
let auditEvents = [];
let publishedEvents = [];
const operator = { loginId: 'operator', tenant: 'default', entCode: 'default', principalType: 'human', tokenType: 'access',
    userGroups: ['runtimeConfigAdminUserGroup'], permissions: ['waste.review.queue.read'] };
const readiness = require('../../../../nodics.accelerators/modules/waste/modules/eWaste/src/router/routers').eWaste.experience.acceptanceReadiness;
global._ = require('lodash');
global.SERVICE = {
    DefaultSecuredRequestPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultSecuredRequestPipelineService'),
    DefaultRequestHandlerPipelineService: require('../../../../nodics.foundation/modules/nRouter/src/service/request/defaultRequestHandlerPipelineService'),
    DefaultDeploymentModuleOwnershipService: {
    functionalModuleReceiver: () => ({ server: 'waste' }),
    receiverRoutes: () => [{ definition: readiness, route: readiness, exposure: { default: { enabled: true } } }],
    runtimePlacements: () => [
    { projectCode: 'test-project', environmentCode: 'kickoffLocal', serverCode: 'platformServer', instanceCode: 'platformServer:backoffice', modules: ['backoffice'] },
    { projectCode: 'test-project', environmentCode: 'kickoffLocal', serverCode: 'processServer', instanceCode: 'processServer:workflow', modules: ['workflow'] }
] }, AuditPublisher: { record: () => Promise.resolve(true) },
    DefaultBackofficeReadinessEvidenceService: { loadAcknowledgements: async () => true, findAcknowledgement: () => undefined,
        recordSnapshot: async (request, snapshot) => ({ ...snapshot, durable: true, evidenceCode: 'test-snapshot', history: [] }) },
    DefaultBackofficeAuditService: { record: event => { auditEvents.push(event); return Promise.resolve(event); } },
    AlertPublisher: { record: event => { publishedAlerts.push(event); return Promise.resolve(true); } },
    DefaultEventService: { publish: event => { publishedEvents.push(event); return Promise.resolve(true); } },
    DefaultBackofficeApplicationInitializationService: {
        applicationTargetBinding: (connectionName, moduleName) => {
            assert.strictEqual(connectionName, 'wcmsStaged');
            assert.strictEqual(moduleName, 'import');
            return { connectionName: 'wcmsStagedServer', targetAuthority: { server: 'wcmsStagedServer', publication: 'STAGED' } };
        },
        status: async profileCode => ({
        profileCode: profileCode,
        applicationCode: 'circa',
        siteCode: 'circaSite',
        releaseCode: 'circa.ewaste:site',
        capability: {
            businessStatus: 'ONLINE',
            blockers: [],
            approvalDiagnostic: { status: 'APPROVED', message: 'Publication approval is complete.' },
            publicationSummary: { online: 'ONLINE', approval: 'APPROVED', media: 'READY' },
            nextAction: 'Monitor Online readiness'
        }
    }) },
    DefaultBackofficeDiscoveryService: { getDiagnostics: () => ({ attempts: 2, successes: 2, failures: 0,
        lastSuccessAt: '2026-09-24T00:00:00.000Z', activeSnapshots: 2, inflight: 0 }) },
    DefaultMediaOperationalReadinessService: { readiness: async () => ({
        contractVersion: 1,
        businessStatus: 'READY',
        summary: {
            providerAvailable: true,
            referenceProviderAvailable: true,
            cleanupProviderAvailable: true,
            mediaCount: 3,
            incompleteMetadataCount: 0,
            missingPhysicalCount: 0,
            referenceCount: 2,
            brokenReferenceCount: 0,
            cleanupCandidateCount: 0,
            draftCleanupStatus: 'OWNER_POLICY_REVIEW_REQUIRED',
            rejectedDraftCleanupStatus: 'OWNER_POLICY_REVIEW_REQUIRED',
            acceptedEvidenceRetentionStatus: 'RETAIN_WITH_APPROVED_ASSET_EVIDENCE',
        },
        blockers: [],
    }) },
    DefaultSearchConfigurationService: { getSearchReadiness: () => true, readiness: () => ({
        contractVersion: 1,
        businessStatus: 'READY',
        source: 'NSEARCH_CONFIGURATION',
        summary: {
            runtimeRole: 'PLATFORM',
            engine: 'elastic',
            readSourcePolicy: 'SEARCH_ENGINE',
            configuredModuleCount: 1,
            enabledModuleCount: 1,
            defaultSearchEnabled: false,
            defaultFallbackEnabled: false,
            initializedEngineCount: 1,
            inactiveEngineCount: 0,
            indexFreshness: 'OBSERVED',
            projectionFreshness: 'OWNER_REFRESH_AVAILABLE',
            axisConfigurationVisible: true,
            configurationRoute: '/discovery',
            repairActions: [
                { action: 'REFRESH_SEARCH_ENGINE', operation: 'search.refreshEngines', label: 'Refresh search engine', available: true },
                { action: 'REBUILD_SEARCH_INDEX', operation: 'search.index.rebuild', label: 'Rebuild search index', available: true },
            ],
        },
        blockers: [],
    }) },
    DefaultCopilotKnowledgeRuntimeService: { readiness: () => ({
        businessStatus: 'READY', retrievalEnabled: true, ingestionEnabled: true, sourceRegistryEnabled: true,
        sourceCount: 2, enabledSourceCount: 1, indexedSourceCount: 1, notIndexedSourceCount: 0,
        failedSourceCount: 0, lastRefreshAt: '2026-09-24T00:00:00.000Z', blockers: []
        , providerConfigured: true, enabledProviderCount: 1, selectedProviderCode: 'mock',
        modelConfigured: true, modelName: 'mock'
    }) },
    DefaultHealthService: { registerReadinessContributor: (name, contributor) => {
    assert.strictEqual(name, 'backofficeOperationalConfiguration'); readinessContributor = contributor;
} } };
const service = require('../src/service/operations/defaultBackofficeOperationalReadinessService');
service.init();
assert.strictEqual(readinessContributor.required, true);
assert.strictEqual(readinessContributor.check(), true);
assert.strictEqual(service.validateConfiguration().valid, true);
let ready = service.assess({ store: { available: true, metrics: {} }, availability: { queued: 0, metrics: {} }, discovery: {}, security: {} });
assert.strictEqual(ready.state, 'READY');
let degraded = service.assess({ store: { available: true, metrics: { errors: 1 } }, availability: { queued: 0,
    metrics: { attempts: 10, failures: 3 } }, discovery: { attempts: 10, failures: 3 }, security: { throttled: 1 } });
assert.strictEqual(degraded.state, 'DEGRADED');
assert(degraded.alerts.includes('REGISTRY_STORE_ERRORS'));
assert(degraded.alerts.includes('AVAILABILITY_FAILURE_RATE'));
assert(degraded.alerts.includes('DISCOVERY_FAILURE_RATE'));
assert(degraded.alerts.includes('ADMIN_REFRESH_THROTTLED'));
let originalStore = registry.store;
registry.store = Object.assign({}, originalStore, { mode: 'memory' });
registry.operations.requireDistributedStore = true;
assert.strictEqual(service.assess({ store: { available: true, metrics: {} } }).state, 'NOT_READY');
assert(service.validateConfiguration().failures.includes('DISTRIBUTED_STORE_REQUIRED'));
registry.operations.requireDistributedStore = false;
registry.store = originalStore;
assert.strictEqual(service.assess({ store: { available: false, metrics: {} } }).state, 'NOT_READY');
assert.strictEqual(service.assess({ store: { available: true, metrics: {} }, availability: { queued: 0, metrics: {} },
    discovery: {}, security: {} }).state, 'READY', 'provider recovery must restore readiness when alerts clear');
let originalThreshold = registry.operations.thresholds.availabilityFailurePercent;
registry.operations.thresholds.availabilityFailurePercent = 101;
assert(service.validateConfiguration().failures.includes('OPERATION_THRESHOLD_INVALID'));
registry.operations.thresholds.availabilityFailurePercent = originalThreshold;
let startupReport = service.startupValidationReport();
assert.strictEqual(startupReport.state, 'NEEDS_ATTENTION');
assert.strictEqual(startupReport.summary.warnings, 3);
assert.strictEqual(startupReport.bootstrapChecks.total, 3);
assert.strictEqual(startupReport.bootstrapChecks.ready, 3);
assert.strictEqual(startupReport.bootstrapChecks.missing, 0);
assert(startupReport.bootstrapChecks.checks.some(check => check.code === 'BOOTSTRAP_ADMIN_PASSWORD_PRESENT'));
assert(startupReport.findings.some(finding => finding.code === 'LOCAL_SAMPLE_ADMIN_PASSWORD'));
assert(startupReport.findings.some(finding => finding.propertyPath === 'defaultAuthDetail.apiKey'));
let sampleKeyFinding = startupReport.findings.find(finding => finding.propertyPath === 'defaultAuthDetail.apiKey');
assert.strictEqual(sampleKeyFinding.repair.available, true);
assert.strictEqual(sampleKeyFinding.repair.operation, 'runtimeConfiguration.update');
assert.strictEqual(sampleKeyFinding.repair.actionCode, 'ROTATE_DEFAULT_CONFIGURATION');
assert.strictEqual(sampleKeyFinding.repair.eligibility, 'MANUAL');
assert.strictEqual(sampleKeyFinding.repair.requiresConfirmation, true);
assert.strictEqual(startupReport.summary.acknowledged, 0);
// Durable acknowledgement and restart/failure behavior are exercised in backofficeReadinessEvidence.test.js.
assert(!JSON.stringify(startupReport).includes(defaultAuthDetail.apiKey));
assert(!JSON.stringify(startupReport).includes(bootstrapIdentity.adminPassword));
let originalAdminPassword = bootstrapIdentity.adminPassword;
bootstrapIdentity.adminPassword = '';
let missingBootstrapReport = service.startupValidationReport();
assert.strictEqual(missingBootstrapReport.bootstrapChecks.missing, 1);
assert.strictEqual(missingBootstrapReport.state, 'NOT_READY');
assert(missingBootstrapReport.bootstrapChecks.checks.some(check => check.code === 'BOOTSTRAP_ADMIN_PASSWORD_PRESENT' && check.state === 'MISSING'));
bootstrapIdentity.adminPassword = originalAdminPassword;
let originalRequiredProperties = registry.operations.startupValidation.requiredProperties;
registry.operations.startupValidation.requiredProperties = [{
    code: 'MISSING_TEST_PROPERTY',
    owner: 'testModule',
    ownerType: 'TEST',
    path: 'missing.required.value',
    message: 'A required test property is missing.',
    action: 'Configure the missing test value.'
}];
let missingReport = service.startupValidationReport();
assert.strictEqual(missingReport.state, 'NOT_READY');
assert(missingReport.findings.some(finding => finding.code === 'MISSING_TEST_PROPERTY'));
let missingFinding = missingReport.findings.find(finding => finding.code === 'MISSING_TEST_PROPERTY');
assert.strictEqual(missingFinding.repair.available, true);
assert.strictEqual(missingFinding.repair.actionCode, 'UPDATE_REQUIRED_CONFIGURATION');
registry.operations.startupValidation.requiredProperties = originalRequiredProperties;

async function validateDeliveryAndProductionPolicy() {
    let moduleInvocationCalls = [];
    let originalModuleService = global.SERVICE.DefaultModuleService;
    let originalEWasteReadinessService = global.SERVICE.DefaultEWasteAcceptanceReadinessService;
    global.SERVICE.DefaultModuleService = { invokeModule: async descriptor => {
        assert.deepEqual(descriptor.secureTransport, { required: true });
        assert.strictEqual(descriptor.followRedirects, false);
        moduleInvocationCalls.push(descriptor);
        if (descriptor.moduleName === 'eWaste') return SERVICE.DefaultEWasteAcceptanceReadinessService.readiness(descriptor.request);
        return [{ releaseCode: 'circa.ewaste:sample', moduleName: 'circa.ewaste',
            displayName: 'Circa sample release',
            readiness: { businessStatus: 'PREPARED_STAGED', blockers: [] } }];
    } };
    global.SERVICE.DefaultEWasteAcceptanceReadinessService = { readiness: () => ({
        contractVersion: 1,
        businessStatus: 'READY',
        summary: {
            telegramChannelConfigured: true,
            customerAccountLinkReady: true,
            imageAnalysisConfigured: true,
            manualReviewFallbackReady: true,
            draftPhotoRetentionStatus: 'CUSTOMER_DRAFT_UNTIL_SUBMIT_OR_REPLACE',
            rejectedDraftCleanupStatus: 'OWNER_POLICY_REVIEW_REQUIRED',
            acceptedEvidenceRetentionStatus: 'RETAIN_WITH_APPROVED_ASSET_EVIDENCE',
            acceptScenarioReady: true,
            rejectScenarioReady: true,
        },
        blockers: [],
        nextAction: 'Circa/eWaste acceptance readiness is clear.'
    }) };
    let aggregateReport = await service.operationalReadinessReport({ authData: operator, tenant: 'default', httpRequest: { headers: { authorization: 'Bearer operator-token' } } }, {
        startupValidation: missingReport,
        modules: { backoffice: [{ instanceId: 'platformServer:backoffice', moduleName: 'backoffice', state: 'ACTIVE',
            environment: 'kickoffLocal', server: 'platformServer', node: 'default',
            runtimeRole: { code: 'PLATFORM', roles: ['PLATFORM'], publication: 'OPERATIONAL' } }],
            workflow: [{ instanceId: 'processServer:workflow', moduleName: 'workflow', state: 'UP',
                environment: 'kickoffLocal', server: 'processServer', node: 'default' }] },
        availability: { backoffice: { state: 'UP' }, workflow: { state: 'UP' } },
        documentationSources: [{ id: 'framework.docs', label: 'Framework docs', type: 'CMS', route: '/docs/framework' }],
        documentationPublication: { bySourceId: { 'framework.docs': { readiness: 'READY', ready: true } } },
        applicationInitializationProfiles: [{ code: 'circaewaste', title: 'Circa eWaste',
            dataPackages: [{ code: 'circa.ewaste:sample', dataType: 'sample', targetServer: 'wcmsStaged', targetRuntimeRole: 'WCMS_STAGED' }] }]
    });
    assert.strictEqual(aggregateReport.contractVersion, 1);
    assert.strictEqual(aggregateReport.state, 'NOT_READY');
    assert.strictEqual(aggregateReport.summary.latestSnapshot.state, 'NOT_READY');
    assert.strictEqual(aggregateReport.summary.latestSnapshot.durable, true);
    assert(Array.isArray(aggregateReport.summary.timeline));
    assert(Array.isArray(aggregateReport.summary.recoveryMatrix));
    assert(aggregateReport.summary.recoveryMatrix.length >= 9);
    assert(aggregateReport.summary.recoveryMatrix.some(lane => lane.key === 'runtimeCommunication'
        && lane.label === 'Verify runtimes'));
    assert(aggregateReport.summary.recoveryMatrix.some(lane => lane.key === 'imports'
        && lane.label === 'Import data'
        && lane.route === '/operations/imports-exports'
        && lane.state === 'READY'));
    assert(aggregateReport.summary.recoveryMatrix.some(lane => lane.key === 'publishing'
        && lane.route === '/setup-accelerators'));
    assert(aggregateReport.summary.recoveryMatrix.some(lane => lane.key === 'approval'
        && lane.label === 'Complete approvals'
        && lane.route === '/process/tasks'));
    assert(aggregateReport.summary.recoveryMatrix.some(lane => lane.key === 'acceptance'
        && lane.label === 'Capture validation evidence'
        && lane.issueCodes.includes('BROWSER_VALIDATION_EVIDENCE_REQUIRED')
        && lane.repairActions.some(action => action.includes('tooling.acceptance.browserValidation'))));
    assert(aggregateReport.summary.timeline.some(item => item.eventType === 'backoffice.operationalReadiness.snapshot'
        && item.state === 'NOT_READY'));
    assert(auditEvents.some(event => event.eventType === 'backoffice.operationalReadiness.snapshot'
        && event.reasonCode === 'NOT_READY'));
    assert(aggregateReport.sections.some(section => section.key === 'imports'
        && section.businessStatus === 'READY'
        && section.summary.releaseCount === 1
        && section.summary.releaseGroups.some(group => group.code === 'DATA_RELEASE'
            && group.releaseCount === 1)
        && section.summary.operatorCommands.includes('Validate blocked release group')));
    assert.strictEqual(moduleInvocationCalls[0].moduleName, 'import');
    assert.strictEqual(moduleInvocationCalls[0].apiName, '/sample');
    assert.strictEqual(moduleInvocationCalls[0].connectionName, 'wcmsStagedServer');
    assert.deepStrictEqual(moduleInvocationCalls[0].targetAuthority, { server: 'wcmsStagedServer', publication: 'STAGED' });
    assert.strictEqual(moduleInvocationCalls[0].header.Authorization, 'Bearer operator-token');
    assert(aggregateReport.sections.some(section => section.key === 'publishing'
        && section.businessStatus === 'READY'
        && section.summary.onlineCount === 1));
    let publicationDiagnosticsSection = service.publishingSection({ statuses: [{
        profileCode: 'frameworkdocs',
        applicationCode: 'axis',
        siteCode: 'nodicsDocumentationSite',
        releaseCode: 'contentPack:nodicsDocumentation',
        capability: {
            businessStatus: 'NEEDS_ATTENTION',
            publicationDiagnostic: {
                status: 'PUBLICATION_FAILED',
                severity: 'REPAIR_REQUIRED',
            },
            blockers: [{
                code: 'PUBLICATION_FAILED',
                severity: 'REPAIR_REQUIRED',
                source: 'CMS_PUBLICATION',
                ownerType: 'PUBLICATION',
                action: 'Retry publication',
                message: 'Publication failed before reaching Online.',
                publicationDiagnostic: { status: 'PUBLICATION_FAILED', failureCode: 'ACTIVATION_FAILED' },
                repair: { available: true, operation: 'cmsPublicationBaseline.initiate',
                    action: 'RETRY_PUBLICATION', label: 'Retry publication' }
            }],
        }
    }], errors: [] });
    assert.strictEqual(publicationDiagnosticsSection.businessStatus, 'NEEDS_ATTENTION');
    assert.strictEqual(publicationDiagnosticsSection.summary.publicationStatusCounts.PUBLICATION_FAILED, 1);
    assert(publicationDiagnosticsSection.blockers.some(blocker => blocker.source === 'CMS_PUBLICATION'
        && blocker.publicationDiagnostic.status === 'PUBLICATION_FAILED'
        && blocker.repair.action === 'RETRY_PUBLICATION'));
    assert(aggregateReport.sections.some(section => section.key === 'approval'
        && section.businessStatus === 'READY'
        && section.summary.pendingApprovalCount === 0
        && section.summary.approvalStatusCounts.APPROVED === 1
        && section.summary.operatorCommands.includes('If missing, refresh publication status and Process runtime')));
    assert(aggregateReport.sections.some(section => section.key === 'media'
        && section.businessStatus === 'READY'
        && section.summary.readyOrNotRequiredCount === 1
        && section.summary.mediaStateCounts.READY === 1
        && section.summary.ownerProviderAvailable === true
        && section.summary.mediaObjectCount === 3
        && section.summary.brokenReferenceCount === 0
        && section.summary.cleanupReviewRoute === '/media/cleanup-candidates'
        && section.summary.operatorCommands.includes('Reconcile product or content references')));
    let mediaOwnerBlockerSection = await service.mediaSection({ statuses: [], errors: [] }, {
        mediaQuery: { code: 'broken' }
    });
    assert.strictEqual(mediaOwnerBlockerSection.summary.ownerProviderAvailable, true);
    assert(aggregateReport.sections.some(section => section.key === 'eWasteAcceptance'
        && section.businessStatus === 'READY'
        && section.summary.telegramChannelConfigured === true
        && section.summary.acceptScenarioReady === true
        && section.summary.rejectScenarioReady === true));
    assert(aggregateReport.sections.some(section => section.key === 'search'
        && section.businessStatus === 'READY'
        && section.summary.runtimeRole === 'PLATFORM'
        && section.summary.readSourcePolicy === 'SEARCH_ENGINE'
        && section.summary.renderingPolicy === 'SEARCH_ENGINE'
        && section.summary.ownerProviderAvailable === true
        && section.summary.axisConfigurationVisible === true
        && section.summary.repairActions.some(action => action.operation === 'search.index.rebuild')
        && section.summary.enabledModuleCount === 1
        && section.summary.discoveryAttempts === 2));
    assert(aggregateReport.sections.some(section => section.key === 'assistant'
        && section.businessStatus === 'READY'
        && section.summary.providerAvailable === true
        && section.summary.indexedSourceCount === 1
        && section.summary.providerConfigured === true
        && section.summary.modelConfigured === true
        && section.summary.operatorCommands.includes('Trigger indexing')));
    assert(aggregateReport.sections.some(section => section.key === 'documentation'
        && section.businessStatus === 'READY'
        && section.summary.sourceReadinessCounts.READY === 1
        && section.summary.onlineSourceCount === 1
        && section.summary.operatorCommands.includes('Trigger documentation indexing')));
    for (const change of [{ authorized: false }, { stale: true }, { mediaDependencies: { qualified: false } },
        { readiness: 'WITHDRAWN' }, { available: false }]) {
        const section = service.documentationSection([{ id: 'docs', type: 'CMS' }],
            { bySourceId: { docs: { readiness: 'READY', ready: true, ...change } } });
        assert.equal(section.businessStatus, 'NEEDS_ATTENTION');
        assert.equal(section.blockers[0].code, 'DOCUMENTATION_DELIVERY_UNCONFIRMED');
        assert.equal(section.summary.sourceReadinessCounts.READY, undefined);
        assert.equal(section.summary.onlineSourceCount, 0);
    }
    let documentationRepairSection = service.documentationSection([
        { id: 'kickoff.docs', label: 'Nodics Kickoff docs', type: 'CMS', route: '/docs/kickoff' },
        { id: 'axis.openapi', label: 'Axis OpenAPI', type: 'OPENAPI', route: '/swaggers' }
    ], { bySourceId: { 'kickoff.docs': { readiness: 'STAGED_NOT_INSTALLED', ready: false } } });
    assert.strictEqual(documentationRepairSection.businessStatus, 'NEEDS_ATTENTION');
    assert(documentationRepairSection.blockers.some(blocker => blocker.code === 'DOCUMENTATION_PACK_NOT_INSTALLED'
        && blocker.repair.operation === 'documentation.pack.installStaged'));
    assert(aggregateReport.sections.some(section => section.key === 'applications'
        && section.businessStatus === 'READY'
        && section.summary.applicationCodes.includes('circa')));
    const arbitraryApplication = service.applicationSection({ statuses: [{
        profileCode: 'independent-profile', applicationCode: 'independent-reuse',
        capability: { businessStatus: 'ONLINE', publicationSummary: { online: 'ONLINE', media: 'NOT_REQUIRED' } },
    }], errors: [] }, [{ code: 'independent-profile' }]);
    assert.deepStrictEqual(arbitraryApplication.summary.applicationCodes, ['independent-reuse']);
    assert.strictEqual(arbitraryApplication.businessStatus, 'READY');
    for (const key of ['nexusParity', 'agoraParity', 'circaParity']) {
        assert.strictEqual(Object.hasOwn(arbitraryApplication.summary, key), false);
    }
    assert(aggregateReport.sections.some(section => section.key === 'runtimeCommunication'
        && section.businessStatus === 'READY'));
    assert(aggregateReport.sections.some(section => section.key === 'repairGovernance'
        && section.businessStatus === 'NOT_CONFIGURED'
        && section.summary.providerCount === 0));
    let runtimeCommunication = aggregateReport.sections.find(section => section.key === 'runtimeCommunication');
    assert(runtimeCommunication.summary.reasonCodes.includes('RUNTIME_OBSERVED'));
    assert(runtimeCommunication.summary.communicationChecks.some(check => check.code === 'RUNTIME_API_KEY_GRANT_READY'
        && check.state === 'UNVERIFIED'));
    assert(runtimeCommunication.summary.runtimeObservations.some(observation => observation.server === 'platformServer'
        && observation.node === 'default'
        && observation.reasonCode === 'RUNTIME_OBSERVED'));
    assert.deepStrictEqual(runtimeCommunication.summary.operatorCommands, [
        'npm run local-recovery:readiness -- --live --json',
        'Open Module Registry and refresh runtime status',
        'Check server-level API key/grant readiness when probes fail'
    ]);
    let acceptanceSection = aggregateReport.sections.find(section => section.key === 'acceptance');
    assert(acceptanceSection);
    assert.strictEqual(acceptanceSection.businessStatus, 'NEEDS_ATTENTION');
    assert.strictEqual(acceptanceSection.summary.browserValidationEnabled, true);
    assert.strictEqual(acceptanceSection.summary.onlineProfileCount, 1);
    assert(acceptanceSection.blockers.some(blocker => blocker.code === 'BROWSER_VALIDATION_EVIDENCE_REQUIRED'
        && blocker.repair.operation === 'tooling.acceptance.browserValidation'));
    tooling.acceptance.browserValidation.maxEvidenceAgeSeconds = 3600;
    SERVICE.DefaultInfraService = { getValidatedBuildIdentity: () => ({ project: 'test-project', environment: 'kickoffLocal' }) };
    tooling.acceptance.browserValidation.latestEvidence = {
        state: 'PASSED',
        checkedAt: new Date().toISOString(), projectCode: 'test-project', environment: 'kickoffLocal',
        runId: 'browser-smoke-1',
        command: 'npm run acceptance:local',
        urls: ['http://localhost:3100/dashboard', 'http://localhost:3600'],
        message: 'Axis and Circa browser smoke passed.'
    };
    let acceptedSection = service.acceptanceSection({ statuses: [{
        capability: { businessStatus: 'ONLINE', publicationSummary: { online: 'ONLINE', media: 'NOT_REQUIRED' } }
    }], errors: [] });
    assert.strictEqual(acceptedSection.businessStatus, 'READY');
    assert.strictEqual(acceptedSection.summary.browserValidationState, 'PASSED');
    assert.strictEqual(acceptedSection.summary.browserValidationRunId, 'browser-smoke-1');
    assert.strictEqual(acceptedSection.blockers.length, 0);
    for (const change of [{ checkedAt: '1970-01-01T00:00:00Z' }, { fixture: true }, { environment: 'foreign' }]) {
        const acceptanceEvidence = { ...tooling.acceptance.browserValidation.latestEvidence, ...change };
        assert.equal(service.acceptanceSection({}, { acceptanceEvidence }).summary.browserValidationState, 'STALE');
    }
    assert.equal(service.applicationSection({ statuses: [{ profileCode: 'site', capability: { businessStatus: 'ONLINE' } }] },
        [{ code: 'site' }]).businessStatus, 'NEEDS_ATTENTION');
    delete tooling.acceptance.browserValidation.latestEvidence;
    global.SERVICE.DefaultToolingAcceptanceEvidenceService = {
        latestBrowserValidationEvidence: () => ({
            state: 'PASSED',
            checkedAt: new Date().toISOString(), projectCode: 'test-project', environment: 'kickoffLocal',
            runId: 'provider-browser-smoke',
            command: 'npm run docker-local:acceptance',
            evidenceFile: 'envs/kickoffLocal/generated/acceptance/browser-validation-evidence.json',
            urls: ['http://localhost:3100/dashboard']
        })
    };
    let bridgedSection = service.acceptanceSection({ statuses: [{
        capability: { businessStatus: 'ONLINE', publicationSummary: { online: 'ONLINE', media: 'NOT_REQUIRED' } }
    }], errors: [] }, { environment: 'kickoffLocal' });
    assert.strictEqual(bridgedSection.businessStatus, 'READY');
    assert.strictEqual(bridgedSection.summary.browserValidationState, 'PASSED');
    assert.strictEqual(bridgedSection.summary.browserValidationSource, 'NTOOLING_ACCEPTANCE_EVIDENCE');
    assert.strictEqual(bridgedSection.summary.browserValidationEvidenceFile,
        'envs/kickoffLocal/generated/acceptance/browser-validation-evidence.json');
    assert.deepStrictEqual(bridgedSection.summary.operatorCommands, [
        'npm exec -- nodics project:run acceptance:local',
        'npm exec -- nodics project:run post-reset:readiness --live --json',
        'Refresh Axis dashboard bootstrap'
    ]);
    global.SERVICE.DefaultToolingAcceptanceEvidenceService = {
        latestBrowserValidationEvidence: () => ({
            state: 'FAILED',
            checkedAt: '2026-09-24T00:06:00.000Z',
            runId: 'provider-browser-smoke-failed',
            failedStep: 'circaMiniApp',
            message: 'Circa browser validation failed.',
            nextAction: 'Fix Circa local URL and rerun acceptance.'
        })
    };
    let failedBridgeSection = service.acceptanceSection({ statuses: [{
        capability: { businessStatus: 'ONLINE', publicationSummary: { online: 'ONLINE', media: 'NOT_REQUIRED' } }
    }], errors: [] }, { environment: 'kickoffLocal' });
    assert.strictEqual(failedBridgeSection.businessStatus, 'NEEDS_ATTENTION');
    assert.strictEqual(failedBridgeSection.summary.browserValidationState, 'FAILED');
    assert.strictEqual(failedBridgeSection.summary.browserValidationFailedStep, 'circaMiniApp');
    assert(failedBridgeSection.blockers.some(blocker => blocker.code === 'BROWSER_VALIDATION_FAILED'
        && blocker.suggestedAction === 'Fix Circa local URL and rerun acceptance.'));
    delete global.SERVICE.DefaultToolingAcceptanceEvidenceService;
    assert(aggregateReport.sections.find(section => section.key === 'bootstrap').blockers
        .some(blocker => blocker.code === 'MISSING_TEST_PROPERTY' && blocker.repair.operation === 'runtimeConfiguration.update'));
    global.SERVICE.DefaultEWasteAcceptanceReadinessService = { readiness() { throw new Error('Loaded source must not bypass DMS ownership'); } };
    moduleInvocationCalls.length = 0;
    global.SERVICE.DefaultModuleService = { invokeModule: async descriptor => {
        assert.deepEqual(descriptor.secureTransport, { required: true });
        assert.strictEqual(descriptor.followRedirects, false);
        moduleInvocationCalls.push(descriptor);
        if (descriptor.moduleName === 'eWaste' && descriptor.apiName === '/readiness/acceptance') return {
            contractVersion: 1,
            businessStatus: 'READY',
            summary: {
                telegramChannelConfigured: true,
                customerAccountLinkReady: true,
                imageAnalysisConfigured: true,
                manualReviewFallbackReady: true,
                acceptScenarioReady: true,
                rejectScenarioReady: true,
            },
            blockers: [],
            nextAction: 'Remote eWaste readiness is clear.'
        };
        return [];
    } };
    assert.strictEqual(await service.eWasteAcceptanceSection({
        tenant: 'default', authData: { ...operator, userGroups: ['wasteEnterpriseAdministratorUserGroup'] }
    }), undefined);
    let remoteEWasteSection = await service.eWasteAcceptanceSection(
        { authData: operator, tenant: 'default', httpRequest: { headers: { authorization: 'Bearer operator-token' } } },
        {}
    );
    assert.strictEqual(remoteEWasteSection.businessStatus, 'READY');
    assert.strictEqual(remoteEWasteSection.summary.providerAvailable, true);
    let remoteEWasteCall = moduleInvocationCalls.find(call => call.moduleName === 'eWaste'
        && call.apiName === '/readiness/acceptance');
    assert(remoteEWasteCall);
    assert.strictEqual(remoteEWasteCall.request.authData, operator);
    assert.strictEqual(remoteEWasteCall.connectionName, undefined);
    assert.strictEqual(remoteEWasteCall.targetAuthority.server, undefined);
    assert.deepStrictEqual(remoteEWasteCall.targetAuthority, { publication: 'OPERATIONAL' });
    assert.strictEqual(remoteEWasteCall.header.Authorization, 'Bearer operator-token');
    assert.strictEqual(remoteEWasteCall.header.tenant, operator.tenant);
    assert.strictEqual(remoteEWasteCall.header['x-enterprise-code'], operator.entCode);
    assert.equal(remoteEWasteCall.followRedirects, false);
    assert.equal(remoteEWasteCall.secureTransport.required, true);
    global.SERVICE.DefaultModuleService = originalModuleService;
    global.SERVICE.DefaultEWasteAcceptanceReadinessService = originalEWasteReadinessService;

    Object.assign(global.SERVICE, require("./support/repairEvidenceHarness")().services);
    let repairCalls = [];
    let importRepairProvider = {
        authorizeRepair: async () => true,
        repairCapability: () => ({
            repairContractVersion: 1,
            available: true,
            lifecycleState: 'READY',
            supportedOperations: [{ operation: 'dataRelease.install', action: 'REPAIR_DATA_RELEASE' }]
        }),
        executeRepair: async repair => {
            repairCalls.push(repair);
            return {
                completionVerified: true,
                state: repair.dryRun ? 'DRY_RUN' : 'COMPLETED',
                changedCount: repair.dryRun ? 0 : 2,
                skippedCount: 1,
                blockersRemaining: repair.dryRun ? 1 : 0,
                retryable: repair.dryRun,
                evidenceReference: 'repair-evidence:sample',
                targetIdentifiers: repair.targetIdentifiers,
                preview: { changedCount: repair.dryRun ? 2 : 0, skippedCount: 1, targetCodes: ['circa.ewaste:sample'] },
                transaction: { atomic: false, rollbackAvailable: false, compensatingAction: 'Reinstall previous release' },
                policy: { environment: 'kickoffLocal', approvalRequired: false },
                retryPolicy: { safeToRetry: true, reuseIdempotencyKey: true },
                plan: {
                    businessSteps: ['Validate release manifest', 'Repair import receipt'],
                    machineSteps: [{ action: 'VALIDATE_MANIFEST', target: 'circa.ewaste:sample' }]
                },
                refreshScopes: ['imports', 'operationalReadiness'],
                message: repair.dryRun ? 'Would repair import release.' : 'Import release repaired.',
                nextAction: repair.dryRun ? 'Execute repair.' : 'Refresh readiness.',
            };
        }
    };
    let providerRegistration = service.registerRepairProvider('import', importRepairProvider, {
        providerCode: 'sampleImportRepairProvider',
        supportedOperations: [{ operation: 'dataRelease.install', action: 'REPAIR_DATA_RELEASE' }]
    });
    assert.strictEqual(providerRegistration.ownerModule, 'import');
    assert(service.repairProviderRegistry().some(provider => provider.ownerModule === 'import'));
    let repairGovernanceReady = service.repairGovernanceSection();
    assert.strictEqual(repairGovernanceReady.businessStatus, 'READY');
    assert.strictEqual(repairGovernanceReady.summary.providerCount, 1);
    assert(repairGovernanceReady.summary.telemetry.registered >= 1);
    let batchPlan = service.planRepairBatch({ repairs: [{
        operation: 'dataRelease.install',
        action: 'REPAIR_DATA_RELEASE',
        ownerModule: 'import',
        available: true,
        eligibility: 'MANUAL',
        targetIdentifiers: { releaseCode: 'circa.ewaste:sample' },
        prerequisites: [{ code: 'IMPORT_RUNTIME_READY' }]
    }] });
    assert.strictEqual(batchPlan.state, 'DRY_RUN');
    assert.strictEqual(batchPlan.candidateCount, 1);
    assert.strictEqual(batchPlan.executableCount, 0);
    assert.strictEqual(batchPlan.batchExecutionAllowed, false);
    assert(batchPlan.graph.nodes.some(node => node.type === 'DEPENDENCY'));
    let dryRunRepair = await service.executeRepair({
        tenant: 'default',
        authData: { loginId: 'admin', principalType: 'human', tokenType: 'access' },
        readinessRepair: {
            idempotencyKey: 'repair-dry-run-001',
            dryRun: true,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            ownerType: 'DATA_RELEASE',
            source: 'IMPORT_RELEASE_CATALOGUE',
            blockerCode: 'INVALID_MANIFEST',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release',
            targetIdentifiers: { releaseCode: 'circa.ewaste:sample' }
        }
    });
    assert.strictEqual(dryRunRepair.state, 'DRY_RUN');
    assert.strictEqual(dryRunRepair.changedCount, 0);
    assert.strictEqual(dryRunRepair.repairContractVersion, 1);
    assert.strictEqual(dryRunRepair.preview.targetCodes[0], 'circa.ewaste:sample');
    assert.strictEqual(dryRunRepair.transaction.rollbackAvailable, false);
    assert.strictEqual(dryRunRepair.provider.ownerModule, 'import');
    assert.strictEqual(dryRunRepair.safety.level, 'SAFE');
    assert(dryRunRepair.plan.businessSteps.includes('Validate release manifest'));
    assert.strictEqual(repairCalls.length, 1);
    let executedRepair = await service.executeRepair({
        tenant: 'default',
        authData: { loginId: 'admin', principalType: 'human', tokenType: 'access' },
        readinessRepair: {
            idempotencyKey: 'repair-execute-001',
            dryRun: false,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release',
            targetIdentifiers: { releaseCode: 'circa.ewaste:sample' }
        }
    });
    assert.strictEqual(executedRepair.state, 'COMPLETED');
    assert.strictEqual(executedRepair.changedCount, 2);
    assert.strictEqual(executedRepair.targetIdentifiers.releaseCode, 'circa.ewaste:sample');
    assert.strictEqual(executedRepair.receipt.receiptType, 'OPERATIONAL_READINESS_REPAIR');
    assert.strictEqual(executedRepair.events.emitted, true);
    assert(executedRepair.events.refreshScopes.includes('imports'));
    assert(publishedEvents.some(event => event.event === 'operationalReadinessRepairChanged'
        && event.data.ownerModule === 'import'
        && event.data.receiptCode === executedRepair.receipt.receiptCode));
    let replayedRepair = await service.executeRepair({
        tenant: 'default',
        authData: { loginId: 'admin', principalType: 'human', tokenType: 'access' },
        readinessRepair: {
            idempotencyKey: 'repair-execute-001',
            dryRun: false,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release',
            targetIdentifiers: { releaseCode: 'circa.ewaste:sample' }
        }
    });
    assert.strictEqual(replayedRepair.idempotentReplay, true);
    assert.strictEqual(replayedRepair.receipt.receiptCode, executedRepair.receipt.receiptCode);
    assert.strictEqual(repairCalls.length, 2);
    assert(service.repairHistory().some(item => item.idempotencyKey === 'repair-execute-001'
        && item.principal === 'admin'));
    assert.strictEqual(service.repairHistory({ ownerModule: 'import' }).length >= 1, true);
    assert.equal(executedRepair.receipt.durable, true);
    assert(auditEvents.some(event => event.eventType === 'backoffice.operationalReadiness.repair'
        && event.idempotencyKey === 'repair-execute-001'));
    service.unregisterRepairProvider('import');
    let lockedRepair = await service.executeRepair({
        tenant: 'default',
        authData: { loginId: 'admin', principalType: 'human', tokenType: 'access' },
        readinessRepair: {
            idempotencyKey: 'repair-locked-001',
            dryRun: false,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release',
            targetIdentifiers: { releaseCode: 'circa.ewaste:locked' }
        }
    });
    assert.strictEqual(lockedRepair.state, 'PROVIDER_UNAVAILABLE');
    let unsupportedContract = await service.executeRepair({
        readinessRepair: {
            repairContractVersion: 99,
            idempotencyKey: 'repair-contract-001',
            dryRun: true,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release',
            targetIdentifiers: { releaseCode: 'circa.ewaste:sample' }
        }
    });
    assert.strictEqual(unsupportedContract.state, 'UNSUPPORTED_CONTRACT');
    let missingTargetRepair = await service.executeRepair({
        readinessRepair: {
            idempotencyKey: 'repair-missing-target-001',
            dryRun: true,
            operation: 'dataRelease.install',
            action: 'REPAIR_DATA_RELEASE',
            ownerModule: 'import',
            eligibility: 'MANUAL',
            available: true,
            label: 'Repair data release'
        }
    });
    assert.strictEqual(missingTargetRepair.state, 'VALIDATION_FAILED');
    let unavailableRepair = await service.executeRepair({
        readinessRepair: {
            idempotencyKey: 'repair-unavailable-001',
            dryRun: false,
            operation: 'media.reconcile',
            action: 'REPAIR_MEDIA_REFERENCES',
            ownerModule: 'media',
            eligibility: 'NOT_AVAILABLE',
            available: false,
            label: 'Repair media references',
            targetIdentifiers: { mediaManifestCode: 'circa.ewaste:published-media' }
        }
    });
    assert.strictEqual(unavailableRepair.state, 'NOT_EXECUTABLE');

    registry.operations.alerts = { enabled: true, failClosed: true, requireAcknowledgement: true,
        publisherService: 'AlertPublisher' };
    service._lastPublishedSignature = null;
    assert.strictEqual(await service.publishAssessment(degraded), true);
    assert.strictEqual(publishedAlerts.length, 1);
    assert.deepStrictEqual(Object.keys(publishedAlerts[0]).sort(), ['alerts', 'checkedAt', 'eventType', 'state']);
    assert.strictEqual(await service.publishAssessment(degraded), false, 'unchanged alert state must be deduplicated');
    global.SERVICE.AlertPublisher.record = () => Promise.resolve(false);
    service._lastPublishedSignature = null;
    await assert.rejects(service.publishAssessment(degraded), error => error.code === 'ALERT_DELIVERY_UNACKNOWLEDGED');

    global.SERVICE.AlertPublisher.record = async () => ({ result: { acknowledged: false } });
    await assert.rejects(service.publishAssessment(degraded), error => error.code === 'ALERT_DELIVERY_UNACKNOWLEDGED');
    global.SERVICE.AlertPublisher.record = async () => true;
    assert.equal(await service.publishAssessment(degraded), true, 'owner may retry delivery after rejection');

    registry.operations.hardening.enabled = true;
    let productionFailures = service.validateConfiguration().failures;
    assert(productionFailures.includes('PRODUCTION_DISTRIBUTED_STORE_REQUIRED'));
    assert(productionFailures.includes('PRODUCTION_HTTPS_REQUIRED'));
    assert(productionFailures.includes('PRODUCTION_HOST_ALLOWLIST_REQUIRED'));
    assert(productionFailures.includes('PRODUCTION_AUDIT_DELIVERY_REQUIRED'));
    registry.store.mode = 'distributed';
    registry.allowedSchemes = ['https'];
    registry.discovery.allowedHosts = ['modules.internal.example'];
    registry.availability.allowedHosts = ['modules.internal.example'];
    registry.audit = { enabled: true, failClosed: true, requireAcknowledgement: true,
        publisherService: 'AuditPublisher' };
    assert.strictEqual(service.validateConfiguration().valid, true,
        'complete production security and delivery policy must qualify');
    assert.equal(Object.hasOwn(registry.administration, 'rejectServiceTokens'), false);
    assert.equal(Object.hasOwn(registry.administration, 'requirePrincipal'), false);
    for (const field of ['rejectServiceTokens', 'requirePrincipal']) {
        registry.administration[field] = false;
        assert(service.validateConfiguration().failures.includes('PRODUCTION_HUMAN_ADMIN_REQUIRED'));
        delete registry.administration[field];
    }
    registry.operations.hardening.enabled = false;
    console.log('BackOffice operational readiness service validated');
}

validateDeliveryAndProductionPolicy().catch(error => { console.error(error); process.exit(1); });
