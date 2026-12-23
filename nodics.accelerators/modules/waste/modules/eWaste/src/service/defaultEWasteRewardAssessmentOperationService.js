/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const {
    confirmedGeneratedInsertRow,
    isCompleteGeneratedFind,
} = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const exactAmount = require('../../../../../../../nodics.foundation/modules/nCommon/src/utils/exactAmount');
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const reviewDiagnostics = require('../utils/reviewDiagnostics');

/**
 * @module eWaste/src/service/defaultEWasteRewardAssessmentOperationService
 * @description Produces immutable ESTIMATED/CONFIRMED eWaste reward assessments through nodics.rulesEngine without settling the Loyalty wallet.
 * @layer service
 * @owner eWaste
 * @override Partner projects may select policy scope/defaults while preserving Rules evaluation and Loyalty ownership.
 */
const rewardDefaults = require('../../config/properties').eWaste.rewardRules;

module.exports = {
    /**
     * Throws the unchanged public error category with a content-free, registered local qualification check.
     * @param {*} check Private qualification reason.
     * @param {string} [code] Owner identifier.
     * @returns {never}
     */
    failQualification: function (check, code = 'ERR_EWASTE_REWARD_RECOVERY_CONFLICT') {
        try {
            SERVICE.DefaultWastePersistenceService.fail(code, 'Saved reward evidence could not be qualified');
        } catch (error) {
            if (Object.hasOwn(reviewDiagnostics.recoveryChecks, check)) error.rewardRecoveryCheck = check;
            throw error;
        }
    },
    /**
     * Preserves the existing private qualification check for positively observed invalid rows.
     * @param {*} error Failure being handled.
     * @param {*} read Read failure reason.
     * @param {*} duplicate Duplicate record reason.
     * @param {*} foreign Cross-tenant reason.
     * @returns {never}
     */
    recoveryReadFailure: function (error, read, duplicate, foreign) {
        if (error.wasteReadFailure === 'DUPLICATE_CODE') this.failQualification(duplicate);
        if (error.wasteReadFailure === 'FOREIGN_TENANT') this.failQualification(foreign);
        error.rewardRecoveryCheck = read;
        throw error;
    },

    /**
     * Merge tenant reward settings and reject incomplete scope, policy or provider selections.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object}
     * @throws {NodicsError} ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT.
     */
    settings: function (tenant) {
        const selected = { ...rewardDefaults, ...(CONFIG.get('eWaste', tenant) || {}).rewardRules };
        for (const field of ['defaultPlatformScopeCode', 'domainScopeCode', 'policyType', 'propertyProviderCode']) {
            if (typeof selected[field] !== 'string' || !selected[field].trim()) {
                throw new CLASSES.NodicsError(
                    'ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT',
                    'Reward rule selection is incomplete'
                );
            }
        }
        return selected;
    },

    /**
     * Carry caller context and operation-specific fields to the reward owner.
     * @param {Object} request Caller context with tenant, authData.
     * @param {Object} additions Fields to overlay on the delegated request.
     * @returns {Object}
     */
    serviceRequest: function (request, additions) {
        return Object.assign(
            {
                tenant: request.tenant,
                authData: request.authData,
                options: { recursive: false },
            },
            additions || {}
        );
    },

    /**
     * Choose the policy scope for the submitted waste evidence.
     * @param {Object} request Caller context with tenant, submission, authData, scope, campaignCode.
     * @returns {Object}
     * @throws {Error} Reward policy scope conflicts with the submission.
     */
    scope: function (request) {
        let settings = this.settings(request.tenant);
        let submission = request.submission || {};
        let source = submission.sourceContext || {};
        // Staff may review another Enterprise's work. Only the saved business source
        // can select a more specific rule than the module's platform and domain.
        const selected = {
            platformCode: settings.defaultPlatformScopeCode,
            domainCode: settings.domainScopeCode,
            enterpriseCode: source.enterpriseCode,
            campaignCode: source.campaignCode,
        };
        if (
            [submission.tenant, submission.tenantCode, request.authData?.tenant, request.authData?.tenantCode].some(
                value => value !== undefined && value !== request.tenant
            ) ||
            Object.entries(request.scope ?? {}).some(
                ([key, value]) => !Object.hasOwn(selected, key) || selected[key] !== value
            ) ||
            (request.campaignCode !== undefined && request.campaignCode !== source.campaignCode)
        )
            throw new Error('Reward policy scope conflicts with the submission');
        return selected;
    },

    /**
     * Resolve the effective reward policy for the selected scope.
     * @param {Object} request Caller context with tenant, authData.
     * @returns {Promise} The applicable version for the submission scope.
     */
    resolvePolicy: function (request) {
        let settings = this.settings(request.tenant);
        return SERVICE.DefaultRulePolicyResolutionService.resolveEffective({
            tenant: request.tenant,
            authData: request.authData,
            consumerModule: 'eWaste',
            policyType: settings.policyType,
            scope: this.scope(request),
        });
    },

    /**
     * Load the pinned score bands and reject a version mismatch.
     * @param {Object} request Caller context with tenant.
     * @param {Object} policy Effective policy version.
     * @returns {Promise}
     * @throws {Error} Effective eWaste reward policy must bind an immutable score-band version or Reward score bands do not match the selected policy.
     */
    loadBandVersion: async function (request, policy) {
        if (!policy.scoreBandSetCode || !policy.scoreBandSetVersion) {
            throw new Error('Effective eWaste reward policy must bind an immutable score-band version');
        }
        const bands = await SERVICE.DefaultRuleDefinitionLifecycleService.requireBandVersion(
            request,
            policy.scoreBandSetCode,
            policy.scoreBandSetVersion
        );
        if (
            bands?.bandSetCode !== policy.scoreBandSetCode ||
            bands.version !== policy.scoreBandSetVersion ||
            !Number.isSafeInteger(bands.version) ||
            bands.version < 1 ||
            (bands.tenant !== undefined && bands.tenant !== request.tenant)
        )
            throw new Error('Reward score bands do not match the selected policy');
        return bands;
    },

    /**
     * Normalize the reward outcome for exact decimal accounting.
     * @param {Object} outcome Selected rule outcome.
     * @returns {string}
     * @throws {Error} Reward outcome amount is required or Reward outcome amount must be a non-negative decimal.
     */
    normalizedAmount: function (outcome) {
        let amount = outcome && (outcome.amount !== undefined ? outcome.amount : outcome.rewardAmount);
        if (amount === undefined || amount === null || amount === '')
            throw new Error('Reward outcome amount is required');
        const decimal = typeof amount === 'number' && Number.isFinite(amount) ? String(amount) : amount;
        if (typeof decimal !== 'string' || !/^\d+(?:\.\d+)?$/u.test(decimal))
            throw new Error('Reward outcome amount must be a non-negative decimal');
        return decimal; // Historical Rules evidence retains its original decimal representation.
    },

    /**
     * Compares an original Rules decimal and a Loyalty amount without rounding either receipt.
     * @param {*} left First decimal amount.
     * @param {*} right Second decimal amount.
     * @returns {number}
     */
    compareRewardAmounts: function (left, right) {
        const canonical = value => this.normalizedAmount({ amount: value }).replace(/^0+(?=\d)/u, '');
        return exactAmount.compare(canonical(left), canonical(right));
    },

    /**
     * Captures effective settlement choices at creation, separately from the exact hashed Rules outcome.
     * @param {Object} outcome Selected rule outcome.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object}
     */
    settlementTerms: function (outcome, tenant) {
        const settings = this.settings(tenant);
        const terms = {
            contractVersion: 1,
            programCode: outcome.programCode || settings.loyaltyProgramCode || 'default',
            scale: outcome.scale === undefined ? settings.rewardScale : outcome.scale,
        };
        return this.recordedSettlementTerms({ rewardOutcome: outcome, metadata: { settlementTerms: terms } });
    },

    /**
     * Reads immutable settlement terms or fully specified historical outcome terms; never consults current configuration.
     * @param {Object} assessment Saved assessment evidence.
     * @returns {Object}
     */
    recordedSettlementTerms: function (assessment) {
        const outcome = assessment.rewardOutcome || {};
        const captured = assessment.metadata?.settlementTerms;
        const terms =
            captured === undefined
                ? { contractVersion: 1, programCode: outcome.programCode, scale: outcome.scale }
                : captured;
        if (
            !terms ||
            terms.contractVersion !== 1 ||
            typeof terms.programCode !== 'string' ||
            !terms.programCode.trim() ||
            !Number.isSafeInteger(terms.scale) ||
            terms.scale < 0 ||
            (outcome.programCode && terms.programCode !== outcome.programCode) ||
            (outcome.scale !== undefined && terms.scale !== outcome.scale)
        )
            SERVICE.DefaultWastePersistenceService.fail(
                'ERR_EWASTE_REWARD_RECOVERY_TERMS_REQUIRED',
                'Original settlement terms were not captured'
            );
        return { contractVersion: 1, programCode: terms.programCode, scale: terms.scale };
    },

    /**
     * Resolves the original approval beneficiary, never the current transferable asset owner.
     * @param {Object} request reward assessment request with the caller’s scope.
     * @param {Object} asset Submitted waste asset.
     * @param {Object} assessment Saved assessment evidence.
     * @returns {Promise<Object>}
     */
    settlementBeneficiary: async function (request, asset, assessment) {
        const store = SERVICE.DefaultWastePersistenceService,
            tenant = request.authData?.tenant;
        const fail = () =>
            store.fail(
                'ERR_EWASTE_REWARD_ASSESSMENT_CONFLICT',
                'Original approval beneficiary evidence does not match'
            );
        const sameRef = (left, right) =>
            left?.module === right?.module &&
            left?.schema === right?.schema &&
            typeof left?.code === 'string' &&
            !!left.code &&
            left.code === right?.code;
        const tenantMatches = record =>
            ![record?.tenant, record?.tenantCode].some(value => value !== undefined && value !== tenant);
        if (
            typeof tenant !== 'string' ||
            !tenant ||
            request.tenant !== tenant ||
            !tenantMatches(request) ||
            !tenantMatches(request.authData) ||
            !tenantMatches(asset) ||
            !tenantMatches(assessment) ||
            asset.active === false ||
            assessment.active === false ||
            assessment.assetCode !== asset.code ||
            typeof asset.sourceSubmissionCode !== 'string' ||
            !asset.sourceSubmissionCode ||
            assessment.submissionCode !== asset.sourceSubmissionCode ||
            asset.originalOwnerRef?.module !== 'profile' ||
            asset.originalOwnerRef.schema !== 'customer'
        )
            fail();
        let rows;
        try {
            rows = await store.list('wasteSubmission', request, { code: asset.sourceSubmissionCode }, 2);
        } catch (error) {
            if (error.wasteReadFailure === 'DUPLICATE_CODE' || error.wasteReadFailure === 'FOREIGN_TENANT') fail();
            throw error;
        }
        if (!Array.isArray(rows) || rows.length !== 1) fail();
        const source = rows[0];
        if (
            !source ||
            request.authData?.tenant !== tenant ||
            request.tenant !== tenant ||
            !tenantMatches(request) ||
            !tenantMatches(request.authData) ||
            !tenantMatches(source) ||
            source.code !== asset.sourceSubmissionCode ||
            source.active === false ||
            source.submissionStatus !== 'APPROVED' ||
            !sameRef(source.submitterRef, asset.originalOwnerRef) ||
            source.verificationRef?.module !== 'wasteVerification' ||
            source.verificationRef.schema !== 'wasteVerification' ||
            !sameRef(source.verificationRef, asset.verificationRef) ||
            !sameRef(source.verificationRef, assessment.sourceVerificationRef)
        )
            fail();
        return { module: 'profile', schema: 'customer', code: source.submitterRef.code };
    },

    /**
     * Normalizes supported generated save envelopes and rejects absent, ambiguous or mismatched evidence.
     * @param {*} response Owner response.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Object}
     */
    savedAssessment: function (response, model) {
        const store = SERVICE.DefaultWastePersistenceService;
        // The generated bulk save has an explicit success flag and an array of original inserts.
        const receipt =
            response?.success === true && Array.isArray(response.result) && response.result.length === 1
                ? { ...response, result: response.result[0] }
                : response;
        const saved = confirmedGeneratedInsertRow(receipt);
        const normalized = saved && store.records([saved])[0],
            intended = store.records([model])[0];
        if (
            !normalized ||
            !intended?.code ||
            Object.keys(intended).some(key => !isDeepStrictEqual(normalized[key], intended[key]))
        )
            store.fail(
                'ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED',
                'Saved confirmed reward evidence was not returned unambiguously'
            );
        return normalized;
    },

    /**
     * Separate fallback inputs and quality exclusions from matched rule groups.
     * @param {Array} groupResults Evaluated groups with input evidence.
     * @returns {Object}
     */
    collectExplanation: function (groupResults) {
        let fallbackInputs = [];
        let qualityExcludedInputs = [];
        let visit = function (group) {
            (group.conditionResults || []).forEach(result => {
                if (result.fallbackUsed)
                    fallbackInputs.push({
                        propertyCode: result.propertyCode,
                        source: result.resolution && result.resolution.source,
                        quality: result.resolution && result.resolution.quality,
                    });
                if (result.reason === 'INPUT_UNAVAILABLE_OR_BELOW_QUALITY') {
                    qualityExcludedInputs.push({
                        propertyCode: result.propertyCode,
                        missingValueBehavior:
                            result.applicable === false ? 'OPTIONAL' : 'REQUIRED_OR_FALLBACK_EXHAUSTED',
                        quality: result.resolution && result.resolution.quality,
                        confidence: result.resolution && result.resolution.confidence,
                    });
                }
            });
            (group.childGroups || []).forEach(visit);
        };
        (groupResults || []).forEach(visit);
        return { fallbackInputs: fallbackInputs, qualityExcludedInputs: qualityExcludedInputs };
    },

    /**
     * Build the assessment identity from submission, assessment type and policy.
     * @param {Object} request Caller context with submission, sourceRevision.
     * @param {string} assessmentType Reward assessment phase.
     * @param {Object} policy Effective policy version.
     * @returns {string}
     */
    assessmentCode: function (request, assessmentType, policy) {
        let submission = request.submission || {};
        let sourceRevision = Number(
            request.sourceRevision !== undefined ? request.sourceRevision : submission.revision || 0
        );
        return [
            submission.code,
            'REWARD',
            assessmentType,
            String(policy.ruleSetCode || policy.code),
            'V' + String(policy.version),
            'R' + String(sourceRevision),
        ].join('_');
    },

    /**
     * Look up a prior assessment by its replay code.
     * @param {Object} request Caller context with tenant, authData.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     */
    existing: async function (request, code) {
        if (!request.tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant))
            this.failQualification('ASSESSMENT_READ', 'ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED');
        const tenant = request.tenant;
        const response = await SERVICE.DefaultWasteRewardAssessmentService.get(
            this.serviceRequest(request, {
                query: { code },
                options: { recursive: false, skipItemCache: true },
                searchOptions: { pageSize: 2, pageNumber: 1 },
            })
        );
        if (
            !isCompleteGeneratedFind(response, 1) ||
            response.count !== response.result.length ||
            request.tenant !== tenant ||
            response.result.some(row => row.code !== code || (row.tenant !== undefined && row.tenant !== tenant))
        )
            this.failQualification('ASSESSMENT_READ', 'ERR_EWASTE_REWARD_ASSESSMENT_UNCONFIRMED');
        return response.result[0];
    },

    /**
     * Checks saved evaluation evidence using Rules' hash serializer, never policy resolution or evaluation.
     * @param {Object} assessment Saved assessment evidence.
     * @returns {void}
     */
    assertSavedEvaluation: function (assessment) {
        const conflict = check => this.failQualification(check);
        const rules = SERVICE.DefaultRuleEvaluationService;
        const breakdown = assessment.calculationBreakdown;
        if (
            !rules?.sourceHashEvidence ||
            !rules?.flattenGroups ||
            !rules?.skippedGroupCodes ||
            !breakdown ||
            !Array.isArray(breakdown.groupResults) ||
            !Array.isArray(assessment.matchedRules) ||
            !Array.isArray(assessment.skippedRules) ||
            !/^[a-f0-9]{64}$/.test(assessment.sourceHash || '') ||
            !Number.isFinite(breakdown.calculatedScore) ||
            !Number.isFinite(breakdown.finalScore) ||
            Number(assessment.calculatedScore) !== breakdown.calculatedScore ||
            Number(assessment.finalScore) !== breakdown.finalScore ||
            assessment.scoreBandCode !== breakdown.scoreBandCode
        )
            conflict('EVALUATION_SHAPE');
        const groups = rules.flattenGroups(breakdown.groupResults);
        const matched = groups.filter(group => group.matched && group.outcome);
        const evidence = rules.sourceHashEvidence({
            ruleSetCode: assessment.policyCode,
            ruleSetVersion: assessment.policyVersion,
            propertyCatalogueCode: assessment.propertyCatalogueCode,
            propertyCatalogueVersion: assessment.propertyCatalogueVersion,
            bandSetCode: assessment.bandSetCode,
            bandSetVersion: assessment.bandSetVersion,
            calculatedScore: breakdown.calculatedScore,
            finalScore: breakdown.finalScore,
            scoreBandCode: breakdown.scoreBandCode,
            rewardOutcome: assessment.rewardOutcome,
            outcomes: matched.map(group => ({ groupCode: group.groupCode, outcome: group.outcome })),
            groupResults: breakdown.groupResults,
            matchedRules: assessment.matchedRules,
            skippedRules: assessment.skippedRules,
        });
        const hash = crypto.createHash('sha256').update(JSON.stringify(evidence)).digest('hex');
        const outcome = assessment.rewardOutcome || {};
        if (
            hash !== assessment.sourceHash ||
            JSON.stringify(assessment.matchedRules) !== JSON.stringify(matched.map(group => group.groupCode)) ||
            JSON.stringify(assessment.skippedRules) !== JSON.stringify(rules.skippedGroupCodes(groups))
        )
            conflict('EVALUATION_HASH');
        if (
            assessment.rewardTypeCode !== (outcome.rewardTypeCode || outcome.typeCode) ||
            assessment.rewardAmount !== this.normalizedAmount(outcome)
        )
            conflict('EVALUATION_OUTCOME');
        if (this.compareRewardAmounts(assessment.rewardAmount, '0') > 0) {
            try {
                this.recordedSettlementTerms(assessment);
            } catch (error) {
                error.rewardRecoveryCheck = 'SETTLEMENT_TERMS';
                throw error;
            }
        }
    },

    /**
     * Allows only untouched creation intents, never receipts or uncertain prior settlement evidence.
     * @param {Object} request reward assessment request with the caller’s scope.
     * @param {Object} submission Current Engagement record.
     * @param {Object} asset Submitted waste asset.
     * @returns {Promise<void>}
     */
    assertRecoverySettlementEvidence: async function (request, submission, asset) {
        const conflict = check => this.failQualification(check);
        if (asset.metadata?.rewardSettlement !== undefined || asset.metadata?.confirmedRewardRecovery !== undefined)
            conflict('SOURCE_SETTLEMENT_EVIDENCE');
        const refs = asset.rewardSettlementRefs;
        if (refs === undefined || (Array.isArray(refs) && refs.length === 0)) return;
        if (
            !Array.isArray(refs) ||
            refs.length !== 1 ||
            !refs[0] ||
            typeof refs[0].policyCode !== 'string' ||
            !refs[0].policyCode ||
            asset.idempotencyKey !== submission.code + '_ASSET' ||
            !isDeepStrictEqual(asset.originalOwnerRef, submission.submitterRef) ||
            !isDeepStrictEqual(asset.ownerRef, asset.originalOwnerRef) ||
            asset.policyContextRef?.module !== 'wasteCore' ||
            asset.policyContextRef.schema !== 'wasteAssetCreationPolicy' ||
            typeof asset.policyContextRef.code !== 'string' ||
            !asset.policyContextRef.code ||
            typeof SERVICE.DefaultWasteAssetCreationService?.settlementRefs !== 'function'
        )
            conflict('SOURCE_SETTLEMENT_INTENT');
        const expected = SERVICE.DefaultWasteAssetCreationService.settlementRefs(
            'reward',
            asset.code,
            asset.originalOwnerRef,
            refs[0].policyCode,
            { correlationId: asset.correlationId, idempotencyKey: asset.idempotencyKey }
        );
        // Persistence drops undefined optional fields; every persisted field must still be canonical.
        const compact = value => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
        if (!isDeepStrictEqual(compact(refs), compact(expected))) conflict('SOURCE_SETTLEMENT_INTENT');
        let events;
        try {
            events = await SERVICE.DefaultWastePersistenceService.list(
                'wasteAssetOwnershipEvent',
                request,
                { code: asset.code + '_OWNERSHIP_CREATE' },
                2
            );
        } catch (error) {
            this.recoveryReadFailure(error, 'SOURCE_CREATION_READ', 'SOURCE_CREATION_READ', 'SOURCE_CREATION_BINDING');
        }
        if (!Array.isArray(events) || events.length !== 1) conflict('SOURCE_CREATION_READ');
        const event = events[0],
            tenant = request.authData?.tenant;
        if (
            !tenant ||
            request.tenant !== tenant ||
            [event.tenant, event.tenantCode].some(value => value !== undefined && value !== tenant) ||
            event.active === false ||
            event.revision !== 0 ||
            event.assetCode !== asset.code ||
            event.code !== asset.code + '_OWNERSHIP_CREATE' ||
            event.transferType !== 'CREATE' ||
            event.transferStatus !== 'COMPLETED' ||
            event.policyCode !== asset.policyContextRef.code ||
            event.idempotencyKey !== asset.idempotencyKey ||
            event.correlationId !== asset.correlationId ||
            !isDeepStrictEqual(event.toOwnerRef, asset.originalOwnerRef) ||
            !isDeepStrictEqual(event.triggerRef, {
                module: 'wasteSubmission',
                schema: 'wasteSubmission',
                code: submission.code,
            }) ||
            !isDeepStrictEqual(compact(event.rewardSettlementRefs), compact(expected)) ||
            [
                'fromOwnerRef',
                'commerceProjectionRef',
                'commerceOrderRef',
                'paymentRef',
                'couponEntitlementRef',
                'movementRef',
                'complianceEvidenceRef',
            ].some(key => event[key] !== undefined) ||
            (event.metadata !== undefined && !isDeepStrictEqual(event.metadata, {}))
        )
            conflict('SOURCE_CREATION_BINDING');
    },

    /**
     * Qualifies one immutable original CONFIRMED assessment in the authenticated tenant. No writes or Rules evaluation.
     * @param {Object} request reward assessment request with the caller’s scope.
     * @param {Object} submission Current Engagement record.
     * @param {Object} asset Submitted waste asset.
     * @returns {Promise<Object>}
     */
    savedConfirmed: async function (request, submission, asset) {
        const store = SERVICE.DefaultWastePersistenceService;
        const access = SERVICE.DefaultWasteOperationalAccessService;
        await access.authorize(request, 'waste.review.approve');
        await access.assertRecord(request, 'waste.review.approve', submission);
        const conflict = check => this.failQualification(check);
        const tenant = request.authData?.tenant;
        const checkTenant = (record, check = 'SOURCE_TENANT') => {
            if (
                !tenant ||
                typeof tenant !== 'string' ||
                request.tenant !== tenant ||
                request.authData?.tenant !== tenant ||
                [request.tenantCode, request.authData?.tenantCode, record?.tenant, record?.tenantCode].some(
                    value => value !== undefined && value !== tenant
                )
            )
                conflict(check);
        };
        const sameRef = (left, right) =>
            left?.module === right?.module &&
            left?.schema === right?.schema &&
            typeof left?.code === 'string' &&
            left.code === right?.code;
        checkTenant(submission);
        checkTenant(asset);
        try {
            store.revision(submission, request.expectedRevision);
        } catch (error) {
            error.rewardRecoveryCheck = 'SOURCE_REVISION';
            throw error;
        }
        if (request.authData?.principalType !== 'human' || !request.authData.loginId) conflict('SOURCE_HUMAN');
        if (
            submission.code !== request.code ||
            submission.submissionStatus !== 'APPROVED' ||
            submission.active === false
        )
            conflict('SOURCE_APPROVAL');
        if (asset.active === false || asset.sourceSubmissionCode !== submission.code) conflict('SOURCE_ASSET');
        if (
            !sameRef(asset.verificationRef, submission.verificationRef) ||
            submission.verificationRef?.module !== 'wasteVerification' ||
            submission.verificationRef.schema !== 'wasteVerification'
        )
            conflict('SOURCE_VERIFICATION');
        if (
            !sameRef(asset.ownerRef, submission.submitterRef) ||
            asset.ownerRef?.module !== 'profile' ||
            asset.ownerRef.schema !== 'customer'
        )
            conflict('SOURCE_OWNER');
        if (asset.metadata?.confirmedRewardAssessmentRef !== undefined) conflict('SOURCE_REFERENCE_PRESENT');
        if (asset.metadata?.settlementStatus !== 'PENDING') conflict('SOURCE_SETTLEMENT_STATE');
        await this.assertRecoverySettlementEvidence(request, submission, asset);
        let rows;
        try {
            rows = await store.list(
                'wasteRewardAssessment',
                request,
                {
                    submissionCode: submission.code,
                    assetCode: asset.code,
                    assessmentType: 'CONFIRMED',
                },
                2
            );
        } catch (error) {
            this.recoveryReadFailure(error, 'ASSESSMENT_READ', 'ASSESSMENT_MULTIPLE', 'ASSESSMENT_TENANT');
        }
        if (!Array.isArray(rows)) conflict('ASSESSMENT_READ');
        if (!rows.length) this.failQualification('ASSESSMENT_ABSENT', 'ERR_EWASTE_REWARD_RECOVERY_NOT_FOUND');
        if (rows.length !== 1) conflict('ASSESSMENT_MULTIPLE');
        const assessment = rows[0];
        checkTenant(assessment, 'ASSESSMENT_TENANT');
        let decisions;
        try {
            decisions = await store.list('wasteVerification', request, { code: submission.verificationRef.code }, 2);
        } catch (error) {
            this.recoveryReadFailure(error, 'APPROVAL_READ', 'APPROVAL_READ', 'APPROVAL_TENANT');
        }
        if (!Array.isArray(decisions) || decisions.length !== 1) conflict('APPROVAL_READ');
        const decision = decisions[0];
        checkTenant(decision, 'APPROVAL_TENANT');
        const metadata = submission.metadata || {},
            command = metadata.reviewCommand;
        const source = assessment.inputSnapshot?.metadata;
        const status = assessment.inputSnapshot?.properties?.['verification.status'];
        if (
            !command ||
            command.decision !== 'APPROVED' ||
            !Number.isSafeInteger(command.expectedRevision) ||
            typeof metadata.reviewKey !== 'string' ||
            !metadata.reviewKey ||
            !metadata.reviewDigest
        )
            conflict('APPROVAL_COMMAND');
        if (
            metadata.reviewDigest !==
            SERVICE.DefaultWasteVerificationOperationService.commandDigest({
                code: submission.code,
                expectedRevision: command.expectedRevision,
                payload: command,
            })
        )
            conflict('APPROVAL_DIGEST');
        if (
            decision.code !== submission.verificationRef.code ||
            decision.active === false ||
            decision.submissionCode !== submission.code ||
            decision.verificationStatus !== 'APPROVED'
        )
            conflict('APPROVAL_DECISION');
        if (
            !sameRef(decision.verifiedBy, metadata.reviewPrincipal) ||
            !sameRef(decision.verifiedBy, metadata.approvedBy)
        )
            conflict('APPROVAL_ACTOR');
        if (
            assessment.active === false ||
            assessment.revision !== 0 ||
            assessment.assessmentType !== 'CONFIRMED' ||
            assessment.submissionCode !== submission.code ||
            assessment.assetCode !== asset.code
        )
            conflict('ASSESSMENT_IDENTITY');
        if (!sameRef(assessment.sourceVerificationRef, submission.verificationRef)) conflict('ASSESSMENT_VERIFICATION');
        if (submission.impactRef && !sameRef(assessment.sourceImpactRef, submission.impactRef))
            conflict('ASSESSMENT_IMPACT');
        if (
            !Number.isSafeInteger(assessment.sourceRevision) ||
            assessment.sourceRevision <= command.expectedRevision ||
            assessment.sourceRevision > submission.revision
        )
            conflict('ASSESSMENT_REVISION');
        if (
            source?.submissionRevision !== assessment.sourceRevision ||
            source?.submissionCode !== submission.code ||
            source?.assessmentType !== 'CONFIRMED'
        )
            conflict('INPUT_SOURCE');
        if (
            status?.available !== true ||
            status.value !== 'APPROVED' ||
            status.source !== 'WASTE_VERIFICATION' ||
            status.quality !== 'OPERATOR_VERIFIED'
        )
            conflict('INPUT_VERIFICATION');
        if (assessment.idempotencyKey !== metadata.reviewKey + ':confirmed-reward') conflict('ASSESSMENT_KEY');
        if (
            !Number.isSafeInteger(assessment.policyVersion) ||
            assessment.policyVersion < 1 ||
            !Number.isSafeInteger(assessment.bandSetVersion) ||
            assessment.bandSetVersion < 1 ||
            !assessment.policyCode ||
            !assessment.bandSetCode ||
            !assessment.propertyCatalogueCode ||
            !assessment.propertyCatalogueVersion
        )
            conflict('POLICY_PINS');
        if (
            assessment.code !==
            this.assessmentCode({ submission, sourceRevision: assessment.sourceRevision }, 'CONFIRMED', {
                ruleSetCode: assessment.policyCode,
                version: assessment.policyVersion,
            })
        )
            conflict('ASSESSMENT_CODE');
        if (
            !Number.isFinite(Date.parse(assessment.calculatedAt)) ||
            !Number.isFinite(Date.parse(metadata.reviewedAt)) ||
            Date.parse(assessment.calculatedAt) < Date.parse(metadata.reviewedAt)
        )
            conflict('ASSESSMENT_TIME');
        const facts = metadata.reviewedFacts;
        if (!facts || !isDeepStrictEqual(facts, decision.verifiedFacts)) conflict('ORIGINAL_FACTS');
        for (const [field, property] of Object.entries({
            itemTypeCode: 'asset.itemType',
            categoryCode: 'asset.category',
            quantity: 'asset.quantity',
            conditionGrade: 'asset.condition',
            weight: 'asset.recordedWeight',
        })) {
            if (facts[field] === undefined || facts[field] === null) continue;
            const saved = assessment.inputSnapshot.properties[property];
            const expected = field === 'weight' ? Number(facts[field]) : facts[field];
            if (saved?.available !== true || saved.value !== expected) conflict('INPUT_FACTS');
        }
        if (asset.metadata.confirmedReward && asset.metadata.confirmedReward.assessmentCode !== assessment.code)
            conflict('SAVED_SUMMARY');
        this.assertSavedEvaluation(assessment);
        return assessment;
    },

    /**
     * Evaluate reward evidence and save the assessment only if source and policy still match. Reuse an identical assessment and reject conflicting replay.
     * @param {Object} request Caller context with submission, sourceRevision, tenant, authData, asset.
     * @param {string} assessmentType Reward assessment phase.
     * @returns {Promise} A persisted assessment or its verified replay. No wallet credit is issued.
     * @throws {Error} Reward assessment requires a waste submission or Unsupported reward assessment type.
     * @sideEffects Saves new evidence only after the replay and revision checks.
     */
    assess: async function (request, assessmentType) {
        if (!request || !request.submission || !request.submission.code)
            throw new Error('Reward assessment requires a waste submission');
        if (!['ESTIMATED', 'CONFIRMED', 'RECALCULATED'].includes(assessmentType))
            throw new Error('Unsupported reward assessment type');

        const revision = request.submission.revision;
        if (
            !Number.isSafeInteger(revision) ||
            revision < 0 ||
            (request.sourceRevision !== undefined && request.sourceRevision !== revision)
        )
            throw new Error('Reward assessment requires the current submission revision');
        const selection = () => ({
            tenant: request.tenant,
            scope: this.scope(request),
            auth: request.authData,
            submission: request.submission,
            assetCode: request.asset?.code,
            sourceRevision: request.sourceRevision,
            facts: request.facts,
            descriptor: request.descriptor,
            impact: request.impact,
            verification: request.verification,
        });
        const original = structuredClone(selection());
        const policy = structuredClone(await this.resolvePolicy(request));
        let bands = await this.loadBandVersion(request, policy);
        let context = SERVICE.DefaultEWasteRewardContextService.build(
            Object.assign({}, request, {
                assessmentType: assessmentType,
            })
        );
        let provider = SERVICE.DefaultRulePropertyCatalogueRegistryService.getProvider(
            this.settings(request.tenant).propertyProviderCode
        );
        let catalogue = provider.getCatalogue({
            tenant: request.tenant,
            assessmentType: assessmentType,
        });
        if (
            policy.propertyCatalogueVersion !== undefined &&
            policy.propertyCatalogueVersion !== null &&
            String(policy.propertyCatalogueVersion) !== String(catalogue.version)
        ) {
            throw new Error('Effective eWaste reward policy references a different property-catalogue version');
        }

        let evaluation = SERVICE.DefaultRuleEvaluationService.evaluate({
            ruleSet: {
                code: policy.ruleSetCode || policy.code,
                version: policy.version,
                minimumScore: policy.minimumScore,
                maximumScore: policy.maximumScore,
                groups: (policy.definition && policy.definition.groups) || [],
                scoreBands: bands.bands,
                gapBehavior: bands.gapBehavior || 'REJECT',
            },
            propertyProviderCode: this.settings(request.tenant).propertyProviderCode,
            propertyCatalogueCode: catalogue.code,
            propertyCatalogueVersion: catalogue.version,
            bandSetCode: bands.bandSetCode,
            bandSetVersion: bands.version,
            input: context,
            correlationId: request.correlationId || request.requestId,
        });

        let rewardOutcome = evaluation.rewardOutcome || {};
        let rewardTypeCode = rewardOutcome.rewardTypeCode || rewardOutcome.typeCode;
        if (!rewardTypeCode) throw new Error('Reward score band must define rewardTypeCode');
        let explanation = this.collectExplanation(evaluation.groupResults);
        let code = this.assessmentCode(request, assessmentType, policy);
        let existing = await this.existing(request, code);
        if (!isDeepStrictEqual(selection(), original)) throw new Error('Reward source changed during assessment');
        if (existing) {
            if (
                existing.active === false ||
                existing.submissionCode !== request.submission.code ||
                existing.sourceRevision !== revision ||
                existing.assessmentType !== assessmentType ||
                existing.assetCode !== request.asset?.code ||
                existing.policyCode !== (policy.ruleSetCode || policy.code) ||
                existing.policyVersion !== Number(policy.version) ||
                existing.bandSetCode !== bands.bandSetCode ||
                existing.bandSetVersion !== bands.version ||
                existing.scoreBandCode !== evaluation.scoreBandCode ||
                existing.rewardTypeCode !== rewardTypeCode ||
                existing.calculatedScore !== String(evaluation.calculatedScore) ||
                existing.finalScore !== String(evaluation.finalScore) ||
                existing.rewardAmount !== this.normalizedAmount(rewardOutcome) ||
                !isDeepStrictEqual(existing.rewardOutcome, rewardOutcome)
            )
                throw new Error('Reward assessment replay conflicts with the original scope or outcome');
            if (
                existing.sourceHash !== evaluation.sourceHash &&
                !SERVICE.DefaultRuleEvaluationService.matchesPreviousExplanation(
                    evaluation,
                    existing.sourceHash,
                    existing.calculationBreakdown?.groupResults,
                    existing.skippedRules
                )
            )
                throw new Error('Reward assessment replay conflicts with previously recorded evaluation evidence');
            return existing;
        }

        let submission = request.submission;
        let sourceRevision = Number(
            request.sourceRevision !== undefined ? request.sourceRevision : submission.revision || 0
        );
        let idempotencyKey =
            request.idempotencyKey ||
            crypto.createHash('sha256').update([code, evaluation.sourceHash].join(':')).digest('hex');

        let model = {
            code: code,
            active: true,
            name: { en: assessmentType + ' reward assessment ' + submission.code },
            submissionCode: submission.code,
            assetCode: request.asset && request.asset.code,
            assessmentType: assessmentType,
            calculatedScore: String(evaluation.calculatedScore),
            finalScore: String(evaluation.finalScore),
            scoreBandCode: evaluation.scoreBandCode,
            rewardTypeCode: rewardTypeCode,
            rewardAmount: this.normalizedAmount(rewardOutcome),
            rewardOutcome: rewardOutcome,
            policyCode: policy.ruleSetCode || policy.code,
            policyVersion: Number(policy.version),
            policyLineage: policy.lineage || [],
            bandSetCode: bands.bandSetCode,
            bandSetVersion: Number(bands.version),
            propertyCatalogueCode: catalogue.code,
            propertyCatalogueVersion: String(catalogue.version),
            matchedRules: evaluation.matchedRules,
            skippedRules: evaluation.skippedRules,
            fallbackInputs: explanation.fallbackInputs,
            qualityExcludedInputs: explanation.qualityExcludedInputs,
            calculationBreakdown: {
                groupResults: evaluation.groupResults,
                calculatedScore: evaluation.calculatedScore,
                finalScore: evaluation.finalScore,
                scoreBandCode: evaluation.scoreBandCode,
            },
            inputSnapshot: context,
            sourceImpactRef:
                request.impact && request.impact.code
                    ? {
                          module: 'wasteImpact',
                          schema: 'wasteImpactResult',
                          code: request.impact.code,
                      }
                    : undefined,
            sourceVerificationRef:
                request.verification && request.verification.code
                    ? {
                          module: 'wasteVerification',
                          schema: 'wasteVerification',
                          code: request.verification.code,
                      }
                    : undefined,
            sourceRevision: sourceRevision,
            calculatedAt: new Date(),
            correlationId: request.correlationId,
            idempotencyKey: idempotencyKey,
            sourceHash: evaluation.sourceHash,
            metadata: { settlementTerms: this.settlementTerms(rewardOutcome, request.tenant) },
            revision: 0,
        };
        // Do not commit an award under a policy that expired or changed while reading owner evidence.
        const current = await this.resolvePolicy(request);
        if (
            !isDeepStrictEqual(selection(), original) ||
            !isDeepStrictEqual({ ...current, resolvedAt: undefined }, { ...policy, resolvedAt: undefined })
        )
            throw new Error('Reward policy changed during assessment');
        let response = await SERVICE.DefaultWasteRewardAssessmentService.save(
            this.serviceRequest(request, {
                model: structuredClone(model),
                options: { recursive: false, insertOnly: true },
            })
        );
        return this.savedAssessment(response, model);
    },

    /**
     * Record a provisional reward against the estimated evidence.
     * @param {Object} request reward assessment request in the caller’s scope.
     * @returns {Promise}
     */
    assessEstimated: function (request) {
        return this.assess(request, 'ESTIMATED');
    },

    /**
     * Assess the verified submission using confirmed evidence.
     * @param {Object} request reward assessment request in the caller’s scope.
     * @returns {Promise}
     */
    assessConfirmed: function (request) {
        return this.assess(request, 'CONFIRMED');
    },

    /**
     * Recalculate a confirmed assessment under the recalculation identity.
     * @param {Object} request reward assessment request in the caller’s scope.
     * @returns {Promise}
     */
    reassessConfirmed: function (request) {
        return this.assess(request, 'RECALCULATED');
    },
};
