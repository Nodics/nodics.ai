/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialPublicationVersionProviderService
 * @description Supplies exact Editorial versions and atomic Online projection operations to nPublish.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialPublicationVersionProviderService through the service loader using the same artifact name.
 */
module.exports = {
    targetReceiptContract: 'v1',
    targetCommandReceiptContract: 'v1',
    /** Loads the exact approved Editorial revision. */
    getVersion: async function (publication, request) {
        const revision = Number(publication.sourceVersion);
        if (!Number.isSafeInteger(revision) || revision < 1 || String(revision) !== String(publication.sourceVersion) ||
            typeof publication.rootCode !== 'string' || !publication.rootCode.trim()) {
            throw new CLASSES.NodicsError('ERR_EDT_00003', 'Editorial source identity is invalid');
        }
        return SERVICE.DefaultEditorialPublicationService.savedSource(request, publication.rootCode, revision, 'ERR_EDT_00003');
    },
    /** Returns the active Online projection for the publication scope. */
    getOnlineVersion: function (publication, request) { return SERVICE.DefaultEditorialOnlineProjectionService.getActive(publication, request); },
    /** Builds and atomically activates Online projections. */
    activate: function (publication, request) { return SERVICE.DefaultEditorialOnlineProjectionService.activate(publication, request); },
    /** Restores the previous Online projection version. */
    rollback: function (publication, targetVersion, request) { return SERVICE.DefaultEditorialOnlineProjectionService.rollback(publication, targetVersion, request); },
    /** Withdraws active Online projections for this publication. */ withdraw: function (publication, request) { return SERVICE.DefaultEditorialOnlineProjectionService.withdraw(publication, request); },
    /** Inspects original target evidence through the existing scoped nPublish operations contract; no automatic repair. */
    reconcile: function (publication, request) { return SERVICE.DefaultEditorialOnlineProjectionService.reconcile(publication, request); }
};
