/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nTooling/test/fullTestSuiteCoverageContract
 * @description Guards the full Nodics test command surface so import,
 * workflow, cron, NEMS, tenant, and distributed-communication coverage remains
 * wired into executable package gates instead of living only as documentation.
 * @layer test
 * @owner nTooling
 * @override Projects may add stricter release suites, but must preserve these
 * framework-owned capability and topology gates unless a reviewed replacement
 * provides equivalent coverage.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const repositoryRoot = path.resolve(__dirname, '../../../..');
const scripts = require(path.join(repositoryRoot, 'package.json')).scripts || {};
const testSuites = require('../config/properties').tooling.testSuites || {};

function requireScript(scriptName) {
    assert(scripts[scriptName], 'Missing npm script: ' + scriptName);
    return scripts[scriptName];
}

function requireScriptIncludes(scriptName, expectedFragments) {
    const script = requireScript(scriptName);
    expectedFragments.forEach(fragment => {
        assert(
            script.includes(fragment),
            scriptName + ' must include `' + fragment + '` so full-suite coverage remains wired'
        );
    });
}

function suiteTokens(suiteName, stack = []) {
    const suite = testSuites[suiteName];
    assert(suite, 'Missing configured test suite: ' + suiteName);
    assert(!stack.includes(suiteName), 'Circular configured test suite reference: ' + stack.concat(suiteName).join(' -> '));
    return suite.reduce((tokens, step) => {
        if (step.suite) {
            return tokens.concat('suite:' + step.suite, suiteTokens(step.suite, stack.concat(suiteName)));
        }
        if (step.npm) {
            return tokens.concat(step.npm, step.args || []);
        }
        if (step.node) {
            return tokens.concat(step.node, step.args || []);
        }
        if (step.tool) {
            return tokens.concat(step.tool, step.args || []);
        }
        return tokens.concat(JSON.stringify(step));
    }, []);
}

function requireSuiteIncludes(suiteName, expectedFragments) {
    const tokens = suiteTokens(suiteName);
    expectedFragments.forEach(fragment => {
        assert(
            tokens.some(token => token.includes(fragment)),
            suiteName + ' suite must include `' + fragment + '` so full-suite coverage remains wired'
        );
    });
}

function requireFile(relativePath) {
    assert(
        fs.existsSync(path.join(repositoryRoot, relativePath)),
        'Missing full-suite coverage file: ' + relativePath
    );
}

requireScriptIncludes('test:basic', ['test:suite --suite=basic']);
requireScriptIncludes('test:full', ['test:suite --suite=full']);
requireScriptIncludes('test:import', ['test:suite --suite=import']);
requireScriptIncludes('release:check', ['release:check']);

requireSuiteIncludes('basic', [
    'nodics.foundation/modules/nTooling/test/referenceDemoOwnership.test.js',
    'nodics.foundation/modules/nTooling/test/dataBaselineConsolidationContract.test.js',
    'suite:import',
    'suite:cronjob',
    'suite:ems'
]);

requireSuiteIncludes('full', [
    'basic',
    'nodics.accelerators/modules/nexus/modules/nexus.web/test/nexusCorporateContentContract.test.mjs',
    'nodics.accelerators/modules/waste/modules/eWaste/test/circaAcceptanceOwnership.test.mjs'
]);

for (const suite of ['basic', 'full', 'project-release']) {
    requireSuiteIncludes(suite, ['nodics.foundation/modules/nTooling/test/partnerExtensionOwnership.test.js']);
}
requireSuiteIncludes('project-release', [
    'nodics.foundation/modules/nTooling/test/applicationBuilderProjectIndependenceContract.test.js',
    'nodics.foundation/modules/nConfig/test/layeredCustomizationContract.test.js'
]);

const auditRemediationOwnerContracts = [
    'nodics.foundation/modules/nDatabase/database/test/schemaWorkbenchLimitContract.test.js',
    'nodics.foundation/modules/nTooling/test/projectAcceptanceInfrastructure.test.mjs',
    'nodics.commerce/modules/baseCommerce/modules/product/test/commercePublicationAcceptance.test.mjs',
    'nodics.commerce/modules/digitalCommerce/modules/digitalCore/test/digitalCouponReminderSourceAcceptance.test.mjs',
    'nodics.foundation/modules/nTooling/test/configurationOwnershipRestrictions.test.js',
    'nodics.docs/test/documentationProvenanceForward.test.mjs',
    'nodics.loyalty/modules/loyaltyWallet/test/loyaltyEnterpriseTestCredit.test.js',
    'nodics.discovery/modules/discoveryProjection/test/discoveryProjectionRouting.test.js'
];
auditRemediationOwnerContracts.forEach(requireFile);
['basic', 'full'].forEach(suite => requireSuiteIncludes(suite, auditRemediationOwnerContracts));

