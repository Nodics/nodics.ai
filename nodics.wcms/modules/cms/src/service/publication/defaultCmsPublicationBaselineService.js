/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/publication/DefaultCmsPublicationBaselineService
 * @description Installs one allowlisted immutable baseline into CMS Staged and submits one atomic site publication to the normal Process workflow.
 * @layer service
 * @owner cms
 * @override Projects may add baseline descriptors while retaining exact-release qualification, human initiation, Staged-only execution, and normal approval.
 */
const baselineOperator = require('../../utils/publicationBaselineOperator');

module.exports = {
    /** Returns effective CMS publication configuration. */
    settings: function () { return (CONFIG.get('cms') || {}).publication || {}; },
    /** Rejects baseline control outside CMS Staged. */
    assertStaged: function () {
        if (this.settings().runtimeRole !== 'STAGED') {
            throw new CLASSES.NodicsError('CMS_BASELINE_SOURCE_ROLE_INVALID', 'CMS baseline operations require WCMS Staged');
        }
    },
    /** Reads one configured baseline or the active Storefront Sample owner's exact selection. */
    baselineSelection: function (code) {
        const configured = this.settings().baselines?.[code];
        const owner = typeof SERVICE === 'undefined' ? undefined : SERVICE.DefaultDataReleaseService;
        return owner?.stagedSampleBaseline ? owner.stagedSampleBaseline(code, configured) : configured;
    },
    /** Resolves one explicitly configured baseline descriptor. */
    descriptor: function (code) {
        if (!/^[a-z][a-z0-9_-]{0,63}$/.test(String(code || ''))) {
            throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'CMS baseline code is invalid');
        }
        let descriptor = this.baselineSelection(code);
        if (descriptor?.contentPackCode &&
            (descriptor.releaseVersion === undefined || !descriptor.rootType || !descriptor.rootCode ||
                descriptor.sourceVersion === undefined)) {
            const owner = SERVICE.DefaultContentPackService;
            const context = owner.resolvePackContext(descriptor.contentPackCode);
            const release = owner.inspectRelease(context);
            const site = release.available && owner.contentPackBaselineSite(descriptor, release.manifest, release.version);
            if (!site) {
                throw new CLASSES.NodicsError('CMS_BASELINE_RELEASE_INVALID', 'CMS baseline requires an exact unambiguous pack root');
            }
            // The qualified documentation site pack uses CMS's existing site-baseline source selector.
            const documentation = release.manifest.contentPath === 'docs-v001' && release.manifest.sourceMode === 'cms-records' &&
                release.manifest.versioningPolicy === 'IMMUTABLE';
            descriptor = {
                ...descriptor, releaseVersion: release.version, rootType: 'site', rootCode: site,
                ...(descriptor.sourceVersion === undefined && documentation && { sourceVersion: '0' })
            };
        }
        if (descriptor?.dataType === 'sample' && descriptor.releaseCode && !descriptor.contentPackCode && descriptor.releaseVersion &&
            (!descriptor.rootType || !descriptor.rootCode)) {
            let siteCode;
            try {
                siteCode = SERVICE.DefaultDataReleaseService.resolveStagedSampleRecordCode(
                    descriptor.releaseCode, descriptor.releaseVersion, 'cms', 'cmsSite');
            } catch (_) {
                throw new CLASSES.NodicsError('CMS_BASELINE_RELEASE_INVALID', 'CMS baseline requires an exact unambiguous Sample root');
            }
            if ((descriptor.rootType && descriptor.rootType !== 'site') ||
                (descriptor.rootCode && descriptor.rootCode !== siteCode)) {
                throw new CLASSES.NodicsError('CMS_BASELINE_RELEASE_INVALID', 'CMS baseline requires an exact unambiguous Sample root');
            }
            descriptor = { ...descriptor, rootType: 'site', rootCode: siteCode };
        }
        if (!descriptor || (!descriptor.releaseCode && !descriptor.contentPackCode) || !descriptor.releaseVersion || !descriptor.rootType ||
            !descriptor.rootCode || !descriptor.sourceVersion) {
            throw new CLASSES.NodicsError('CMS_BASELINE_UNAVAILABLE', 'CMS baseline is unavailable');
        }
        return Object.assign({ code: code }, descriptor);
    },
    /** Returns the deterministic publication identity for one immutable release. */
    publicationCode: function (descriptor) {
        return ['cmsBaseline', descriptor.code, descriptor.releaseVersion].join('_').replace(/[^A-Za-z0-9_-]/g, '_');
    },
    /** Normalizes media identities that the publishing application declares as part of the complete Online release. */
    mediaCodes: function (input) {
        return Array.from(new Set([].concat(input && input.mediaCodes || []).map(code => String(code || '').trim())
            .filter(code => /^[A-Za-z0-9][A-Za-z0-9._-]{0,255}$/.test(code)))).sort();
    },
    /** Builds the client-safe review bound to the exact qualified release checksum and publication identity. */
    review: function (descriptor, release, publication, request) {
        if (!release.publicationReview) return undefined;
        return Object.assign({}, release.publicationReview, {
            releaseChecksum: release.checksum,
            publicationCode: publication && publication.code || this.publicationCode(descriptor),
            workflowRef: publication && (publication.workflowRef || (publication.state === 'PENDING_APPROVAL' &&
                SERVICE.DefaultCmsPublicationWorkflowService.reference(publication))),
            requestedBy: publication && publication.requestedBy,
            requestedAt: publication && (publication.createdAt || publication.createdTime),
            tenant: request.tenant,
            validation: { status: 'PASSED', warnings: [] }
        });
    },
    /** Returns the exact release catalogue projection visible to this Staged runtime. */
    release: async function (descriptor, request) {
        if (descriptor.contentPackCode) {
            let context = SERVICE.DefaultContentPackService.resolvePackContext(descriptor.contentPackCode);
            let available = SERVICE.DefaultContentPackService.inspectRelease(context);
            let manifest = available.manifest || {};
            if (!available.available || available.version !== descriptor.releaseVersion ||
                manifest.destinationRole !== 'WCMS_STAGED' || manifest.lifecycle !== 'PUBLISHABLE' ||
                manifest.initialPublicationPolicy !== 'ADMIN_INITIATED' ||
                !Array.isArray(manifest.sites) || !manifest.sites.includes(descriptor.rootCode)) {
                throw new CLASSES.NodicsError('CMS_BASELINE_RELEASE_INVALID', 'CMS content-pack baseline qualification failed');
            }
            let statusResult = await SERVICE.DefaultContentPackService.getStatus(Object.assign({}, request,
                { packCode: descriptor.contentPackCode }));
            let status = statusResult.data || statusResult;
            return { releaseCode: 'contentPack:' + descriptor.contentPackCode, version: available.version,
                status: status.state, sourceKind: 'CONTENT_PACK', packCode: descriptor.contentPackCode };
        }
        let dataType = descriptor.dataType || 'init';
        let catalogue = await SERVICE.DefaultDataReleaseService.getCatalogue({ tenant: request.tenant, authData: request.authData,
            dataType: dataType });
        let release = (catalogue.data || []).find(item => item.releaseCode === descriptor.releaseCode);
        if (!release || release.version !== descriptor.releaseVersion || release.destinationRole !== 'WCMS_STAGED' ||
            release.lifecycle !== 'PUBLISHABLE' || release.initialPublicationPolicy !== 'ADMIN_INITIATED') {
            throw new CLASSES.NodicsError('CMS_BASELINE_RELEASE_INVALID', 'CMS baseline release qualification failed');
        }
        return release;
    },
    /** Returns one publication when present without treating absence as a runtime failure. */
    publication: async function (descriptor, request) {
        try {
            return await SERVICE.DefaultPublicationLifecycleService.get(Object.assign({}, request,
                { publicationCode: this.publicationCode(descriptor) }));
        } catch (error) {
            if (error && (error.code === 'ERR_PUB_00000' || /not found/i.test(error.message || ''))) return undefined;
            throw error;
        }
    },
    /** Reads Process-owned publication approval diagnostics when a pending publication has workflow scope. */
    approvalDiagnostic: async function (publication, request) {
        if (!publication || publication.state !== 'PENDING_APPROVAL' ||
            !SERVICE.DefaultCmsPublicationWorkflowService ||
            typeof SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval !== 'function') return undefined;
        try {
            let result = await SERVICE.DefaultCmsPublicationWorkflowService.diagnoseApproval(publication, request);
            const diagnostic = result && (result.data || result.result || result);
            if (diagnostic?.source !== 'PUBLICATION_APPROVAL' || diagnostic.publicationCode !== publication.code ||
                diagnostic.publicationRevision !== publication.revision || diagnostic.workflowRef !==
                    (publication.workflowRef || SERVICE.DefaultCmsPublicationWorkflowService.reference(publication)))
                throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'Unconfirmed Process approval identity');
            return diagnostic;
        } catch (error) {
            return {
                source: 'PUBLICATION_APPROVAL',
                status: 'PROVIDER_UNAVAILABLE',
                publicationCode: publication.code,
                publicationRevision: publication.revision,
                publicationState: publication.state,
                workflowRef: publication.workflowRef || SERVICE.DefaultCmsPublicationWorkflowService.reference(publication),
                message: 'Process approval diagnostic is unavailable.',
                suggestedAction: 'Check Process runtime connectivity',
                disabledReason: 'CMS could not read the Process approval task diagnostic for this publication.',
                owner: 'PROCESS',
                errorCode: 'PROVIDER_UNAVAILABLE'
            };
        }
    },
    /** Returns stable publication repair metadata owned by CMS/nPublish readiness. */
    publicationRepair: function (status) {
        let repairs = {
            STAGED_SOURCE_NOT_INSTALLED: { action: 'INSTALL_STAGED_SOURCE', operation: 'cmsPublicationBaseline.initiate',
                label: 'Install staged source', available: true, idempotent: true },
            STAGED_SOURCE_IMPORTING: { action: 'REFRESH_STAGED_SOURCE', operation: 'cmsPublicationBaseline.status',
                label: 'Refresh staged source', available: true, idempotent: true },
            STAGED_SOURCE_INVALID_RELEASE: { action: 'REPAIR_STAGED_SOURCE_MANIFEST',
                operation: 'dataRelease.repairManifest', label: 'Repair staged source manifest',
                available: false, idempotent: true },
            PUBLICATION_NOT_CREATED: { action: 'CREATE_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Create publication', available: true, idempotent: true },
            PUBLICATION_VALIDATION_PENDING: { action: 'VALIDATE_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Validate publication', available: true, idempotent: true },
            PUBLICATION_APPROVAL_NOT_REQUESTED: { action: 'REQUEST_PUBLICATION_APPROVAL',
                operation: 'cmsPublicationBaseline.initiate', label: 'Request approval', available: true, idempotent: true },
            PUBLICATION_APPROVAL_PENDING: { action: 'REVIEW_APPROVAL_TASK', operation: 'process.reviewApprovalTask',
                label: 'Review approval queue', available: false, idempotent: true },
            PUBLICATION_APPROVAL_REJECTED: { action: 'RESUBMIT_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Resubmit publication', available: true, idempotent: true },
            PUBLICATION_FAILED: { action: 'RETRY_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Retry publication', available: true, idempotent: true },
            PUBLICATION_ROLLED_BACK: { action: 'REPUBLISH_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Republish publication', available: true, idempotent: true },
            PUBLICATION_WITHDRAWN: { action: 'RESTORE_PUBLICATION', operation: 'cmsPublicationBaseline.initiate',
                label: 'Restore publication', available: true, idempotent: true },
            ONLINE_PAYLOAD_UNAVAILABLE: { action: 'REVIEW_ONLINE_POINTER', operation: 'publishing.reviewOnlinePointer',
                label: 'Ask the content owner to recover the original approved version', available: false, idempotent: true },
            ONLINE_EVIDENCE_CONFLICT: { action: 'REVIEW_ONLINE_POINTER', operation: 'publishing.reviewOnlinePointer',
                label: 'Ask the publication owner to compare deployment records', available: false, idempotent: true },
            ONLINE_EVIDENCE_UNAVAILABLE: { action: 'REFRESH_PUBLICATION_STATUS', operation: 'cmsPublicationBaseline.status',
                label: 'Check Online availability and refresh', available: true, idempotent: true },
            ONLINE_RECEIPT_MISSING: { action: 'RECONCILE_ONLINE_EVIDENCE', operation: 'publishing.reconcileReceipt',
                label: 'Reconcile Online evidence', available: true, idempotent: true },
            ONLINE_POINTER_STALE: { action: 'REVIEW_ONLINE_POINTER', operation: 'publishing.reviewOnlinePointer',
                label: 'Review Online pointer', available: false, idempotent: true },
            PUBLICATION_ONLINE: { action: 'MONITOR_PUBLICATION', operation: 'cmsPublicationBaseline.status',
                label: 'Monitor publication', available: true, idempotent: true }
        };
        let repair = repairs[status] || { action: 'REFRESH_PUBLICATION_STATUS', operation: 'cmsPublicationBaseline.status',
            label: 'Refresh publication status', available: true, idempotent: true };
        return Object.assign({ requiresConfirmation: false }, repair);
    },
    /** Only a read-only reconciliation of the exact Online target can qualify delivery. */
    onlineStatus: function (publication, target, failure) {
        if (failure || !target) return 'ONLINE_EVIDENCE_UNAVAILABLE';
        if (target.status === 'POINTER_DRIFT') return 'ONLINE_POINTER_STALE';
        if (['MANIFEST_MISSING', 'PAYLOAD_UNAVAILABLE'].includes(target.status)) return 'ONLINE_PAYLOAD_UNAVAILABLE';
        if (target.status === 'RECEIPT_MISMATCH') return 'ONLINE_EVIDENCE_CONFLICT';
        if (target.status === 'EVIDENCE_GAP') return 'ONLINE_RECEIPT_MISSING';
        return target.status === 'CONSISTENT' && publication.targetVersion && target.manifest?.code === publication.targetVersion
            ? 'PUBLICATION_ONLINE' : 'ONLINE_EVIDENCE_UNAVAILABLE';
    },
    /** Normalizes source, lifecycle, workflow, and Online evidence into one publication diagnostic. */
    publicationDiagnostic: function (descriptor, release, publication, target, targetEvidenceError, approvalDiagnostic, transitions) {
        let state = publication && publication.state;
        let lastTransition = transitions && transitions.length ? transitions[transitions.length - 1] : undefined;
        const delivery = state === 'ONLINE' && this.onlineStatus(publication, target, targetEvidenceError);
        let status = delivery && delivery !== 'PUBLICATION_ONLINE' ? delivery :
            release.status === 'INVALID_RELEASE' ? 'STAGED_SOURCE_INVALID_RELEASE' :
            release.status === 'RUNNING' ? 'STAGED_SOURCE_IMPORTING' :
            release.status !== 'CURRENT' ? 'STAGED_SOURCE_NOT_INSTALLED' :
                !publication ? 'PUBLICATION_NOT_CREATED' :
                    ['STAGED', 'VALIDATING'].includes(state) ? 'PUBLICATION_VALIDATION_PENDING' :
                        state === 'VALIDATED' ? 'PUBLICATION_APPROVAL_NOT_REQUESTED' :
                            state === 'PENDING_APPROVAL' ? 'PUBLICATION_APPROVAL_PENDING' :
                                state === 'REJECTED' ? 'PUBLICATION_APPROVAL_REJECTED' :
                                    state === 'FAILED' ? 'PUBLICATION_FAILED' :
                                        state === 'ROLLED_BACK' ? 'PUBLICATION_ROLLED_BACK' :
                                            state === 'WITHDRAWN' ? 'PUBLICATION_WITHDRAWN' :
                                                delivery || 'PUBLICATION_STATE_UNKNOWN';
        let severity = status === 'PUBLICATION_ONLINE' ? 'INFO' :
            ['STAGED_SOURCE_IMPORTING', 'PUBLICATION_APPROVAL_PENDING'].includes(status) ? 'WAITING' :
                ['PUBLICATION_FAILED', 'STAGED_SOURCE_NOT_INSTALLED', 'PUBLICATION_NOT_CREATED',
                    'PUBLICATION_VALIDATION_PENDING', 'PUBLICATION_APPROVAL_NOT_REQUESTED',
                    'PUBLICATION_APPROVAL_REJECTED', 'PUBLICATION_ROLLED_BACK', 'PUBLICATION_WITHDRAWN',
                    'ONLINE_RECEIPT_MISSING'].includes(status) ? 'REPAIR_REQUIRED' : 'BLOCKED';
        let messages = {
            STAGED_SOURCE_NOT_INSTALLED: 'The publishable Staged source is not installed/current.',
            STAGED_SOURCE_IMPORTING: 'The publishable Staged source is still importing.',
            STAGED_SOURCE_INVALID_RELEASE: 'The publishable Staged source manifest or runtime contract is invalid.',
            PUBLICATION_NOT_CREATED: 'The Staged source is current, but no publication lifecycle receipt exists.',
            PUBLICATION_VALIDATION_PENDING: 'The publication exists and must complete validation.',
            PUBLICATION_APPROVAL_NOT_REQUESTED: 'The publication is validated but approval has not been requested.',
            PUBLICATION_APPROVAL_PENDING: 'The publication is waiting for governed approval.',
            PUBLICATION_APPROVAL_REJECTED: 'The governed publication approval was rejected.',
            PUBLICATION_FAILED: 'Publication failed before reaching Online.',
            PUBLICATION_ROLLED_BACK: 'Publication was rolled back from Online.',
            PUBLICATION_WITHDRAWN: 'Publication was withdrawn from Online.',
            ONLINE_RECEIPT_MISSING: 'The approved content is active but its delivery records are incomplete.',
            ONLINE_PAYLOAD_UNAVAILABLE: 'The original approved content could not be verified. Restore that exact version before continuing.',
            ONLINE_EVIDENCE_CONFLICT: 'The delivery record belongs to a different version or operation. No changes were made.',
            ONLINE_EVIDENCE_UNAVAILABLE: 'Online delivery could not be checked. Refresh after the owner is available.',
            ONLINE_POINTER_STALE: target?.drift?.some(item => item.state === 'DIFFERENT_MANIFEST')
                ? 'A different publication is active on this route. Ask the publication owner to review it. Nothing was replaced.'
                : 'This publication is no longer active on every approved route.',
            PUBLICATION_ONLINE: 'Publication is Online with target evidence.'
        };
        let repair = this.publicationRepair(status);
        return {
            source: 'CMS_PUBLICATION',
            owner: 'cms',
            status: status,
            severity: severity,
            baselineCode: descriptor.code,
            releaseCode: release.releaseCode,
            releaseVersion: release.version,
            releaseStatus: release.status,
            publicationCode: publication && publication.code,
            publicationState: state,
            publicationRevision: publication && publication.revision,
            sourceVersion: publication && publication.sourceVersion || descriptor.sourceVersion,
            targetVersion: publication && publication.targetVersion,
            previousOnlineVersion: publication && publication.previousOnlineVersion,
            workflowRef: publication && (publication.workflowRef || (state === 'PENDING_APPROVAL' &&
                SERVICE.DefaultCmsPublicationWorkflowService.reference(publication))),
            approvalStatus: approvalDiagnostic && approvalDiagnostic.status,
            targetStatus: target && target.status,
            failureCode: state === 'FAILED' && lastTransition && lastTransition.failureCode || targetEvidenceError,
            lastTransition: lastTransition,
            message: messages[status] || 'Publication readiness requires owner review.',
            suggestedAction: repair.label,
            disabledReason: severity === 'INFO' ? 'Publication is ready.' :
                'Resolve the CMS/nPublish publication diagnostic before treating this capability as Online.',
            repair: repair
        };
    },
    /** Builds a compact owner dependency graph for publication readiness rendering. */
    publicationDependencyGraph: function (descriptor, release, publication, target, approvalDiagnostic) {
        let publicationCode = publication && publication.code || this.publicationCode(descriptor);
        let workflowRef = publication && (publication.workflowRef ||
            (publication.state === 'PENDING_APPROVAL' && SERVICE.DefaultCmsPublicationWorkflowService.reference(publication)));
        let targetVersion = publication && publication.targetVersion;
        let nodes = [
            { id: 'source:' + release.releaseCode, kind: release.sourceKind || 'DATA_RELEASE',
                label: release.releaseCode, owner: 'nImport', status: release.status },
            { id: 'publication:' + publicationCode, kind: 'PUBLICATION',
                label: publicationCode, owner: 'nPublish', status: publication && publication.state || 'MISSING' }
        ];
        let edges = [{ from: nodes[0].id, to: nodes[1].id, relationship: 'PUBLISHES_TO' }];
        if (workflowRef) {
            nodes.push({ id: 'workflow:' + workflowRef, kind: 'PROCESS_WORKFLOW',
                label: workflowRef, owner: 'process', status: approvalDiagnostic && approvalDiagnostic.status || 'UNKNOWN' });
            edges.push({ from: nodes[1].id, to: 'workflow:' + workflowRef, relationship: 'REQUIRES_APPROVAL' });
        }
        if (targetVersion || target) {
            nodes.push({ id: 'online:' + (targetVersion || publicationCode), kind: 'ONLINE_TARGET',
                label: targetVersion || publicationCode, owner: 'wcms', status: target && target.status || 'UNKNOWN' });
            edges.push({ from: nodes[1].id, to: 'online:' + (targetVersion || publicationCode),
                relationship: 'DEPLOYS_TO' });
        }
        return { nodes: nodes, edges: edges };
    },
    /** Builds a non-throwing readiness projection when source qualification itself fails. */
    invalidReleaseStatus: function (descriptor, error) {
        let release = {
            releaseCode: descriptor.releaseCode || 'contentPack:' + descriptor.contentPackCode,
            version: descriptor.releaseVersion,
            status: 'INVALID_RELEASE',
            sourceKind: descriptor.contentPackCode ? 'CONTENT_PACK' : 'DATA_RELEASE',
            errorCode: error && (error.code || error.message)
        };
        let diagnostic = this.publicationDiagnostic(descriptor, release, undefined, undefined,
            error && (error.code || error.message), undefined, []);
        return { baselineCode: descriptor.code, releaseCode: release.releaseCode, releaseVersion: release.version,
            releaseStatus: release.status, readiness: 'BLOCKED',
            publicationDiagnostic: diagnostic,
            publicationDependencyGraph: this.publicationDependencyGraph(descriptor, release),
            lineage: { source: { releaseCode: release.releaseCode, releaseVersion: release.version,
                sourceVersion: descriptor.sourceVersion }, targetEvidenceError: error && (error.code || error.message) } };
    },
    /** Waits briefly for a cross-runtime approval callback to finish its local Online transition. */
    onlinePublication: async function (descriptor, request) {
        let publication;
        for (let attempt = 0; attempt < 20; attempt++) {
            publication = await this.publication(descriptor, request);
            if (publication && publication.state === 'ONLINE') return publication;
            if (!publication || !['APPROVED', 'ACTIVATING', 'ROLLED_BACK', 'WITHDRAWN'].includes(publication.state)) return publication;
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        return publication;
    },
    /** Returns whether a data-install/import failure is the idempotent already-current case. */
    isAlreadyCurrent: function (error) {
        let message = String(error && (error.message || error.code) || '');
        return /already current/i.test(message);
    },
    /** Builds the delegated human publication context for baseline lifecycle operations. */
    actorRequest: function (request, defaultReason) {
        let input = request.baseline || {};
        let requestedBy = String(input.requestedBy || '');
        if (!/^[A-Za-z0-9][A-Za-z0-9@._:-]{0,255}$/.test(requestedBy)) {
            throw new CLASSES.NodicsError('CMS_BASELINE_HUMAN_REQUIRED', 'A delegated human administrator identity is required');
        }
        let serviceAuth = request.authData || {};
        let permissions = ['publish.lifecycle.create', 'publish.lifecycle.view',
            'publish.lifecycle.validate', 'publish.lifecycle.requestApproval'];
        return Object.assign({}, request, { authData: Object.assign({}, serviceAuth, {
            tokenType: 'access',
            principalType: 'human',
            loginId: requestedBy,
            principalId: requestedBy,
            userGroups: ['runtimeConfigAdminUserGroup', 'adminGroup'],
            permissions: [...new Set([].concat(serviceAuth.permissions || [], permissions))],
            delegatedBy: serviceAuth.principalId || serviceAuth.code || serviceAuth.serviceId
        }), reason: input.reason || defaultReason,
        correlationId: input.correlationId || request.correlationId || request.requestId });
    },
    /** Derives a sanitized readiness projection from nImport and nPublish authorities. */
    status: async function (code, request) {
        this.assertStaged();
        let descriptor;
        let release;
        try {
            descriptor = this.descriptor(code);
            release = await this.release(descriptor, request);
        } catch (error) {
            if (error && error.code === 'CMS_BASELINE_RELEASE_INVALID') {
                const selected = descriptor || Object.assign({ code }, this.baselineSelection(code));
                return this.invalidReleaseStatus(selected, error);
            }
            throw error;
        }
        let publication = await this.publication(descriptor, request);
        let state = publication && publication.state;
        let lastAudit = publication && Array.isArray(publication.auditTrail) && publication.auditTrail.length
            ? publication.auditTrail[publication.auditTrail.length - 1] : undefined;
        let target;
        let targetEvidenceError;
        if (publication && publication.targetVersion && SERVICE.DefaultCmsPublicationVersionProviderService &&
            SERVICE.DefaultCmsPublicationVersionProviderService.getLineage) {
            try {
                target = await SERVICE.DefaultCmsPublicationVersionProviderService.getLineage(publication, request);
            } catch (error) {
                targetEvidenceError = 'CMS_TARGET_EVIDENCE_UNAVAILABLE';
            }
        }
        let transitions = publication && [].concat(publication.auditTrail || []).map(entry => ({
            revision: entry.revision, fromState: entry.fromState, toState: entry.toState,
            actor: entry.actor, reason: entry.reason, correlationId: entry.correlationId,
            workflow: entry.details && entry.details.workflow,
            failureCode: entry.details && entry.details.failureCode
        }));
        let approvalDiagnostic = await this.approvalDiagnostic(publication, request);
        let approvalTask = approvalDiagnostic && approvalDiagnostic.taskCode ? {
            code: approvalDiagnostic.taskCode,
            status: approvalDiagnostic.taskStatus,
            assignee: approvalDiagnostic.assignee,
            queue: approvalDiagnostic.queue,
            requiresAssignee: approvalDiagnostic.status === 'TASK_ASSIGNEE_MISSING'
        } : undefined;
        let publicationDiagnostic = this.publicationDiagnostic(descriptor, release, publication, target,
            targetEvidenceError, approvalDiagnostic, transitions);
        let publicationDependencyGraph = this.publicationDependencyGraph(descriptor, release, publication, target,
            approvalDiagnostic);
        const verified = state === 'ONLINE' && this.onlineStatus(publication, target, targetEvidenceError) === 'PUBLICATION_ONLINE';
        const mediaDependencies = verified ? await this.mediaDependencyStatus(publication, request) : undefined;
        let readiness = state === 'ONLINE' ? !verified ? 'BLOCKED' : mediaDependencies.qualified ? 'READY' : 'MEDIA_DEPENDENCIES_PENDING' : state === 'WITHDRAWN' ? 'RETIRED' :
            state === 'ROLLED_BACK' ? 'ROLLED_BACK' : state === 'REJECTED' ? 'REJECTED' :
            state === 'FAILED' ? 'FAILED' : state ? 'PUBLICATION_PENDING' :
                release.status === 'RUNNING' ? 'IMPORTING' :
                release.status === 'CURRENT' ? 'IMPORTED' : 'NOT_IMPORTED';
        return { baselineCode: descriptor.code, releaseCode: release.releaseCode, releaseVersion: release.version,
            releaseStatus: release.status, readiness: readiness,
            review: this.review(descriptor, release, publication, request),
            publicationDiagnostic: publicationDiagnostic,
            mediaDependencies: mediaDependencies,
            publicationDependencyGraph: publicationDependencyGraph,
            publication: publication && { code: publication.code, state: publication.state, revision: publication.revision,
                targetVersion: publication.targetVersion, previousOnlineVersion: publication.previousOnlineVersion,
                sourceVersion: publication.sourceVersion, requestedBy: publication.requestedBy,
                workflowRef: publication.workflowRef || (state === 'PENDING_APPROVAL' &&
                    SERVICE.DefaultCmsPublicationWorkflowService.reference(publication)),
                correlationId: publication.correlationId,
                failureCode: state === 'FAILED' && lastAudit && lastAudit.details && lastAudit.details.failureCode,
                approvalDiagnostic: approvalDiagnostic,
                approvalTask: approvalTask },
            lineage: publication && { actor: publication.requestedBy,
                source: { releaseCode: release.releaseCode, releaseVersion: release.version,
                    sourceVersion: publication.sourceVersion },
            publication: { code: publication.code, workflowRef: publication.workflowRef,
                    correlationId: publication.correlationId, transitions: transitions,
                    diagnostic: publicationDiagnostic },
                target: target, targetEvidenceError: targetEvidenceError } };
    },
    /** Delegates exact release dependency qualification; missing owner/service never implies readiness. */
    mediaDependencyStatus: async function (publication, request) {
        const owner = SERVICE.DefaultCmsMediaDependencyReadinessService;
        if (owner && typeof owner.inspect === 'function') return owner.inspect(publication, request);
        const media = SERVICE.DefaultMediaRetainedPublicationService;
        const policy = CONFIG.get('media')?.publication || {};
        const unavailable = { contractVersion: 1, owner: 'media', status: 'UNAVAILABLE', qualified: false, dependencies: [] };
        if (policy.versionProviderEnabled === true) return unavailable;
        if (typeof media?.isEnabled === 'function') {
            try {
                if (await media.isEnabled(request) !== false) return unavailable;
            } catch (_) { return unavailable; }
        } else if (['STAGED', 'ONLINE'].includes(policy.runtimeRole) && global.NODICS?.getModule?.('media')) {
            return unavailable;
        }
        return { contractVersion: 1, owner: 'media', status: 'NOT_REQUIRED', qualified: true, dependencies: [] };
    },
    /** Repairs only the retained pending approval through its existing workflow owner; never installs source data. */
    reconcileApproval: async function (code, request) {
        this.assertStaged();
        const descriptor = this.descriptor(code);
        const actorRequest = baselineOperator.request(request, 'Reconcile retained CMS publication approval');
        const publication = await this.publication(descriptor, actorRequest);
        const binding = (request.baseline || {}).approvalRepairBinding;
        if (!publication || publication.state !== 'PENDING_APPROVAL' || !binding ||
            binding.source !== 'PUBLICATION_APPROVAL' ||
            binding.publicationCode !== publication.code || binding.publicationRevision !== publication.revision ||
            !binding.workflowRef || binding.workflowRef !== (publication.workflowRef ||
                SERVICE.DefaultCmsPublicationWorkflowService.reference(publication))) {
            throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'Retained pending publication identity changed; refresh approval evidence');
        }
        const diagnostic = await this.approvalDiagnostic(publication, actorRequest);
        if (!diagnostic || !['TASK_REFERENCE_MISSING', 'WAITING_REVIEWER'].includes(diagnostic.status)) {
            throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'Publication approval is not eligible for missing-task recovery');
        }
        if (diagnostic.status === 'TASK_REFERENCE_MISSING') {
            const current = await this.publication(descriptor, actorRequest);
            if (!current || current.state !== 'PENDING_APPROVAL' || current.code !== publication.code ||
                current.revision !== binding.publicationRevision || current.workflowRef !== publication.workflowRef) {
                throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'Retained pending publication identity changed; refresh approval evidence');
            }
            await SERVICE.DefaultPublicationLifecycleService.requestApproval(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        return this.status(code, request);
    },
    /** Installs only the configured content pack under the verified CMS baseline context; publication remains a separate explicit operation. */
    installContentPack: async function (code, request) {
        this.assertStaged();
        const descriptor = this.descriptor(code);
        if (!descriptor.contentPackCode) throw new CLASSES.NodicsError('CMS_BASELINE_INVALID', 'This baseline does not select a content pack');
        const actor = this.actorRequest(request, 'Install the configured baseline content pack');
        const release = await this.release(descriptor, actor);
        const input = Object.assign({}, actor, { packCode: descriptor.contentPackCode });
        const result = release.status === 'CURRENT'
            ? await SERVICE.DefaultContentPackService.getStatus(input)
            : await SERVICE.DefaultContentPackService.importPack(input);
        return result.data;
    },
    /** Installs and submits one baseline without approving or deploying it. */
    initiate: async function (code, request) {
        this.assertStaged();
        let input = request.baseline || {};
        const actorRequest = baselineOperator.request(request, 'Administrator initiated CMS baseline publication');
        let descriptor = this.descriptor(code);
        let release = await this.release(descriptor, request);
        const previousPublication = await this.publication(descriptor, request);
        if (previousPublication?.state === 'PENDING_APPROVAL') return this.status(code, request);
        const online = previousPublication?.state === 'ONLINE' ? await this.status(code, request) : undefined;
        if (online && (online.readiness === 'BLOCKED' || online.publication?.code !== previousPublication.code ||
            online.publication.revision !== previousPublication.revision || online.publication.state !== 'ONLINE' ||
            online.publication.targetVersion !== previousPublication.targetVersion)) return online;
        const previousMedia = online?.mediaDependencies;
        const refreshMediaPins = !!previousMedia && [].concat(previousMedia.dependencies || [])
            .some(item => item.status === 'VERSION_UNPINNED');
        if (release.status !== 'CURRENT' && release.sourceKind === 'CONTENT_PACK') {
            try {
                await SERVICE.DefaultContentPackService.importPack(Object.assign({}, request,
                    { packCode: descriptor.contentPackCode, correlationId: request.correlationId || request.requestId }));
            } catch (error) {
                if (!this.isAlreadyCurrent(error)) throw error;
            }
        } else if (release.status !== 'CURRENT' || input.forceRefresh === true) {
            try {
                await SERVICE.DefaultDataReleaseService.execute({ tenant: request.tenant, authData: request.authData,
                    correlationId: request.correlationId || request.requestId,
                    releaseRequest: { dataType: descriptor.dataType || 'init', releaseCodes: [descriptor.releaseCode],
                        expectedReleases: { [descriptor.releaseCode]: descriptor.releaseVersion },
                        forceCurrent: input.forceRefresh === true } });
            } catch (error) {
                if (!this.isAlreadyCurrent(error)) throw error;
            }
        }
        let mediaCodes = this.mediaCodes(input);
        let publicationInput = { code: this.publicationCode(descriptor), domain: 'cms', rootType: descriptor.rootType,
            rootCode: descriptor.rootCode, sourceVersion: String(descriptor.sourceVersion),
            siteCode: descriptor.rootCode, catalogCode: input.catalogCode };
        if (mediaCodes.length) publicationInput.mediaCodes = mediaCodes;
        let publication = await this.publication(descriptor, actorRequest);
        if (!publication) {
            publication = await SERVICE.DefaultPublicationLifecycleService.create(Object.assign({}, actorRequest,
                { publication: publicationInput }));
        }
        if (publication.state === 'ONLINE' && (release.status !== 'CURRENT' || input.forceRefresh === true || refreshMediaPins)) {
            publication = await SERVICE.DefaultPublicationLifecycleService.validate(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        if (publication.state === 'FAILED') {
            publication = await SERVICE.DefaultPublicationLifecycleService.retry(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        if (['ROLLED_BACK', 'WITHDRAWN', 'REJECTED'].includes(publication.state)) {
            publication = await SERVICE.DefaultPublicationLifecycleService.resubmit(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        if (publication.state === 'STAGED' || publication.state === 'VALIDATING') {
            publication = await SERVICE.DefaultPublicationLifecycleService.validate(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        if (publication.state === 'VALIDATED') {
            publication = await SERVICE.DefaultPublicationLifecycleService.requestApproval(Object.assign({}, actorRequest,
                { publicationCode: publication.code, expectedRevision: publication.revision }));
        }
        if (publication.state === 'ONLINE') return this.status(code, request);
        let readiness = publication.state === 'REJECTED' ? 'REJECTED' :
            publication.state === 'FAILED' ? 'FAILED' : 'PUBLICATION_PENDING';
        return { baselineCode: descriptor.code, releaseCode: release.releaseCode, releaseVersion: descriptor.releaseVersion,
            releaseStatus: 'CURRENT',
            readiness: readiness,
            review: this.review(descriptor, release, publication, request),
            publication: { code: publication.code, state: publication.state, revision: publication.revision,
                workflowRef: publication.workflowRef || (publication.state === 'PENDING_APPROVAL' &&
                    SERVICE.DefaultCmsPublicationWorkflowService.reference(publication)),
                correlationId: publication.correlationId } };
    },
    /** Rolls an Online baseline back to its captured previous release through nPublish. */
    rollback: async function (code, request) {
        this.assertStaged();
        let descriptor = this.descriptor(code);
        let actorRequest = this.actorRequest(request, 'Administrator rolled back CMS baseline publication');
        let publication = await this.publication(descriptor, actorRequest);
        if (!publication || publication.state !== 'ONLINE' || !publication.previousOnlineVersion) {
            throw new CLASSES.NodicsError('CMS_BASELINE_ROLLBACK_UNAVAILABLE', 'CMS baseline has no previous Online release to restore');
        }
        let rolledBack = await SERVICE.DefaultPublicationLifecycleService.rollback(Object.assign({}, actorRequest,
            { publicationCode: publication.code, expectedRevision: publication.revision }));
        return this.status(code, actorRequest).then(status => Object.assign({}, status, { publication: {
            code: rolledBack.code, state: rolledBack.state, revision: rolledBack.revision,
            correlationId: rolledBack.correlationId } }));
    },
    /** Retires current Online visibility through the domain withdrawal provider. */
    retire: async function (code, request) {
        this.assertStaged();
        let descriptor = this.descriptor(code);
        let actorRequest = this.actorRequest(request, 'Administrator retired CMS baseline publication');
        let publication = await this.onlinePublication(descriptor, actorRequest);
        if (!publication || publication.state !== 'ONLINE') {
            throw new CLASSES.NodicsError('CMS_BASELINE_RETIREMENT_UNAVAILABLE',
                'Only an Online CMS baseline can be retired; current state: ' + String(publication && publication.state || 'MISSING'));
        }
        let retired = await SERVICE.DefaultPublicationLifecycleService.withdraw(Object.assign({}, actorRequest,
            { publicationCode: publication.code, expectedRevision: publication.revision }));
        return this.status(code, actorRequest).then(status => Object.assign({}, status, { readiness: 'RETIRED', publication: {
            code: retired.code, state: retired.state, revision: retired.revision,
            correlationId: retired.correlationId } }));
    }
};
