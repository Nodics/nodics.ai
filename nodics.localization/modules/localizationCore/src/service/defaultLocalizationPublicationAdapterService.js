/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
'use strict';
/** @module localizationCore/service/DefaultLocalizationPublicationAdapterService @description Supplies localization validation and completion hooks to nPublish without duplicating its lifecycle. @layer service @owner localizationCore @override Projects may extend completion hooks while keeping events content-free. */
module.exports = {
    /** Localization releases have no cross-domain publication dependency by default. */ resolveDependencies: function () { return []; },
    /** Validates checksum, ICU syntax, parameter contracts, and bounds. */ validate: function (publication, release, request) { return SERVICE.DefaultLocalizationReleaseManagementService.validate(release, request?.tenant); },
    /** Emits one content-free publication event after Online activation. */ afterActivate: function (publication, activation, request) { return this.publish('LOCALIZATION_RELEASE_PUBLISHED', publication, activation, request); },
    /** Emits one content-free rollback event after restoration. */ afterRollback: function (publication, activation, request) { return this.publish('LOCALIZATION_RELEASE_ROLLED_BACK', publication, activation, request); },
    /** Routes content-free invalidations through the standard event bus or a tenant-selected notification port. */
    publish: async function (type, publication, activation, request) {
        const name = CONFIG.get('localization', request.tenant)?.authority?.eventService;
        const publisher = name && SERVICE[name];
        if (!publisher || typeof publisher.publish !== 'function') return false;
        const scopeCode = publication.rootCode;
        const releaseVersion = activation?.version;
        const correlationId = request.correlationId || request.requestId;
        if (publisher !== SERVICE.DefaultEventService) {
            const result = await publisher.publish({ type, tenant: request.tenant, scopeCode, releaseVersion, correlationId });
            return result !== false;
        }
        const result = await publisher.publish({
            tenant: request.tenant, event: type, sourceName: 'localizationCore', sourceId: CONFIG.get('nodeId'),
            target: 'localizationCore', targetType: ENUMS.TargetType.MODULE_NODES.key,
            type: 'ASYNC', state: 'NEW', active: true, correlationId,
            data: { scopeCode, channel: request.channel, locale: request.locale, releaseVersion }
        });
        return result?.code === 'SUC_EVNT_00000' && result.result?.skipped !== true;
    }
};