// Ordinary access must reach real owner commands in release gates, not only catalogue fixtures.
const defaultOwnershipContracts = [
    'nodics.foundation/modules/nTooling/test/concreteDefaultOwnership.test.js',
    'nodics.foundation/modules/nSystem/test/runtimeCredentialPathOwnership.test.js',
    'nodics.commerce/test/publicationConfigurationOwnership.test.js',
    'nodics.commerce/modules/baseCommerce/modules/store/test/storePlacementContract.test.js',
    'nodics.wcms/modules/cms/test/cmsBaselineRootOwnership.test.js',
    'nodics.wcms/modules/media/test/mediaConfigurationOwnership.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteOutcomeTemplateOwnership.test.js',
    'nodics.process/modules/cronjob/test/cronjobRetryConfigurationOwnership.test.js',
    'nodics.foundation/modules/nEms/emsClient/test/emsRetryConfigurationOwnership.test.js'
];
defaultOwnershipContracts.forEach(requireFile);
['basic', 'full'].forEach(suite => requireSuiteIncludes(suite, defaultOwnershipContracts));

const businessAccessContracts = [
    'nodics.platform/modules/profile/test/publicIdentityLifecycleContract.test.js',
    'nodics.foundation/modules/nDatabase/database/test/schemaMutationScopePreservation.test.js',
    'nodics.foundation/modules/nRouter/test/platformAdministratorAccess.test.js',
    'nodics.foundation/modules/nDatabase/database/test/platformAdministratorSchemaAccess.test.js',
    'nodics.platform/modules/profile/test/platformAdministratorFullAccess.test.js',
    'nodics.platform/modules/profile/test/businessAccessLevels.test.js',
    'nodics.platform/modules/profile/test/enterpriseBusinessAccess.test.js',
    'nodics.platform/modules/profile/test/enterpriseBusinessAccessMembership.test.js',
    'nodics.platform/modules/profile/test/runtimeDeploymentConfigurationContract.test.js',
    'nodics.platform/modules/profile/test/runtimeDeploymentSeedPreservation.test.js',
    'nodics.platform/modules/backoffice/test/workbenchOwnerDiscoveryContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/product/test/productBusinessAuthoring.test.js',
    'nodics.commerce/modules/baseCommerce/modules/product/test/productConsumerReferences.test.js',
    'nodics.commerce/modules/baseCommerce/modules/promotion/test/promotionAnalyticsScopeContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/promotion/test/promotionBusinessWorkbenchContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/promotion/test/promotionDraftContract.test.js',
    'nodics.commerce/modules/checkout/modules/order/test/orderBusinessAccessContract.test.js',
    'nodics.commerce/modules/checkout/modules/order/test/orderBusinessWorkbenchContract.test.js',
    'nodics.commerce/modules/checkout/modules/order/test/specialAccessRoles.test.js',
    'nodics.commerce/modules/baseCommerce/modules/inventory/test/specialAccessRoles.test.js',
    'nodics.loyalty/modules/loyaltyWallet/test/specialAccessRoles.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/specialAccessRoles.test.js',
    'nodics.waste/modules/wasteCore/test/wasteBusinessWorkbench.test.js',
    'nodics.wcms/modules/cms/test/cmsBusinessAuthoringAccess.test.js',
    'nodics.wcms/modules/cms/test/cmsFreshSourceOwnership.test.js'
];
businessAccessContracts.forEach(requireFile);
['basic', 'full'].forEach(suite => requireSuiteIncludes(suite, businessAccessContracts));

