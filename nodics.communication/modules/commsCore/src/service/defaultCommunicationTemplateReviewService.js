/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module commsCore/service/defaultCommunicationTemplateReviewService
 * @owner commsCore
 * @layer service
 * @description Activate a deployed owner resource by exact version and channel without authorizing a sender.
 * @override Keep existing actor, revision, owner and scope checks.
 */
const review = require('../../../../../nodics.foundation/modules/nAuth/src/utils/reviewedCommand');
const { confirmedGeneratedInsertRow, isConfirmedGeneratedRevisionUpdate } =
    require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { isDeepStrictEqual: equal } = require('node:util');

module.exports = {
    /** Only the current signed administrator can select a resource in the receiving partition. */
    authorize: function (request) {
        review.administrator(request, 'communication.template.manage');
    },

    /** Inspect, confirm one exact channel or withdraw it without changing sender or provider grants. */
    templates: async function (request) {
        const input = review.input(request, ['selection']);
        this.authorize(request);
        const runtime = SERVICE.DefaultCommunicationRuntimeService;
        const resources = SERVICE.DefaultCommunicationTemplateService;
        const discover = () => resources.selections(CONFIG.get('communication', request.tenant),
            runtime.senderOptions(request, 'intentSources'));
        const choices = discover();
        const key = item => item.code + '/' + item.channel;
        if (input.action === 'inspect' && input.selection === undefined) {
            return { details: { Available: String(choices.length) }, choices: choices.map(item => ({
                value: key(item), label: (item.purpose + ' · ' + item.channel).replaceAll('_', ' ').toLowerCase(),
            })) };
        }
        const resource = choices.find(item => key(item) === input.selection);
        const fail = () => SERVICE.DefaultRuntimeReceiverApprovalService.fail();
        if (!resource) fail();
        const { code, channel, version, locale, purpose, checksum, variables, sources } = resource;
        const readParent = async () => (await runtime.list('CommsTemplate', request, { code }, 1))[0];
        const current = await readParent();
        if (current && (!Number.isSafeInteger(current.revision) || current.revision < 0 ||
            current.purpose !== purpose || !equal(current.sourceModules, sources) ||
            !equal(current.declaredVariables, variables) || !Number.isSafeInteger(current.currentVersion) ||
            !['ACTIVE', 'RETIRED'].includes(current.status) ||
            !Array.isArray(current.channels))) fail();
        const query = { templateCode: code, channel, version, locale };
        const readVersion = async () => {
            const rows = await runtime.list('CommsTemplateVersion', request, query, 2);
            if (rows.length > 1) fail();
            return rows[0];
        };
        const prior = await readVersion();
        const allowed = current?.status === 'ACTIVE' && current.active !== false ? current.channels : [];
        const active = allowed.includes(channel);
        const enable = input.action === 'enable';
        // Upgrading one channel must never silently change the active version of another.
        const sameVersion = !current || current.currentVersion === version;
        const successor = !sameVersion && version > current.currentVersion &&
            current.status === 'RETIRED' && current.active === false && current.channels.length === 0;
        const nextVersion = enable ? version : current?.currentVersion;
        const channels = enable ? [...new Set([...allowed, channel])] : allowed.filter(item => item !== channel);
        const matches = row => row?.checksum === checksum && row.resourceCode === code &&
            row.status === 'ACTIVE' && row.active !== false && row.bodyTemplate === undefined && row.subjectTemplate === undefined;
        const view = review.check(request, 'templates', input, { current: current || null, resource, prior: prior || null },
            { Purpose: purpose, Channel: channel, Language: locale, Version: String(version),
                ...(!sameVersion && { Previous: String(current.currentVersion),
                    Guidance: successor ? 'Review this new version' : 'Withdraw the earlier channels before upgrading' }),
                Status: active ? (matches(prior) ? 'Active' : 'Check version') : 'Inactive' },
            enable ? (sameVersion || successor) && !active && (!prior || matches(prior)) : active);
        if (view) return view;
        const context = runtime.context(request);
        const metadata = { tenant: context.tenant, correlationId: input.preview, revision: 1, active: true, status: 'ACTIVE' };
        const insert = async (service, model) => {
            this.authorize(request);
            const result = await service.save({ ...context, model, options: { insertOnly: true, returnModified: false } });
            if (confirmedGeneratedInsertRow(result)?.code !== model.code) fail();
        };
        // Prepare the immutable version first. A retry can reuse it, but it grants no channel by itself.
        if (enable && !prior) {
            await insert(SERVICE.DefaultCommsTemplateVersionService, { ...metadata, ...query,
                code: [code, version, locale, channel].join(':'), resourceCode: code, checksum,
                validatedAt: new Date().toISOString() });
        }
        if ((enable && !matches(await readVersion())) || !equal(current, await readParent()) ||
            !equal(resource, discover().find(item => key(item) === input.selection))) fail();
        const owner = SERVICE.DefaultCommsTemplateService;
        this.authorize(request);
        if (!current) {
            await insert(owner, { ...metadata, code, channels, currentVersion: version, purpose,
                declaredVariables: variables, sourceModules: sources });
        } else {
            const result = await owner.update({ ...context,
                query: { tenant: context.tenant, code, revision: current.revision },
                model: { $set: { channels, currentVersion: nextVersion, active: !!channels.length, status: channels.length ? 'ACTIVE' : 'RETIRED',
                    revision: current.revision + 1, correlationId: input.preview } },
                options: { returnModified: false } });
            if (!isConfirmedGeneratedRevisionUpdate(result)) fail();
        }
        const after = await readParent();
        if (!after || after.currentVersion !== nextVersion || !equal(after.channels, channels) || after.correlationId !== input.preview ||
            after.revision !== (current?.revision ?? 0) + 1) fail();
        return { saved: true };
    },
};
