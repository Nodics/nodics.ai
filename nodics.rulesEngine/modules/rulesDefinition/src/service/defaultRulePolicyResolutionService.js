/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const { readPartitionedGeneratedRows } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const dates = require('../utils/utils');

/**
 * @module rulesDefinition/src/service/defaultRulePolicyResolutionService
 * @description Resolves Platform→Domain→Enterprise→Campaign policy inheritance into one deterministic effective rule snapshot.
 * @layer service
 * @owner rulesDefinition
 * @override A later active module can extend DefaultRulePolicyResolutionService through the service loader using the same artifact name.
 */
module.exports = {
    /** Implements rank as an overrideable service operation. */
    rank: function (scopeType) {
        return { PLATFORM: 0, DOMAIN: 1, ENTERPRISE: 2, CAMPAIGN: 3 }[scopeType];
    },

    /** Implements isEffective as an overrideable service operation. */
    isEffective: function (version, now) {
        now = now || new Date();
        if (!version || version.active === false || !['ACTIVE', 'SCHEDULED'].includes(version.status)) return false;
        if (!dates.validEffectiveWindow(version.effectiveFrom, version.effectiveTo) || !Number.isFinite(now.getTime()))
            throw new Error('Rule policy effective window could not be verified');
        if (version.effectiveFrom != null && new Date(version.effectiveFrom) > now) return false;
        if (version.effectiveTo != null && new Date(version.effectiveTo) <= now) return false;
        return true;
    },

    /** Implements scopeMatches as an overrideable service operation. */
    scopeMatches: function (version, scope) {
        if (!scope || typeof version?.scopeCode !== 'string' || !version.scopeCode.trim()) return false;
        if (version.scopeType === 'PLATFORM') return version.scopeCode === scope.platformCode || version.scopeCode === 'DEFAULT';
        if (version.scopeType === 'DOMAIN') return version.scopeCode === scope.domainCode;
        if (version.scopeType === 'ENTERPRISE') return version.scopeCode === scope.enterpriseCode;
        if (version.scopeType === 'CAMPAIGN') return version.scopeCode === scope.campaignCode;
        return false;
    },

    /** Implements latestPerScope as an overrideable service operation. */
    latestPerScope: function (versions, scope, now) {
        let result = {};
        (versions || []).filter(version => this.scopeMatches(version, scope) && this.isEffective(version, now))
            .forEach(version => {
                let current = result[version.scopeType];
                if (!current || Number(version.version) > Number(current.version)) result[version.scopeType] = version;
            });
        return ['PLATFORM','DOMAIN','ENTERPRISE','CAMPAIGN'].map(type => result[type]).filter(Boolean);
    },

    /** Implements mergeOverrides as an overrideable service operation. */
    mergeOverrides: function (effective, child) {
        let inherits = child.inheritsFrom;
        if (!inherits) return Object.assign({}, child, { lineage: (effective.lineage || []).concat([child.code]) });
        if (inherits !== effective.ruleSetCode) throw new Error('Rule policy inheritance source does not match');
        let allowed = effective.overridePolicy && Array.isArray(effective.overridePolicy.allowedFields)
            ? effective.overridePolicy.allowedFields
            : [];
        let metadata = child.metadata || {};
        let explicitOverrides = metadata.overrides || {};
        let overrideFields = Array.isArray(metadata.overrideFields) ? metadata.overrideFields : Object.keys(explicitOverrides);
        let denied = overrideFields.filter(field => !allowed.includes(field));
        if (denied.length) throw new Error('Policy override is not permitted for fields: ' + denied.join(', '));
        let merged = Object.assign({}, effective);
        overrideFields.forEach(field => {
            merged[field] = Object.prototype.hasOwnProperty.call(explicitOverrides, field)
                ? explicitOverrides[field]
                : child[field];
        });
        merged.code = child.code;
        merged.ruleSetCode = child.ruleSetCode;
        merged.version = child.version;
        merged.scopeType = child.scopeType;
        merged.scopeCode = child.scopeCode;
        merged.overridePolicy = child.overridePolicy || effective.overridePolicy;
        merged.lineage = (effective.lineage || []).concat([child.code]);
        return merged;
    },

    /** Implements materialize as an overrideable service operation. */
    materialize: function (versions, scope, now) {
        let chain = this.latestPerScope(versions, scope, now);
        if (!chain.length) throw new Error('No active rule policy applies to the requested scope');
        chain.sort((left, right) => this.rank(left.scopeType) - this.rank(right.scopeType));
        if (chain[0].inheritsFrom) throw new Error('Rule policy inheritance source is unavailable');
        let effective = Object.assign({}, chain[0], { lineage: [chain[0].code] });
        const parents = new Map([[effective.ruleSetCode, effective]]);
        for (const child of chain.slice(1)) {
            const parent = child.inheritsFrom ? parents.get(child.inheritsFrom) : effective;
            if (!parent) throw new Error('Rule policy inheritance source is unavailable');
            effective = this.mergeOverrides(parent, child);
            parents.set(child.ruleSetCode, effective);
        }
        effective.resolvedAt = (now || new Date()).toISOString();
        effective.sourceScopes = chain.filter(item => effective.lineage.includes(item.code)).map(item => ({ scopeType: item.scopeType, scopeCode: item.scopeCode, code: item.code, version: item.version }));
        return effective;
    },

    /** Implements resolveEffective as an overrideable service operation. */
    resolveEffective: async function (request) {
        if (!request?.tenant || !request.consumerModule || !request.policyType)
            throw new Error('Rule policy owner selection is required');
        const versions = await readPartitionedGeneratedRows(SERVICE.DefaultRuleSetVersionService, {
            tenant: request.tenant, authData: request.authData,
            query: { consumerModule: request.consumerModule, policyType: request.policyType },
            options: { recursive: false, skipItemCache: true },
        }, 1000);
        const scope = request.scope || {};
        const now = request.now == null ? new Date() : new Date(request.now);
        const heads = new Map(), visible = [];
        for (const row of versions) {
            if (!this.scopeMatches(row, scope) || !this.isEffective(row, now)) continue;
            if (row.draftRevision !== undefined) {
                if (!Number.isSafeInteger(row.draftRevision) || row.draftRevision < 1 ||
                    !Number.isSafeInteger(row.version) || row.version < 1)
                    throw new Error('Rule policy published revision could not be verified');
                if (!heads.has(row.ruleSetCode)) {
                    const head = await SERVICE.DefaultRuleDefinitionLifecycleService.requireRuleSet(request, row.ruleSetCode);
                    if (!Number.isSafeInteger(head.currentVersion) || head.currentVersion < 0 ||
                        !Number.isSafeInteger(head.draftRevision) || head.draftRevision < 1)
                        throw new Error('Rule policy published pointer could not be verified');
                    heads.set(row.ruleSetCode, head);
                }
                const head = heads.get(row.ruleSetCode);
                if (head.currentVersion < row.version || head.draftRevision < row.draftRevision) continue;
            }
            visible.push(row);
        }
        return this.materialize(visible, scope, now);
    }
};