// Late lifecycle fixtures must remain explicit, unique and reachable through full.
const lifecycleSteps = testSuites['enterprise-lifecycle'];
assert(Array.isArray(lifecycleSteps), 'Missing enterprise-lifecycle suite');
assert.strictEqual(lifecycleSteps.length, 177, 'Update the reviewed lifecycle inventory when adding fixtures');
const lifecycleFiles = lifecycleSteps.map(step => {
    if (step.node === 'node_modules/mocha/bin/mocha.js') {
        assert.deepStrictEqual(Object.keys(step), ['node', 'args']);
        assert.deepStrictEqual(step.args.slice(0, 2), ['--reporter', 'dot']);
        assert.strictEqual(step.args.length, 3);
        assert.strictEqual(step.args[2], 'nodics.wcms/modules/media/test/mediaReadinessAggregateContract.test.js',
            'Only the Media Mocha fixture needs this lifecycle runner');
        requireFile(step.node);
        requireFile(step.args[2]);
        return step.args[2];
    }
    assert.deepStrictEqual(Object.keys(step), ['node'], 'Lifecycle entries must be explicit fixture paths');
    requireFile(step.node);
    return step.node;
});
assert.strictEqual(new Set(lifecycleFiles).size, lifecycleFiles.length, 'Lifecycle fixture paths must not repeat');
const lateLifecycleContracts = [
    'nodics.platform/modules/profile/test/profileModelContracts.test.js',
    'nodics.commerce/modules/baseCommerce/modules/product/test/productDigitalAvailabilityContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/inventory/test/inventoryReturnAuthorityContract.test.js',
    'nodics.commerce/modules/checkout/modules/order/test/orderReverseSafetyContract.test.js',
    'nodics.commerce/modules/payment/modules/paymentCore/test/paymentRefundSafetyContract.test.js',
    'nodics.commerce/modules/payment/modules/paymentCore/test/paymentCardOriginalCaptureContract.test.js',
    'nodics.commerce/modules/payment/modules/paymentCore/test/paymentOriginalCaptureSandboxContract.test.js',
    'nodics.commerce/modules/checkout/modules/checkoutCore/test/checkoutCompensationSafetyContract.test.js',
    'nodics.commerce/modules/fulfillment/modules/fulfillmentCore/test/physicalOrderReversalContract.test.js',
    'nodics.foundation/modules/nService/test/tenantNamespaceHandshakeContract.test.js',
    'nodics.foundation/modules/nService/test/tenantStartupCompletionContract.test.js',
    'nodics.foundation/modules/nService/test/moduleDomainRefusalCircuitContract.test.js',
    'nodics.foundation/modules/nService/test/moduleTransportFailureClassification.test.js',
    'nodics.platform/modules/backoffice/test/applicationReadinessEvidenceContract.test.js',
    'nodics.wcms/modules/media/test/mediaReadinessAggregateContract.test.js',
    'nodics.platform/modules/backoffice/test/backofficeStatusReadFanoutContract.test.js',
    'nodics.platform/modules/profile/test/bootstrapIdentityAssessmentContract.test.js',
    'nodics.platform/modules/profile/test/passwordOwnershipPipelineContract.test.js',
    'nodics.platform/modules/profile/test/customerRegistrationPlacementContract.test.js',
    'nodics.foundation/modules/nCommon/test/interceptorOrderingContract.test.js',
    'nodics.foundation/modules/nDatabase/database/test/nestedImportReplacementContract.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/importPlacementAdmission.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/importRetryClassification.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/startupDestinationOwnership.test.js'
];
lateLifecycleContracts.forEach(file => {
    assert.strictEqual(lifecycleFiles.filter(item => item === file).length, 1, 'Missing or repeated late lifecycle fixture: ' + file);
    assert(suiteTokens('full').includes(file), 'Full suite must reach the late lifecycle fixture: ' + file);
});

