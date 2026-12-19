/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
const crypto = require('crypto');
const engagement = require('../../../engagementCore/src/utils/utils');
const ownerContact = require('../../config/properties').contactSubmission;
const UTILS = require('../utils/utils');
/** @module contactSubmission/src/service/defaultContactSubmissionOperationService @description Implements the contact vertical slice behind the Engagement gateway. @layer service @owner contactSubmission @override Later modules may replace repositories and adapters while preserving Core intake and security contracts. */
module.exports = {
    /** Resolves the capability on the tenant already admitted by the Engagement gateway. */
    assertEnabled: function (tenant) {
        const override = CONFIG.get('engagement', tenant)?.capabilities?.contactSubmission;
        if (override === true) return;
        // Direct selection of the Engagement assembly is the receiver's opt-in. Discovery alone grants nothing.
        const registry = typeof NODICS === 'undefined' ? undefined : NODICS;
        const name = registry?.getServerName?.();
        const server = override === undefined && name && registry.resolveTopologyModule?.(
            name, 'server', registry.getSelectedEnvironmentName?.());
        const selected = server?.metaData?.nodics?.extends;
        if (!Array.isArray(selected) || !selected.some(item => item === 'engagement' || item === 'nodics.engagement') ||
            registry?.isModuleActive?.('contactSubmission') !== true || registry.isModuleActive('engagementApi') !== true) {
            throw Object.assign(new Error('contact submission is disabled'), { code: 'ERR_CONTACT_00006' });
        }
    },
    /** Supplies the effective tenant policy and registered intake and recovery services. */
    context: function (tenant) {
        this.assertEnabled(tenant);
        return { enabled: true, configuration: CONFIG.get('contactSubmission', tenant) || {}, validation: SERVICE.DefaultContactValidationService, routing: SERVICE.DefaultContactRoutingService, lifecycle: SERVICE.DefaultContactLifecycleService, coreIntake: SERVICE.DefaultEngagementIntakeService, coreValidation: SERVICE.DefaultEngagementValidationService, coreProtection: SERVICE.DefaultEngagementProtectionService, engagementRepository: SERVICE.DefaultContactEngagementRepositoryService, contactRepository: SERVICE.DefaultContactRequestRepositoryService, handoffRepository: SERVICE.DefaultContactHandoffRepositoryService };
    },
    /** Derives only the initial Contact decision. Its hash can be recomputed from the original receipt time. */
    decision: function (data, submission, context) {
        const guestPolicy = context.configuration.verification?.guestRequired;
        if (guestPolicy !== undefined && typeof guestPolicy !== 'boolean') throw new TypeError('Invalid Engagement policy guestRequired');
        const submittedAt = new Date(submission.receivedAt).toISOString();
        const routing = context.routing.route(data, context.configuration.routing, submittedAt);
        const verificationRequired = submission.ownerId.startsWith('guest:') && (guestPolicy ?? ownerContact.verification.guestRequired);
        return { queueCode: routing.queueCode, teamCode: routing.teamCode, priorityCode: routing.priorityCode,
            dueAt: routing.dueAt, verificationStatus: verificationRequired ? 'PENDING' : 'NOT_REQUIRED',
            status: verificationRequired ? 'VERIFICATION_PENDING' : 'OPEN' };
    },
    /** Hashes the immutable decision subset without putting contact information in Core. */
    decisionHash: function (decision) {
        return crypto.createHash('sha256').update(JSON.stringify(decision)).digest('hex');
    },
    /** Preserves the persisted scope and the original generated domain identity across replay. */
    checkLink: function (contact, submission, request, ownerId) {
        if (!submission.code || !submission.domainCode || !contact || contact.code !== submission.domainCode ||
            contact.tenant !== request.tenant || contact.engagementSubmissionCode !== submission.code ||
            contact.ownerId !== ownerId || (request.contactCode && request.contactCode !== contact.code)) throw UTILS.unverified();
        return contact;
    },
    /** Resumes Contact creation only if the original receipt proves the original domain decisions. */
    ensureContact: async function (core, request, data, context, ownerId) {
        const submission = core.submission;
        if (typeof submission.code !== 'string' || !submission.code || typeof submission.domainCode !== 'string' ||
            !submission.domainCode || submission.tenant !== request.tenant || submission.ownerId !== ownerId ||
            (request.contactCode && request.contactCode !== submission.domainCode)) throw UTILS.unverified();
        if (core.duplicate) {
            const found = await context.contactRepository.findByEngagementSubmissionCode(request.tenant, submission.code);
            if (found) return this.checkLink(found, submission, request, ownerId);
        }
        if (!submission.domainDecisionHash) throw UTILS.unverified();
        const decision = this.decision(data, submission, context);
        if (this.decisionHash(decision) !== submission.domainDecisionHash) throw UTILS.unverified();
        const model = { ...data, ...decision, code: submission.domainCode, tenant: request.tenant, engagementSubmissionCode: submission.code,
            ownerId, revision: 0, retentionPolicyCode: submission.retentionPolicyCode,
            correlationId: submission.correlationId, submittedAt: submission.receivedAt };
        let contact;
        try { contact = await context.contactRepository.create(model); }
        catch (error) {
            contact = await context.contactRepository.findByEngagementSubmissionCode(request.tenant, submission.code);
            if (!contact) throw error;
        }
        return this.checkLink(contact, submission, request, ownerId);
    },
    /** Commits a deterministic deferred handoff before any provider receives a command. */
    ensureHandoff: async function (submission, contact, context, request) {
        const repo = context.handoffRepository;
        if (!repo || typeof repo.findReceipt !== 'function') throw UTILS.unverified();
        const code = UTILS.receiptCode('contact-process', [contact.tenant, contact.code]);
        const expected = { code, tenant: contact.tenant, contactRequestCode: contact.code, targetType: 'PROCESS',
            ...(submission.enterprise != null ? { enterpriseCode: submission.enterprise } : {}),
            processDefinitionCode: submission.processDefinitionCode, correlationId: submission.correlationId };
        let record = await repo.findReceipt(contact.tenant, code);
        let created = false;
        if (!record) {
            try {
                record = await repo.create({ ...expected, status: 'PENDING', attempts: 0, revision: 0,
                    updatedAt: submission.receivedAt });
                created = true;
            } catch (error) {
                record = await repo.findReceipt(contact.tenant, code);
                if (!record) throw error;
            }
        }
        if (!Object.entries(expected).every(([k,v]) => record?.[k] === v)) throw UTILS.unverified();
        if (created && context.processAdapter && record.status === 'PENDING') {
            const recovery = context.handoffRecovery || SERVICE.DefaultContactHandoffRecoveryService;
            await recovery.process(record, request, { adapter: context.processAdapter, repository: repo,
                configuration: context.configuration.handoffRecovery || {}, workerId: crypto.randomUUID() });
            record = await repo.findReceipt(contact.tenant, code);
            if (!Object.entries(expected).every(([k,v]) => record?.[k] === v)) throw UTILS.unverified();
        }
        return record;
    },
    /** Bind a named form to its imported current version. Inline clients have no definition identity. */
    validateFormSelection: async function (request, data) {
        const form = await SERVICE.DefaultContactFormQueryService.getActiveForm({
            tenant: request.tenant, definitionCode: data.formDefinitionCode, channel: request.channel || 'WEB',
            site: request.site, locale: request.locale });
        if (form?.structure?.authenticatedOnly === true && (!engagement.customerOwnerId(request) ||
            request.authData?.isSystem || request.authData?.principalType !== 'customer' ||
            request.authData?.tokenType !== 'access' || request.authData?.tenant !== request.tenant))
            throw Object.assign(new Error('Customer sign-in is required for this form.'), { code: 'ERR_CONTACT_00000' });
        if (form?.definitionCode !== data.formDefinitionCode || form.version !== data.formVersion)
            throw Object.assign(new Error('The contact form has changed. Reload the form.'), { code: 'ERR_CONTACT_00000' });
    },
    /** Admits the original Core request and resumes only acknowledged, owner-linked records. */
    submit: async function (request, context) {
        context = context || this.context(request.tenant);
        if (context.enabled !== true) throw Object.assign(new Error('contact submission is disabled'), { code: 'ERR_CONTACT_00006' });
        const data = context.validation.validate(request, context.configuration);
        if (request.authData?.tenant !== undefined && request.authData.tenant !== request.tenant)
            throw Object.assign(new Error('Contact identity is unavailable.'), { code: 'ERR_CONTACT_00000' });
        const ownerId = engagement.customerOwnerId(request) ||
            'guest:' + crypto.createHash('sha256').update(data.contactEmail).digest('hex').slice(0, 24);
        const core = await context.coreIntake.submit({ ...request, submissionType: 'CONTACT', domainType: 'CONTACT',
            domainCode: request.contactCode || crypto.randomUUID(), channel: request.channel || 'WEB', source: request.source || 'CONTACT_FORM',
            processDefinitionCode: context.configuration.processDefinitionCode,
            retentionPolicyCode: request.retentionPolicyCode || context.configuration.retentionPolicyCode, payload: data, ownerId },
        { validationService: context.coreValidation, protectionService: context.coreProtection,
            configuration: CONFIG.get('engagementCore', request.tenant) || {}, repository: context.engagementRepository,
            beforeFirstSubmission: data.formDefinitionCode ? () => this.validateFormSelection(request, data) : undefined,
            riskAdapter: context.riskAdapter, domainDecisionHash: row => this.decisionHash(this.decision(data, row, context)) });
        const contact = await this.ensureContact(core, request, data, context, ownerId);
        const result = { contact, duplicate: core.duplicate, referenceCode: contact.code, verificationRequired: contact.verificationStatus === 'PENDING' };
        if (core.submission.domainDecisionHash) {
            const handoff = await this.ensureHandoff(core.submission, contact, context, request);
            if (!core.duplicate) result.handoff = handoff;
        }
        return result;
    },
    /** Handles get active form within the module-owned contract. */
    getActiveForm: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactFormQueryService.getActiveForm(request); },
    /** Pins customer reads to the authenticated owner before pagination or any item lookup. */
    customerRequest: function (request) {
        const ownerId = engagement.customerOwnerId(request);
        if (!ownerId || !request.tenant || (request.authData.tenant !== undefined && request.authData.tenant !== request.tenant))
            throw Object.assign(new Error('submission ownership denied'), { code: 'ERR_ENG_API_00003' });
        return { ...request, query: { ...request.query, ownerId } };
    },
    /** Lists the original customer's submissions through the scoped repository. */
    listOwnSubmissions: function (request) {
        this.assertEnabled(request.tenant);
        return SERVICE.DefaultContactRequestRepositoryService.list(this.customerRequest(request));
    },
    /** Looks up one exact submission belonging to the authenticated customer. */
    getOwnSubmission: function (request) {
        this.assertEnabled(request.tenant);
        return SERVICE.DefaultContactRequestRepositoryService.get(this.customerRequest(request));
    },
    /** Handles list submissions within the module-owned contract. */
    listSubmissions: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactRequestRepositoryService.list(request); },
    /** Handles get submission within the module-owned contract. */
    getSubmission: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactRequestRepositoryService.get(request); },
    /** Handles act within the module-owned contract. */
    act: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactOperatorService.act(request); },
    /** Handles run handoff recovery within the module-owned contract. */
    runHandoffRecovery: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactHandoffRecoveryService.run(request); },
    /** Handles retry handoff within the module-owned contract. */
    retryHandoff: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactHandoffRecoveryService.retry(request); },
    /** Handles reconcile handoff within the module-owned contract. */
    reconcileHandoff: function (request) { this.assertEnabled(request.tenant); return SERVICE.DefaultContactHandoffRecoveryService.reconcile(request); },
    /** Performs an exact operation against the original customer record and legal-hold decision. */
    privacy: async function (request) {
        const repository = SERVICE.DefaultContactRequestRepositoryService;
        const record = await repository.get({ ...request, submissionCode: request.domainCode });
        if (!record) throw Object.assign(new Error('contactRequest not found'), { code: 'ERR_CONTACT_00001' });
        return SERVICE.DefaultEngagementPrivacyService.applyToOwner(request, record, {
            exportFields: ['code', 'type', 'subject', 'message', 'status', 'submittedAt', 'resolvedAt', 'closedAt'],
            redactFields: ['subject', 'message', 'contactEmail', 'contactPhone'], clearArrayFields: ['attachmentCodes'], removeFields: [],
        }, change => repository.updatePrivacy(change), 'ERR_CONTACT_00003');
    }
};
