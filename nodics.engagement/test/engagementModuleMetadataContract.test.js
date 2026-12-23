/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module nodics.engagement/test/engagementModuleMetadataContract
 * @description Verifies the Customer Engagement ownership and dormant-capability metadata contract.
 * @layer test
 * @owner nodics.engagement
 * @override Extend the nodics.engagement test fixtures and expectations when this owner contract changes.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const groupRoot = path.resolve(__dirname, '..');
const groupCapabilities = require('../config/properties').engagement?.capabilities || {};
const contactCapabilities = require('../modules/contactSubmission/config/properties').engagement?.capabilities || {};
const backofficeContract = require('../../nodics.platform/modules/backoffice/src/service/contract/defaultBackofficeContractService');
const engagementCapabilities = [
    require('../modules/engagementCore/src/service/defaultEngagementCoreBackofficeCapabilityService').getCapability(),
    require('../modules/contactSubmission/src/service/defaultContactSubmissionBackofficeCapabilityService').getCapability(),
    require('../modules/testimonial/src/service/defaultTestimonialBackofficeCapabilityService').getCapability(),
    require('../modules/customerReview/src/service/defaultCustomerReviewBackofficeCapabilityService').getCapability(),
    require('../modules/customerFeedback/src/service/defaultCustomerFeedbackBackofficeCapabilityService').getCapability()
];
const packagePaths = [groupRoot].concat(
    fs.readdirSync(path.join(groupRoot, 'modules')).map(name => path.join(groupRoot, 'modules', name))
);

packagePaths.forEach(packageRoot => {
    const packageJson = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
    assert.strictEqual(packageJson.main, 'nodics.js');
    assert.strictEqual(packageJson.nodics.runtimeModule, true);
    assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').isRuntimeModule(packageJson), true);
    assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(packageJson).runtime.publish, false);
    assert.strictEqual(require('../../nodics.foundation/modules/nConfig/src/utils/utils').getNodicsMetadata(packageJson).runtime.web, false);
    assert(!Object.prototype.hasOwnProperty.call(packageJson, 'dependencies'));
    assert(!Object.prototype.hasOwnProperty.call(packageJson, 'devDependencies'));
    ['README.md', 'AGENTS.md', 'config/properties.js', 'config/prescripts.js', 'config/postscripts.js',
        'llm/contracts/README.md', 'llm/examples/README.md'].forEach(relativePath => {
        assert(fs.existsSync(path.join(packageRoot, relativePath)), packageJson.name + ' must contain ' + relativePath);
    });
    assert(!fs.existsSync(path.join(packageRoot, 'docs')), packageJson.name + ' must not own module-local docs');
    assert(!fs.existsSync(path.join(packageRoot, 'llm', 'README.md')), packageJson.name + ' must use AGENTS.md for AI navigation');
});