// Owner contracts must be reachable from both release gates, not only runnable by hand.
const requiredOwnerContracts = [
    'nodics.platform/modules/backoffice/test/applicationTargetDefaults.test.js',
    'nodics.copilot/modules/copilotCore/test/copilotEnvironmentConfigurationOwnership.test.js',
    'nodics.copilot/modules/copilotWorkbench/test/copilotTargetConfigurationOwnership.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteApplicationConfigurationOwnership.test.js',
    'nodics.foundation/modules/nService/vService/test/managedMutationLayerContract.test.js',
    'nodics.foundation/modules/nTooling/test/projectLocalRuntimeCredentialService.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/dataReleaseSelectionPolicy.test.js',
    'nodics.foundation/modules/nTooling/test/generatedRuntimeDriverContract.test.js',
    'nodics.loyalty/test/loyaltyGeneratedRuntimeContract.test.js',
    'nodics.waste/test/wasteGeneratedRuntimeContract.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteManifestOwnershipContract.test.js',
    'nodics.communication/test/communicationActivationDataReleaseContract.test.js',
    'nodics.platform/modules/profile/test/profileRouteContract.test.js',
    'nodics.process/modules/workflow/test/processContributionAdoption.test.js',
    'nodics.process/modules/workflow/test/processRemoteActionAdapter.test.js',
    'nodics.wcms/modules/editorial/test/editorialWorkflowContribution.test.js',
    'nodics.wcms/modules/editorial/test/editorialWorkflowEndpoint.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteCatalogueDiscovery.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteArrivalPolicy.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteGuidanceHistory.test.js',
    'nodics.accelerators/modules/waste/modules/eWaste/test/eWasteWeightValuationPrecision.test.js',
    'nodics.waste/modules/wasteCore/test/wasteDataContributionPolicyContract.test.js',
    'nodics.location/modules/locationCore/test/locationDistanceService.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/dataReleaseService.test.js',
    'nodics.commerce/modules/baseCommerce/modules/product/test/productLocalizedSearchPublicationContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/pricing/test/customerPriceSummaryContract.test.js',
    'nodics.commerce/modules/baseCommerce/modules/inventory/test/customerAvailabilitySummaryContract.test.js',
    'nodics.commerce/modules/checkout/modules/order/test/orderReverseLifecycleDepthContract.test.js',
    'nodics.accelerators/modules/domainCommerceCore/test/domainCommerceCoreContract.test.js',
    'nodics.foundation/modules/nTooling/test/projectDocumentationIdentityContract.test.js',
    'nodics.copilot/modules/copilotKnowledge/test/copilotKnowledgeStartupContract.test.js',
    'nodics.foundation/modules/nTooling/test/projectConfigurationHarness.test.js',
    'nodics.foundation/modules/nTooling/test/projectRuntimePreparationContract.test.js',
    'nodics.foundation/modules/nTooling/test/projectTopologyLifecycleContract.test.mjs',
    'nodics.foundation/modules/nTooling/test/projectContainerContracts.test.mjs',
    'nodics.foundation/modules/nPublish/test/publicationOperationsRouteContract.test.js',
    'nodics.wcms/modules/cms/test/cmsPublicationTargetRouteContract.test.js',
    'nodics.loyalty/test/loyaltySchemaBoundaryContract.test.js',
    'nodics.waste/test/wasteSchemaBoundaryContract.test.js',
    'nodics.foundation/modules/nRouter/test/schemaRouteGroupContract.test.js',
    'nodics.foundation/modules/nTooling/test/fullTestSuiteCoverageContract.test.js'
];
['basic', 'full'].forEach(suiteName => {
    const tokens = suiteTokens(suiteName);
    requiredOwnerContracts.forEach(file => {
        requireFile(file);
        assert(tokens.includes(file), suiteName + ' must execute the owner contract: ' + file);
    });
});

requireSuiteIncludes('import', [
    'importTenantPrecedence.test.js',
    'testTenantImportIsolation.test.js',
    'importLifecycleContract.test.js',
    'remoteImportTransportGovernance.test.js',
    'remoteImportInitializerContract.test.js',
    'importGovernanceLifecycleContract.test.js',
    'importExportAccessPolicy.test.js'
]);

requireSuiteIncludes('workflow', [
    'workflowLifecyclePipelineContract.test.js'
]);

requireSuiteIncludes('cronjob', [
    'cronJobServiceLifecycleContract.test.js',
    'cronJobRuntimeServiceContract.test.js',
    'cronJobEventHandlerContract.test.js'
]);

requireSuiteIncludes('ems', [
    'emsClientRouteContract.test.js',
    'messageTenantResolution.test.js',
    'emsClientServiceContract.test.js',
    'emsMessageProcessContract.test.js'
]);

requireScriptIncludes('test:report', ['nodics-tool.js test:report']);

[
    'test:basic:report',
    'test:full:report',
    'test:import:report'
].forEach(scriptName => {
    const suite = scriptName.split(':')[1];
    requireScriptIncludes(scriptName, ['test:report -- --suite=' + suite + ' -- npm run test:' + suite]);
});

[
    'nodics.foundation/modules/nData/nImport/import/test/importTenantPrecedence.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/testTenantImportIsolation.test.js',
    'nodics.foundation/modules/nData/nImport/import/test/importGovernanceLifecycleContract.test.js',
    'nodics.foundation/modules/nTooling/test/dependencyOwnershipContract.test.js',
    'nodics.foundation/modules/nTooling/test/releaseCheckCommandContract.test.js',
    'nodics.process/modules/cronjob/test/cronJobRuntimeServiceContract.test.js',
    'nodics.process/modules/cronjob/test/cronJobEventHandlerContract.test.js',
    'nodics.foundation/modules/nEms/emsClient/test/messageTenantResolution.test.js',
    'nodics.foundation/modules/nEms/emsClient/test/emsMessageProcessContract.test.js'
].forEach(requireFile);

console.log('Full test suite coverage contract validated');
