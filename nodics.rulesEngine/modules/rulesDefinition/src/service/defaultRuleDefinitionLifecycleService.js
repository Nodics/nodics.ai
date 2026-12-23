/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const crypto = require('node:crypto');
const { confirmedRuleWrite } = require('../utils/utils');
const {
    isAcknowledgedGeneratedFind,
} = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module rulesDefinition/src/service/defaultRuleDefinitionLifecycleService
 * @description Owns governed rule-set and score-band draft, validation, immutable publication and next-draft preparation.
 * @layer service
 * @owner rulesDefinition
 * @override A later active module can extend DefaultRuleDefinitionLifecycleService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Reports expected domain failures without exposing internal exception details.
     * @param {*} message Diagnostic for the caller.
     * @param {string} [code] Owner identifier.
     * @returns {Error}
     */
    inputError: function (message, code = 'ERR_RULE_DEF_00001') {
        return typeof CLASSES !== 'undefined' && CLASSES.NodicsError
            ? new CLASSES.NodicsError(code, message)
            : new Error(message);
    },

    /**
     * Resolve tenant scope from the request and active defaults.
     * @param {Object} request Caller context with tenant, authData.
     * @returns {string}
     * @throws {Error} The requested lifecycle transition does not meet owner checks.
     */
    tenant: function (request) {
        const selected = request?.tenant;
        const signed = request?.authData?.tenant;
        if (selected && signed && selected !== signed) throw this.inputError('Rule definition tenant did not match');
        return (
            selected ||
            signed ||
            (typeof CONFIG !== 'undefined' && CONFIG.get && CONFIG.get('defaultTenant')) ||
            'default'
        );
    },

    /**
     * Choose the authenticated identity for the rule change.
     * @param {Object} request Caller context with authData.
     * @returns {string|undefined}
     */
    actor: function (request) {
        let auth = (request && request.authData) || {};
        return auth.loginId || auth.code || auth.userId || auth.serviceId;
    },

    /**
     * Preserve the caller context when delegating a schema operation.
     * @param {Object} request Caller context with authData.
     * @param {Object} additions Fields to overlay on the delegated request.
     * @returns {Object}
     */
    serviceRequest: function (request, additions) {
        return Object.assign(
            {
                tenant: this.tenant(request),
                authData: request && request.authData,
                options: { recursive: false },
            },
            additions || {}
        );
    },

    /**
     * Locate persistence for editable rule sets.
     * @returns {Object}
     */
    ruleSetService: function () {
        return SERVICE.DefaultRuleSetService;
    },

    /**
     * Locate persistence for immutable rule versions.
     * @returns {Object}
     */
    ruleSetVersionService: function () {
        return SERVICE.DefaultRuleSetVersionService;
    },

    /**
     * Locate the score band set owner.
     * @returns {Object}
     */
    bandSetService: function () {
        return SERVICE.DefaultScoreBandSetService;
    },

    /**
     * Locate the score band version owner.
     * @returns {Object}
     */
    bandSetVersionService: function () {
        return SERVICE.DefaultScoreBandSetVersionService;
    },

    /**
     * Resolve the validator for rule definitions and score bands.
     * @returns {Object}
     */
    validationService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleDefinitionValidationService
            ? SERVICE.DefaultRuleDefinitionValidationService
            : require('./defaultRuleDefinitionValidationService');
    },

    /**
     * Resolve the service recording rule changes.
     * @returns {Object}
     */
    auditService: function () {
        return typeof SERVICE !== 'undefined' && SERVICE.DefaultRuleAuditService
            ? SERVICE.DefaultRuleAuditService
            : require('./defaultRuleAuditService');
    },

    /**
     * Require current simulation evidence for the draft and its band version.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Object} ruleSet Current rule set and draft.
     * @returns {Promise}
     * @throws {Error} The requested lifecycle transition does not meet owner checks.
     */
    assertCurrentSimulation: async function (request, ruleSet) {
        let simulation = ruleSet.lastSimulation || {};
        let bandVersion = ruleSet.scoreBandSetCode
            ? await this.currentBandVersion(request, ruleSet.scoreBandSetCode)
            : null;
        let bandMismatch = bandVersion
            ? simulation.bandSetCode !== bandVersion.bandSetCode ||
              Number(simulation.bandSetVersion) !== Number(bandVersion.version)
            : Boolean(simulation.bandSetCode || simulation.bandSetVersion);
        if (
            !simulation.sourceHash ||
            Number(simulation.draftRevision) !== Number(ruleSet.draftRevision || 1) ||
            bandMismatch
        ) {
            throw new Error(
                'Run a successful simulation for the current rule version and any selected score-band version before submission or publication'
            );
        }
        return bandVersion;
    },

    /**
     * Test the bounded identifier syntax used by rule and band sets.
     * @param {*} value Input value.
     * @returns {boolean}
     */
    isCode: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
    },

    /**
     * Reject an invalid code before issuing a lookup.
     * @param {*} value Input value.
     * @returns {string}
     * @throws {Error} Rule definition code is invalid.
     */
    assertCode: function (value) {
        if (!this.isCode(value)) throw new Error('Rule definition code is invalid');
        return value;
    },

    /**
     * Extract the mutation model from the submitted request.
     * @param {Object} request Caller context with model, body, ruleSet, bandSet.
     * @returns {Object}
     * @throws {Error} The requested lifecycle transition does not meet owner checks.
     */
    modelOf: function (request) {
        const model = (request && (request.model || request.body || request.ruleSet || request.bandSet)) || {};
        if (model.tenant !== undefined && model.tenant !== this.tenant(request))
            throw this.inputError('Rule definition tenant did not match');
        return model;
    },

    /**
     * Reads at most one acknowledged, complete record for the exact owner selectors.
     * @param {*} response Owner response.
     * @param {*} [query] Scoped selection.
     * @param {string} tenant Resolved tenant code.
     * @returns {Object|undefined}
     */
    one: function (response, query = {}, tenant) {
        if (!isAcknowledgedGeneratedFind(response) || response.result == null)
            throw new Error('Rule definition owner read was not confirmed');
        const rows = Array.isArray(response.result) ? response.result : [response.result];
        if (
            rows.length > 1 ||
            [response.count, response.total, response.totalCount].some(
                value => value !== undefined && value !== rows.length
            ) ||
            rows.some(
                row =>
                    !row ||
                    typeof row !== 'object' ||
                    Array.isArray(row) ||
                    (tenant !== undefined && row.tenant !== undefined && row.tenant !== tenant) ||
                    Object.entries(query).some(([key, value]) => row[key] !== value)
            )
        )
            throw new Error('Rule definition owner read was not confirmed');
        return rows[0];
    },

    /**
     * Looks up one tenant-bound declaration or immutable version through its generated owner.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} service Selected schema owner.
     * @param {*} query Scoped selection.
     * @returns {Promise<Object|undefined>}
     */
    exactRecord: async function (request, service, query) {
        const tenant = this.tenant(request);
        const response = await service.get(
            this.serviceRequest(request, {
                query: { ...query },
                options: { recursive: false, skipItemCache: true },
                searchOptions: { pageSize: 2, pageNumber: 1 },
            })
        );
        return this.one(response, query, tenant);
    },

    /**
     * Look up the tenant’s rule set by code.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     */
    findRuleSet: async function (request, code) {
        return this.exactRecord(request, this.ruleSetService(), { code: this.assertCode(code) });
    },

    /**
     * Fail when the selected rule set is absent.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     * @throws {Error} Rule set was not found.
     */
    requireRuleSet: async function (request, code) {
        let row = await this.findRuleSet(request, code);
        if (!row) throw new Error('Rule set was not found');
        return row;
    },

    /**
     * Look up a score band set by tenant and code.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     */
    findBandSet: async function (request, code) {
        return this.exactRecord(request, this.bandSetService(), { code: this.assertCode(code) });
    },

    /**
     * Require the selected score band set to exist.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {string} code Owner identifier.
     * @returns {Promise}
     * @throws {Error} Score band set was not found.
     */
    requireBandSet: async function (request, code) {
        let row = await this.findBandSet(request, code);
        if (!row) throw new Error('Score band set was not found');
        return row;
    },

    /**
     * Fingerprint the serialized rule payload for version comparisons.
     * @param {*} payload Submitted data.
     * @returns {string}
     */
    checksum: function (payload) {
        return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    },

    /**
     * Classify a published version against its validity interval.
     * @param {*} effectiveFrom Start of validity.
     * @param {*} effectiveTo End of validity.
     * @param {*} now Evaluation instant.
     * @returns {string}
     */
    publishedStatus: function (effectiveFrom, effectiveTo, now) {
        now = now || new Date();
        if (effectiveTo && new Date(effectiveTo) <= now) return 'EXPIRED';
        if (effectiveFrom && new Date(effectiveFrom) > now) return 'SCHEDULED';
        return 'ACTIVE';
    },

    /**
     * Create the first rule set draft and record the lifecycle event.
     * @param {Object} request Caller context with validationContext.
     * @returns {Promise}
     * @throws {Error} Rule set already exists.
     */
    createRuleSet: async function (request) {
        let model = Object.assign({}, this.modelOf(request));
        this.assertCode(model.code);
        if (await this.findRuleSet(request, model.code)) throw new Error('Rule set already exists');
        let validation = this.validationService().validateDefinition({
            definition: model.definition,
            propertyProviderCode: model.propertyProviderCode,
            tenant: this.tenant(request),
            context: { ...request.validationContext, tenant: this.tenant(request) },
        });
        let now = new Date();
        Object.assign(model, {
            status: 'DRAFT',
            currentVersion: 0,
            draftRevision: 1,
            validation: validation,
            createdBy: this.actor(request),
            createdAt: now,
            active: true,
        });
        delete model.approval;
        delete model.lastSimulation;
        const saved = await this.createDraft(request, this.ruleSetService(), model);
        await this.auditService().record(request, {
            ruleSetCode: model.code,
            draftRevision: model.draftRevision,
            eventType: 'RULE_SET_CREATED',
            outcome: 'SUCCESS',
            metadata: { valid: validation.valid, issueCount: validation.issues.length },
        });
        return { code: 'RULE_SET_CREATED', data: saved };
    },

    /**
     * Creates a new draft once and verifies its original identity before acknowledging creation.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} owner Draft persistence service.
     * @param {Object} model Fields supplied for persistence.
     * @returns {Promise<Object>}
     */
    createDraft: async function (request, owner, model) {
        const response = await owner.save(
            this.serviceRequest(request, {
                model,
                options: { recursive: false, insertOnly: true },
            })
        );
        const saved = confirmedRuleWrite(response, 'SUC_SAVE_00000');
        if (
            !saved ||
            (saved.tenant !== undefined && saved.tenant !== this.tenant(request)) ||
            ['code', 'draftRevision', 'status', 'currentVersion'].some(key => saved[key] !== model[key])
        )
            throw this.inputError('The new draft could not be confirmed.');
        return saved;
    },

    /**
     * Rejects a stale explicitly reviewed draft before validation or any lifecycle write.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} current Current owner record.
     * @returns {void}
     */
    assertExpectedDraft: function (request, current) {
        const expected = this.modelOf(request).expectedDraftRevision;
        if (
            expected !== undefined &&
            (!Number.isSafeInteger(expected) || expected < 1 || expected !== Number(current.draftRevision || 1))
        )
            throw this.inputError(
                'The draft revision changed. Reload and review it before continuing.',
                'ERR_RULE_DEF_00002'
            );
    },

    /**
     * Requires an acknowledged single-record compare-and-set; no replay is inferred.
     * @param {*} response Owner response.
     * @returns {void}
     */
    assertDraftWrite: function (response) {
        const result = confirmedRuleWrite(response, 'SUC_UPD_00000');
        if (
            !result ||
            (result.modifiedCount ?? result.nModified) !== 1 ||
            [result.matchedCount, result.n, result.modifiedCount, result.nModified].some(
                count => count !== undefined && count !== 1
            )
        )
            throw this.inputError(
                'The draft write could not be confirmed. Reload its current revision before continuing.',
                'ERR_RULE_DEF_00002'
            );
    },

    /**
     * Persist a revision-checked edit to the current rule draft.
     * @param {Object} request Caller context with ruleSetCode, validationContext.
     * @returns {Promise}
     * @throws {Error} Only draft rule sets can be updated or This draft is awaiting approval and cannot be edited.
     */
    updateRuleSetDraft: async function (request) {
        let current = await this.requireRuleSet(request, request.ruleSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status !== 'DRAFT') throw new Error('Only draft rule sets can be updated');
        if (current.approval && current.approval.status === 'PENDING')
            throw new Error('This draft is awaiting approval and cannot be edited');
        let patch = Object.assign({}, this.modelOf(request));
        delete patch.expectedDraftRevision;
        ['code', 'status', 'currentVersion', 'createdBy', 'createdAt', 'publishedAt'].forEach(key => delete patch[key]);
        let validation = this.validationService().validateDefinition({
            definition: patch.definition || current.definition,
            propertyProviderCode: patch.propertyProviderCode || current.propertyProviderCode,
            tenant: this.tenant(request),
            context: { ...request.validationContext, tenant: this.tenant(request) },
        });
        patch.validation = validation;
        patch.draftRevision = Number(current.draftRevision || 1) + 1;
        delete patch.lastSimulation;
        delete patch.approval;
        this.assertDraftWrite(
            await this.ruleSetService().update(
                this.serviceRequest(request, {
                    query: {
                        code: current.code,
                        status: 'DRAFT',
                        draftRevision: Number(current.draftRevision || 1),
                        'approval.status': { $ne: 'PENDING' },
                    },
                    model: { $set: patch, $unset: { lastSimulation: 1, approval: 1 } },
                })
            )
        );
        await this.auditService().record(request, {
            ruleSetCode: current.code,
            draftRevision: patch.draftRevision,
            eventType: 'RULE_SET_DRAFT_UPDATED',
            outcome: 'SUCCESS',
            metadata: { valid: validation.valid, issueCount: validation.issues.length },
        });
        return {
            code: 'RULE_SET_UPDATED',
            data: { code: current.code, draftRevision: patch.draftRevision, validation: validation },
        };
    },

    /**
     * Check the selected draft and return validation evidence.
     * @param {Object} request Caller context with ruleSetCode, validationContext.
     * @returns {Promise}
     * @throws {Error} The requested lifecycle transition does not meet owner checks.
     */
    validateRuleSetDraft: async function (request) {
        let current = await this.requireRuleSet(request, request.ruleSetCode);
        this.assertExpectedDraft(request, current);
        let validation = this.validationService().validateDefinition({
            definition: current.definition,
            propertyProviderCode: current.propertyProviderCode,
            tenant: this.tenant(request),
            context: { ...request.validationContext, tenant: this.tenant(request) },
        });
        let dateValidation = this.validationService().validateDates(current.effectiveFrom, current.effectiveTo);
        validation.issues = validation.issues.concat(dateValidation.issues);
        validation.valid = validation.issues.length === 0;
        const response = await this.ruleSetService().update(
            this.serviceRequest(request, {
                query: {
                    code: current.code,
                    status: current.status,
                    draftRevision: Number(current.draftRevision || 1),
                },
                model: { $set: { validation } },
            })
        );
        const receipt = confirmedRuleWrite(response, 'SUC_UPD_00000');
        // Revalidating identical material can legitimately match one row without modifying it.
        const matched = receipt?.matchedCount ?? receipt?.n ?? receipt?.modifiedCount ?? receipt?.nModified;
        if (
            matched !== 1 ||
            [receipt?.modifiedCount, receipt?.nModified].some(
                value => value !== undefined && value !== 0 && value !== 1
            )
        )
            throw this.inputError('The draft validation write could not be confirmed.');
        if (!validation.valid) {
            let error = this.inputError(
                'Correct the conditions shown in the saved draft validation before continuing.'
            );
            error.issues = validation.issues;
            throw error;
        }
        return { code: 'RULE_SET_VALID', data: validation };
    },

    /**
     * Loads the exact immutable published band-set version pinned by a governed rule or assessment.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {string} bandSetCode Selected band set.
     * @param {*} version Requested version identifier.
     * @returns {Promise<Object>}
     */
    requireBandVersion: async function (request, bandSetCode, version) {
        const number = typeof version === 'string' && /^[1-9][0-9]*$/.test(version) ? Number(version) : version;
        if (!Number.isSafeInteger(number) || number < 1)
            throw new Error('Referenced score band set has no published version');
        const row = await this.exactRecord(request, this.bandSetVersionService(), {
            bandSetCode: this.assertCode(bandSetCode),
            version: number,
        });
        if (!row) throw new Error('Referenced score band version was not found');
        return row;
    },

    /**
     * Resolves the current mutable pointer only for callers that requested the current band version.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {string} bandSetCode Selected band set.
     * @returns {Promise<Object|null>}
     */
    currentBandVersion: async function (request, bandSetCode) {
        if (!bandSetCode) return null;
        const bandSet = await this.requireBandSet(request, bandSetCode);
        return this.requireBandVersion(request, bandSetCode, bandSet.currentVersion);
    },

    /**
     * Stores an immutable candidate once, then advances its original reviewed draft on one acknowledged comparison.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} current Current owner record.
     * @param {*} immutable Reviewed version evidence.
     * @param {Object} versionService Immutable version writer.
     * @param {Object} headService Current draft writer.
     * @param {*} headFields Fields advanced with this version.
     * @param {*} [guards] Required write preconditions.
     * @returns {Promise<void>}
     */
    commitPublishedVersion: async function (
        request,
        current,
        immutable,
        versionService,
        headService,
        headFields,
        guards = {}
    ) {
        immutable.draftRevision = current.draftRevision ?? 1;
        if (!Number.isSafeInteger(immutable.draftRevision) || immutable.draftRevision < 1)
            throw this.inputError('The source draft revision is unavailable.');
        immutable.checksum = this.checksum(immutable);
        const response = await versionService.save(
            this.serviceRequest(request, {
                model: immutable,
                options: { recursive: false, insertOnly: true },
            })
        );
        const saved = confirmedRuleWrite(response, 'SUC_SAVE_00000');
        if (
            !saved ||
            (saved.tenant !== undefined && saved.tenant !== this.tenant(request)) ||
            ['code', 'ruleSetCode', 'bandSetCode', 'version', 'draftRevision', 'checksum', 'status', 'active'].some(
                key => immutable[key] !== saved[key]
            )
        )
            throw this.inputError(
                'The immutable version could not be confirmed. Inspect its original identity before recovery.'
            );
        this.assertDraftWrite(
            await headService.update(
                this.serviceRequest(request, {
                    query: {
                        code: current.code,
                        status: 'DRAFT',
                        draftRevision: current.draftRevision === undefined ? { $exists: false } : current.draftRevision,
                        currentVersion:
                            current.currentVersion === undefined ? { $exists: false } : current.currentVersion,
                        ...guards,
                    },
                    model: {
                        $set: {
                            ...headFields,
                            draftRevision: immutable.draftRevision,
                            currentVersion: immutable.version,
                            status: immutable.status,
                            active: immutable.active,
                        },
                    },
                })
            )
        );
    },

    /**
     * Publish the approved draft as a version after verifying current simulation evidence.
     * @param {Object} request Caller context with ruleSetCode, approvedBy, approvedAt, changeReason, processInstanceCode.
     * @returns {Promise}
     * @throws {Error} Only draft rule sets can be published.
     */
    publishRuleSetDraft: async function (request) {
        let current = await this.requireRuleSet(request, request.ruleSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status !== 'DRAFT') throw new Error('Only draft rule sets can be published');
        await this.validateRuleSetDraft(Object.assign({}, request, { ruleSetCode: current.code }));
        let bandVersion = await this.assertCurrentSimulation(request, current);
        let version = Number(current.currentVersion || 0) + 1;
        let now = new Date();
        let status = this.publishedStatus(current.effectiveFrom, current.effectiveTo, now);
        let immutable = {
            code: current.code + '_v' + version,
            active: status === 'ACTIVE' || status === 'SCHEDULED',
            name: current.name,
            ruleSetCode: current.code,
            version: version,
            consumerModule: current.consumerModule,
            policyType: current.policyType,
            propertyProviderCode: current.propertyProviderCode,
            propertyCatalogueVersion: current.propertyCatalogueVersion,
            scopeType: current.scopeType,
            scopeCode: current.scopeCode,
            inheritsFrom: current.inheritsFrom,
            overridePolicy: current.overridePolicy,
            scoreBandSetCode: current.scoreBandSetCode,
            scoreBandSetVersion: bandVersion && bandVersion.version,
            minimumScore: current.minimumScore,
            maximumScore: current.maximumScore,
            definition: current.definition,
            effectiveFrom: current.effectiveFrom,
            effectiveTo: current.effectiveTo,
            status: status,
            publishedBy: this.actor(request),
            approvedBy: request.approvedBy,
            approvedAt: request.approvedAt,
            supersedesVersion: Number(current.currentVersion || 0) || undefined,
            changeReason: request.changeReason,
            metadata: current.metadata,
            publishedAt: now,
        };
        const approval = current.approval;
        if (
            !request.processInstanceCode ||
            approval?.status !== 'PENDING' ||
            approval.processInstanceCode !== request.processInstanceCode ||
            approval.draftRevision !== (current.draftRevision ?? 1)
        )
            throw this.inputError('The original Process review is no longer pending.');
        await this.commitPublishedVersion(
            request,
            current,
            immutable,
            this.ruleSetVersionService(),
            this.ruleSetService(),
            {
                publishedAt: now,
                approval: {
                    ...approval,
                    status: 'APPROVED',
                    decidedBy: request.approvedBy,
                    decidedAt: request.approvedAt,
                    publishedVersion: version,
                },
            },
            { 'approval.status': 'PENDING', 'approval.processInstanceCode': request.processInstanceCode }
        );
        await this.auditService().record(request, {
            ruleSetCode: current.code,
            version: version,
            draftRevision: current.draftRevision,
            eventType: 'RULE_SET_PUBLISHED',
            outcome: 'SUCCESS',
            reason: request.changeReason,
            metadata: {
                status: status,
                checksum: immutable.checksum,
                bandSetCode: bandVersion && bandVersion.bandSetCode,
                bandSetVersion: bandVersion && bandVersion.version,
            },
        });
        return {
            code: 'RULE_SET_PUBLISHED',
            data: { code: current.code, version: version, status: status, checksum: immutable.checksum },
        };
    },

    /**
     * Open the next editable revision of a rule set.
     * @param {Object} request Caller context with ruleSetCode.
     * @returns {Promise}
     * @throws {Error} Published rule-set version is required or Published rule-set version was not found.
     */
    prepareNextRuleSetDraft: async function (request) {
        let current = await this.requireRuleSet(request, request.ruleSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status === 'DRAFT') return { code: 'RULE_SET_DRAFT_READY', data: current };
        if (Number(current.currentVersion || 0) < 1) throw new Error('Published rule-set version is required');
        const version = await this.exactRecord(request, this.ruleSetVersionService(), {
            ruleSetCode: current.code,
            version: Number(current.currentVersion),
        });
        if (!version) throw new Error('Published rule-set version was not found');
        let draftRevision = Number(current.draftRevision || 1) + 1;
        this.assertDraftWrite(
            await this.ruleSetService().update(
                this.serviceRequest(request, {
                    query: {
                        code: current.code,
                        status: current.status,
                        currentVersion: current.currentVersion,
                        draftRevision: Number(current.draftRevision || 1),
                    },
                    model: {
                        $set: {
                            status: 'DRAFT',
                            definition: version.definition,
                            propertyProviderCode: version.propertyProviderCode,
                            propertyCatalogueVersion: version.propertyCatalogueVersion,
                            scopeType: version.scopeType,
                            scopeCode: version.scopeCode,
                            inheritsFrom: version.inheritsFrom,
                            overridePolicy: version.overridePolicy,
                            scoreBandSetCode: version.scoreBandSetCode,
                            minimumScore: version.minimumScore,
                            maximumScore: version.maximumScore,
                            effectiveFrom: version.effectiveFrom,
                            effectiveTo: version.effectiveTo,
                            draftRevision: draftRevision,
                            preparedFromVersion: version.version,
                        },
                        $unset: { validation: 1, lastSimulation: 1, approval: 1 },
                    },
                })
            )
        );
        await this.auditService().record(request, {
            ruleSetCode: current.code,
            draftRevision: draftRevision,
            version: version.version,
            eventType: 'RULE_SET_NEXT_DRAFT_PREPARED',
            outcome: 'SUCCESS',
        });
        return {
            code: 'RULE_SET_DRAFT_READY',
            data: { code: current.code, draftRevision: draftRevision, preparedFromVersion: version.version },
        };
    },

    /**
     * Create a score band set and its initial draft.
     * @param {Object} request Rules request in the caller’s scope.
     * @returns {Promise}
     * @throws {Error} Score band set already exists.
     */
    createBandSet: async function (request) {
        let model = Object.assign({}, this.modelOf(request));
        this.assertCode(model.code);
        if (await this.findBandSet(request, model.code)) throw new Error('Score band set already exists');
        let validation = this.validationService().validateBands(model.bands, model.gapBehavior || 'REJECT');
        Object.assign(model, {
            status: 'DRAFT',
            currentVersion: 0,
            draftRevision: 1,
            validation: validation,
            active: true,
        });
        const saved = await this.createDraft(request, this.bandSetService(), model);
        await this.auditService().record(request, {
            bandSetCode: model.code,
            draftRevision: model.draftRevision,
            eventType: 'SCORE_BAND_SET_CREATED',
            outcome: 'SUCCESS',
            metadata: { valid: validation.valid, issueCount: validation.issues.length },
        });
        return { code: 'SCORE_BAND_SET_CREATED', data: saved };
    },

    /**
     * Apply a revision-checked change to the score band draft.
     * @param {Object} request Caller context with bandSetCode.
     * @returns {Promise}
     * @throws {Error} Only draft score band sets can be updated.
     */
    updateBandSetDraft: async function (request) {
        let current = await this.requireBandSet(request, request.bandSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status !== 'DRAFT') throw new Error('Only draft score band sets can be updated');
        let patch = Object.assign({}, this.modelOf(request));
        delete patch.expectedDraftRevision;
        ['code', 'status', 'currentVersion'].forEach(key => delete patch[key]);
        let bands = patch.bands || current.bands;
        let gapBehavior = patch.gapBehavior || current.gapBehavior;
        let validation = this.validationService().validateBands(bands, gapBehavior);
        patch.validation = validation;
        patch.draftRevision = Number(current.draftRevision || 1) + 1;
        this.assertDraftWrite(
            await this.bandSetService().update(
                this.serviceRequest(request, {
                    query: { code: current.code, status: 'DRAFT', draftRevision: Number(current.draftRevision || 1) },
                    model: { $set: patch },
                })
            )
        );
        return {
            code: 'SCORE_BAND_SET_UPDATED',
            data: { code: current.code, draftRevision: patch.draftRevision, validation: validation },
        };
    },

    /**
     * Publish the validated band definitions as a version.
     * @param {Object} request Caller context with bandSetCode.
     * @returns {Promise}
     * @throws {Error} Only draft score band sets can be published.
     */
    publishBandSetDraft: async function (request) {
        let current = await this.requireBandSet(request, request.bandSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status !== 'DRAFT') throw new Error('Only draft score band sets can be published');
        let validation = this.validationService().validateBands(current.bands, current.gapBehavior);
        let dateValidation = this.validationService().validateDates(current.effectiveFrom, current.effectiveTo);
        validation.issues = validation.issues.concat(dateValidation.issues);
        validation.valid = validation.issues.length === 0;
        if (!validation.valid) {
            let error = this.inputError(
                'Correct the score band ranges: they must not overlap and must follow the configured gap policy.'
            );
            error.issues = validation.issues;
            throw error;
        }
        let version = Number(current.currentVersion || 0) + 1;
        let now = new Date();
        let status = this.publishedStatus(current.effectiveFrom, current.effectiveTo, now);
        let immutable = {
            code: current.code + '_v' + version,
            active: status === 'ACTIVE' || status === 'SCHEDULED',
            name: current.name,
            bandSetCode: current.code,
            version: version,
            consumerModule: current.consumerModule,
            outcomeType: current.outcomeType,
            bands: current.bands,
            gapBehavior: current.gapBehavior,
            effectiveFrom: current.effectiveFrom,
            effectiveTo: current.effectiveTo,
            status: status,
            publishedBy: this.actor(request),
            publishedAt: now,
        };
        await this.commitPublishedVersion(
            request,
            current,
            immutable,
            this.bandSetVersionService(),
            this.bandSetService(),
            { validation }
        );
        await this.auditService().record(request, {
            bandSetCode: current.code,
            version: version,
            draftRevision: current.draftRevision,
            eventType: 'SCORE_BAND_SET_PUBLISHED',
            outcome: 'SUCCESS',
            metadata: { status: status, checksum: immutable.checksum },
        });
        return {
            code: 'SCORE_BAND_SET_PUBLISHED',
            data: { code: current.code, version: version, status: status, checksum: immutable.checksum },
        };
    },

    /**
     * Prepare the next score band revision or return the existing draft.
     * @param {Object} request Caller context with bandSetCode.
     * @returns {Promise}
     * @throws {Error} Published score-band version is required.
     */
    prepareNextBandSetDraft: async function (request) {
        let current = await this.requireBandSet(request, request.bandSetCode);
        this.assertExpectedDraft(request, current);
        if (current.status === 'DRAFT') return { code: 'SCORE_BAND_SET_DRAFT_READY', data: current };
        if (Number(current.currentVersion || 0) < 1) throw new Error('Published score-band version is required');
        const version = await this.requireBandVersion(request, current.code, current.currentVersion);
        let draftRevision = Number(current.draftRevision || 1) + 1;
        this.assertDraftWrite(
            await this.bandSetService().update(
                this.serviceRequest(request, {
                    query: {
                        code: current.code,
                        status: current.status,
                        currentVersion: current.currentVersion,
                        draftRevision: Number(current.draftRevision || 1),
                    },
                    model: {
                        $set: {
                            status: 'DRAFT',
                            consumerModule: version.consumerModule,
                            outcomeType: version.outcomeType,
                            bands: version.bands,
                            gapBehavior: version.gapBehavior,
                            effectiveFrom: version.effectiveFrom,
                            effectiveTo: version.effectiveTo,
                            draftRevision: draftRevision,
                        },
                        $unset: { validation: 1 },
                    },
                })
            )
        );
        await this.auditService().record(request, {
            bandSetCode: current.code,
            version: version.version,
            draftRevision: draftRevision,
            eventType: 'SCORE_BAND_SET_NEXT_DRAFT_PREPARED',
            outcome: 'SUCCESS',
        });
        return {
            code: 'SCORE_BAND_SET_DRAFT_READY',
            data: { code: current.code, draftRevision: draftRevision, preparedFromVersion: version.version },
        };
    },
};