assert(engagementCapabilities.every(capability => capability.enabled === true));
assert(engagementCapabilities.every(capability => backofficeContract.validateBackofficeMetadata(capability)), 'Each concrete Engagement module metadata contribution must be accepted by the live BackOffice registration contract');
const allItems = engagementCapabilities.flatMap(capability => capability.navigation);
const approvals = allItems.filter(item => item.id === 'testimonial-approval');
assert.strictEqual(approvals.length, 1);
assert.deepStrictEqual(approvals[0].requiredPermissions, ['engagement.testimonial.read', 'engagement.testimonial.approve']);
assert.strictEqual(approvals[0].workbenchTarget, undefined);
const engagementNavigation = allItems.filter(item => item.id !== 'testimonial-approval').sort((left, right) => left.order - right.order);
assert.deepStrictEqual(engagementNavigation.map(item => item.id), ['customer-engagement', 'reviews-reputation', 'testimonials-advocacy', 'engagement-insights', 'contact-submissions', 'contact-handoffs', 'testimonial-candidates', 'testimonial-editorial', 'testimonial-consents', 'testimonial-publications', 'customer-reviews', 'review-moderation', 'review-responses', 'review-abuse', 'review-publications', 'review-aggregates', 'review-requests', 'review-syndication', 'customer-feedback', 'feedback-complaints', 'feedback-follow-up', 'feedback-surveys', 'feedback-insights', 'engagement-unified-queue', 'engagement-dashboards', 'engagement-repairs', 'engagement-exports', 'engagement-privacy', 'engagement-automation-decisions', 'engagement-automation-evaluations', 'engagement-delivery-attempts', 'engagement-recovery-checkpoints', 'engagement-compatibility']);
assert.deepStrictEqual(engagementNavigation.slice(0, 4).map(item => item.workbenchTarget), [undefined, undefined, undefined, undefined]);
assert.deepStrictEqual(engagementNavigation[4].workbenchTarget, { moduleName: 'contactSubmission', schemaName: 'contactRequest' });
assert(engagementNavigation[4].lifecycleActions.every(action => action.ownerModule === 'engagementApi' && action.operationRoute.startsWith('/operator/contact-submissions/')));
assert.deepStrictEqual(engagementNavigation[5].workbenchTarget, { moduleName: 'contactSubmission', schemaName: 'contactHandoff' });
assert(engagementNavigation[5].lifecycleActions.every(action => action.ownerModule === 'engagementApi' && action.operationRoute.startsWith('/operator/handoffs/')));
assert.deepStrictEqual(engagementNavigation.slice(6, 10).map(item => item.workbenchTarget.schemaName), ['testimonialCandidate', 'testimonialVersion', 'testimonialConsent', 'testimonialProjection']);
assert(engagementNavigation[9].lifecycleActions.every(action => action.ownerModule === 'engagementApi' && action.operationRoute.startsWith('/operator/testimonials/')));
assert.deepStrictEqual(engagementNavigation.slice(10, 18).map(item => item.workbenchTarget.schemaName), ['customerReview', 'customerReviewModeration', 'customerReviewResponse', 'customerReviewAbuseReport', 'customerReviewProjection', 'customerReviewAggregate', 'customerReviewRequest', 'customerReviewSyndication']);
assert(engagementNavigation[10].lifecycleActions.every(action => action.ownerModule === 'engagementApi' && action.operationRoute.startsWith('/operator/reviews/')));
assert.deepStrictEqual(engagementNavigation.slice(18, 23).map(item => item.workbenchTarget.schemaName), ['customerFeedback', 'customerFeedback', 'customerFeedbackFollowUp', 'engagementFormDefinition', 'customerFeedbackInsight']);
assert(engagementNavigation[18].lifecycleActions.every(action => action.ownerModule === 'engagementApi' && action.operationRoute.startsWith('/operator/feedback/')));
assert.deepStrictEqual(engagementNavigation.slice(23).map(item => item.workbenchTarget.schemaName), ['engagementUnifiedQueueItem', 'engagementDashboardSnapshot', 'engagementRepairCase', 'engagementExportEvidence', 'engagementPrivacyCase', 'engagementAutomationDecision', 'engagementAutomationEvaluation', 'engagementDeliveryAttempt', 'engagementRecoveryCheckpoint', 'engagementCompatibilityRecord']);
assert(engagementNavigation.slice(23).every(item => item.workbenchTarget.moduleName === 'engagementCore'));
assert.equal(Object.hasOwn(groupCapabilities, 'contactSubmission'), false);
assert.equal(Object.hasOwn(contactCapabilities, 'contactSubmission'), false);
const activation = require('../modules/engagementCore/src/service/defaultEngagementCapabilityActivationService');
/** Checks first-use denial and each exact governed capability without performing an adoption. */
async function checkGovernedCapabilities() {
    const request = { tenant: 'review', authData: { tenant: 'review', tokenType: 'access', entCode: 'merchant' } };
    for (const owner of ['customerReview', 'customerFeedback']) {
        const configured = groupCapabilities[owner];
        assert.equal(Object.hasOwn(groupCapabilities, owner), false);
        let decision, setting;
        global.SERVICE = { DefaultRuntimeReceiverApprovalService: {
            scope: (tenant, module, scopeCode) => {
                assert.deepStrictEqual([tenant, module, scopeCode], ['review', owner, 'signedActivation']);
                return { code: owner, tenant, receiver: { moduleName: owner }, scopeCode };
            },
            read: async () => decision,
            digest: parts => parts[1]?.enterpriseCode || parts.join('-'),
            fail: () => { throw new Error('invalid receiver scope'); },
        } };
        global.SERVICE.DefaultIdentityGovernanceService = { getSystemAuthData: () => ({ internal: true }) };
        global.SERVICE['Default' + owner[0].toUpperCase() + owner.slice(1) + 'OperationControlService'] = {
            async get(input) {
                assert.equal(input.tenant, request.tenant);
                if (input.query.code === 'operation-merchant')
                    return { code: 'SUC_FIND_00000', count: 0, result: [] };
                assert.equal(input.query.code, 'operation-' + owner + '-signedActivation');
                assert.equal(input.options.skipItemCache, true);
                const result = setting === undefined ? [] : [{ code: input.query.code, active: true, revision: 1,
                    subject: { receiver: { moduleName: owner }, scopeCode: 'signedActivation', target: 'signedActivation' },
                    reason: 'reviewed', changedBy: 'reviewer', enabled: setting }];
                return { code: 'SUC_FIND_00000', count: result.length, result };
            },
        };
        assert.strictEqual(await activation.enabled(request, owner, undefined, configured), false);
        const domain = require('../modules/' + owner + '/src/service/default' + owner[0].toUpperCase() + owner.slice(1) + 'OperationService');
        const governance = 'Default' + owner[0].toUpperCase() + owner.slice(1) + 'GovernanceService';
        let deployment, scoped = true;
        global.CONFIG = { get: (key, tenant) => key === 'engagement' ? { capabilities: { [owner]: tenant ? scoped : deployment } } : {} };
        global.SERVICE.DefaultEngagementCapabilityActivationService = activation;
        global.SERVICE[governance] = { error: code => Object.assign(new Error(code), { code }) };
        await assert.rejects(domain.assertEnabled(request));
        deployment = true;
        await domain.assertEnabled(request);
        scoped = false;
        await assert.rejects(domain.assertEnabled(request));
        decision = { status: 'APPROVED', entries: ['ENABLED'] };
        await assert.rejects(domain.assertEnabled(request));
        scoped = undefined; deployment = undefined;
        await domain.assertEnabled(request);
        assert.strictEqual(await activation.enabled(request, owner, undefined, configured), true);
        setting = false;
        await assert.rejects(domain.assertEnabled(request));
        setting = true;
        await domain.assertEnabled(request);
        decision = { ...decision, status: 'REVOKED' };
        deployment = true; scoped = true;
        await assert.rejects(domain.assertEnabled(request));
        assert.strictEqual(await activation.enabled(request, owner, undefined, configured), false);
    }
}
checkGovernedCapabilities().then(() => console.log('Customer Engagement module metadata contract validated'))
    .catch(error => { console.error(error); process.exitCode = 1; });
