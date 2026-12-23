/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module auth/utils/receiverApprovalPreview
 * @description Prepares a receiver-policy draft from business Enterprise choices and Profile’s administrative projection.
 * @layer module
 * @owner auth
 * @override A receiver supplies its existing first-use validator. EXPLICIT nImport review and installation remain separate.
 */
'use strict';
const fs = require('node:fs');
const probe = require('../../../nConfig/src/service/defaultDeploymentConfigurationProjectionService');

module.exports = {
    /** Identifiers crossing the Profile and nAuth contracts must have an exact positive selection. */
    isIdentifier: function (value) {
        return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(value);
    },

    /** Resolves one visible, active Enterprise through the authenticated human's fixed read-only Profile route. */
    readPlacement: async function (origin, enterpriseCode, authorization) {
        const url = new URL(origin);
        url.search = new URLSearchParams({ code: enterpriseCode, active: 'true', limit: '2' }).toString();
        const response = await fetch(url, { headers: { Accept: 'application/json', Authorization: authorization },
            redirect: 'error', signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error('Profile Enterprise lookup failed with HTTP ' + response.status);
        const body = await response.json(), rows = body?.data?.items;
        if (body?.code !== 'SUC_PRFL_00000' || body.success === false || body.error ||
            !Array.isArray(rows) || rows.length !== 1 || rows[0].code !== enterpriseCode ||
            rows[0].active !== true || !this.isIdentifier(rows[0].tenantCode))
            throw new Error('Profile could not confirm the exact active Enterprise and its placement');
        return rows[0].tenantCode;
    },

    /** Builds the unchanged technical wire entries and checksum. The signed receiver does the adoption. */
    prepare: async function (selection, placement) {
        const approvals = SERVICE.DefaultRuntimeReceiverApprovalService;
        const { moduleName, scopeCode, entries } = selection;
        if (Object.keys(selection).sort().join(',') !== 'entries,moduleName,scopeCode' ||
            !this.isIdentifier(moduleName) || !this.isIdentifier(scopeCode) || !approvals.validEntries(entries) || !entries.length ||
            SERVICE.DefaultModuleService.isLocalModuleActive(moduleName) !== true)
            throw new Error('Select an active receiver owner, an exact scope and bounded business entries');
        const receiver = { project: NODICS.getEnvironmentName(), environment: NODICS.getSelectedEnvironmentName(), server: NODICS.getServerName() };
        if (!approvals.matchesDeploymentReceiver(CONFIG.get('runtimeRole')?.code, [moduleName], receiver))
            throw new Error('The selected owner must have one logical receiver in this deployment role');
        const schema = NODICS.getModule(moduleName)?.rawSchema?.[moduleName + 'RuntimeReceiverApproval'];
        if (!schema?.runtimeReceiverApprovalValidators || !Object.hasOwn(schema.runtimeReceiverApprovalValidators, scopeCode) ||
            !schema.runtimeReceiverApprovalScopes || !Object.hasOwn(schema.runtimeReceiverApprovalScopes, scopeCode) ||
            schema.runtimeReceiverApprovalScopes[scopeCode] !== null)
            throw new Error('No first-use owner validator is registered for this receiver selection');
        const enterpriseCodes = new Set();
        for (const entry of entries) {
            if (!entry || Array.isArray(entry) || Object.hasOwn(entry,'tenant') || !this.isIdentifier(entry.enterpriseCode) ||
                Object.hasOwn(entry,'principalEnterpriseCode') && !this.isIdentifier(entry.principalEnterpriseCode))
                throw new Error('Supply business Enterprise codes without a tenant selector');
            enterpriseCodes.add(entry.enterpriseCode);
            if (entry.principalEnterpriseCode) enterpriseCodes.add(entry.principalEnterpriseCode);
        }
        const partitions = new Set();
        for (const enterprise of enterpriseCodes) partitions.add(await placement(enterprise));
        const [tenant] = partitions;
        if (partitions.size !== 1 || !this.isIdentifier(tenant)) throw new Error('Enterprises must resolve to one exact receiver partition');
        const technical = entries.map(entry => ({ ...entry, tenant }));
        const bound = technical.some(entry => Object.hasOwn(entry, 'callerRole'));
        const resolved = bound ? approvals.resolveCallerEntries(technical, receiver) : technical;
        if (!resolved) throw new Error('Caller role must resolve to one enrolled deployment placement');
        await approvals.validateNewApproval({tenant, receiver: {moduleName}, scopeCode},resolved);
        return { contractVersion: bound ? 4 : 3, tenant, policies: [{ moduleName, scopeCode, action: 'ADOPT',
            digest: approvals.digest(resolved), entries: technical }] };
    },

    /** Runs from the customer project and emits an exclusive local draft. The Profile access token is read from stdin. */
    run: async function (args) {
        if (args.length !== 4) throw new Error('Usage: auth:preview-receiver-approval <environment> <receiver> <selection.json> <new-draft.json> (Profile access token on stdin)');
        const [environment,server,input,output] = args;
        if (!fs.statSync(input).isFile() || fs.statSync(input).size > 262144) throw new Error('Selection file exceeds the receiver policy bound');
        const selection = JSON.parse(fs.readFileSync(input,'utf8'));
        const {properties} = await probe.resolve({projectRoot:process.cwd(), environment, server});
        const profile = properties.profileModuleName || 'profile';
        const peer = SERVICE.DefaultDeploymentModuleOwnershipService.staticModuleReceiver(profile,{publication:'OPERATIONAL'});
        if (!peer?.server || !peer.connectionName) throw new Error('The Operational Profile receiver is unavailable');
        const {uri} = SERVICE.DefaultModuleService.buildRequest({
            moduleName: profile, connectionName: peer.connectionName, apiName: '/enterprises/search',
            secureTransport: { required: true }, methodName: 'GET',
        }, peer);
        const url = new URL(uri);
        if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
            throw new Error('Invalid Profile HTTPS endpoint');
        if (process.stdin.isTTY) throw new Error('Pipe the signed Profile access token on stdin');
        const bearer = fs.readFileSync(0,'utf8').trim();
        if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(bearer)) throw new Error('A signed Profile access token is required');
        const draft = await this.prepare(selection, enterprise => this.readPlacement(url,enterprise,'Bearer '+bearer));
        fs.writeFileSync(output,JSON.stringify(draft,null,2)+'\n',{flag:'wx',mode:0o600});
    },
};

if (require.main === module) module.exports.run(process.argv.slice(2)).catch(error => {
    process.stderr.write(error.message+'\n'); process.exitCode=1;
});
