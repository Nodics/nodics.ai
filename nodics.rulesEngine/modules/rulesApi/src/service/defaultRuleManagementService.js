/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

const {
    confirmedGeneratedFindRows,
} = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module rulesApi/src/service/defaultRuleManagementService
 * @description Read and simulation orchestration over Rules definition/evaluation owners.
 * @layer service
 * @owner rulesApi
 * @override A later active module can extend DefaultRuleManagementService through the service loader using the same artifact name.
 */
module.exports = {
    /**
     * Resolve the active rule definition lifecycle service.
     * @returns {Object}
     */
    lifecycle: function () {
        return SERVICE.DefaultRuleDefinitionLifecycleService;
    },

    /**
     * Preserve the caller scope while building the delegated request.
     * @param {Object} request Rules request in the caller’s scope.
     * @param {Object} additions Fields to overlay on the delegated request.
     * @returns {Object}
     */
    serviceRequest: function (request, additions) {
        return this.lifecycle().serviceRequest(request, additions);
    },

    /**
     * Verifies the generated page before exposing rows from this Rules owner.
     * @param {*} response Owner response.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} [selectors] Required row identifiers.
     * @returns {Array}
     */
    listRows: function (response, request, selectors = {}) {
        const tenant = this.lifecycle().tenant(request);
        const rows = confirmedGeneratedFindRows(response);
        if (
            rows.some(
                row =>
                    !row ||
                    typeof row !== 'object' ||
                    Array.isArray(row) ||
                    (row.tenant !== undefined && row.tenant !== tenant) ||
                    Object.entries(selectors).some(([field, value]) => row[field] !== value)
            )
        )
            throw new Error('Rule management page did not match its selection');
        return rows;
    },

    /**
     * List rule definitions visible in the requested scope.
     * @param {Object} request Caller context with query, searchOptions.
     * @returns {Promise}
     */
    listDefinitions: async function (request) {
        if (request.query?.authoringChoices === 'true' && Object.keys(request.query).length === 1)
            return { code: 'RULE_AUTHORING_CHOICES', data: this.authoringChoices(request) };
        let response = await SERVICE.DefaultRuleSetService.get(
            this.serviceRequest(request, {
                query: request.query || {},
                searchOptions: { pageSize: 100, pageNumber: 1, ...request.searchOptions },
            })
        );
        return { code: 'RULE_SET_LIST', data: this.listRows(response, request) };
    },

    /**
     * Projects existing route admission only; a detail response never grants write authority.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} group Permission grouping.
     * @returns {Array}
     */
    allowedOperations: function (request, group) {
        const auth = request && request.authData;
        const secured = SERVICE.DefaultSecuredRequestPipelineService;
        if (
            !auth ||
            auth.principalType !== 'human' ||
            auth.tokenType !== 'access' ||
            !(auth.principalId || auth.loginId || auth.code) ||
            auth.runtimeScope ||
            auth.serviceId ||
            (request.tenant && auth.tenant && request.tenant !== auth.tenant) ||
            !secured
        )
            return [];
        const routes = require('../router/routers').rulesApi[group];
        return Object.entries(routes)
            .filter(
                ([name, router]) =>
                    router.method !== 'GET' &&
                    !(group === 'ruleDefinitions' && name === 'publishDraft') &&
                    ['hasAcceptedTokenType', 'hasAccessGroup', 'hasRoutePermission'].every(
                        method =>
                            typeof secured[method] === 'function' && secured[method]({ ...request, router }) === true
                    )
            )
            .map(([name]) => name);
    },

    /**
     * Only registered consumers can offer a blank draft within the signed employee's Enterprise.
     * @param {Object} request Rules request with the caller’s scope.
     * @returns {Array}
     */
    authoringChoices: function (request) {
        const auth = request.authData;
        const tenant = this.lifecycle().tenant(request);
        if (!tenant || !auth || auth.tenant !== tenant || auth.isSystem || !this.lifecycle().isCode(auth.entCode))
            return [];
        const definition = this.allowedOperations(request, 'ruleDefinitions').includes('createDefinition');
        const bands = this.allowedOperations(request, 'scoreBandSets').includes('createBandSet');
        if (!definition && !bands) return [];
        const registry = SERVICE.DefaultRulePropertyCatalogueRegistryService;
        return Object.keys(registry.providers).flatMap(code => {
            const hint = registry.getProvider(code).authoringChoice?.(tenant);
            if (!hint) return [];
            const catalogue = registry.getCatalogue(code, { tenant, scopeType: 'ENTERPRISE', scopeCode: auth.entCode });
            if (
                catalogue.providerCode !== code ||
                ![code, catalogue.consumerModule, hint.policyType].every(value => this.lifecycle().isCode(value)) ||
                !hint.label ||
                (hint.bandOutcome && !this.lifecycle().isCode(hint.bandOutcome))
            )
                return [];
            return [
                {
                    propertyProviderCode: code,
                    consumerModule: catalogue.consumerModule,
                    policyType: hint.policyType,
                    scopeType: 'ENTERPRISE',
                    scopeCode: auth.entCode,
                    label: hint.label,
                    bandOutcome: hint.bandOutcome,
                    definition,
                    bands: Boolean(hint.bandOutcome && bands),
                },
            ];
        });
    },

    /**
     * Resolve one explicit first-use selection again at dispatch. Never author values, grants or published versions.
     * @param {Object} request Rules request with the caller’s scope.
     * @param {*} bands Whether to author a score band set.
     * @returns {Promise<Object>}
     */
    startDraft: async function (request, bands) {
        const model = request.model;
        const lifecycle = this.lifecycle();
        const choice = this.authoringChoices(request).find(item => item.propertyProviderCode === model.draftProvider);
        if (
            !choice ||
            !(bands ? choice.bands : choice.definition) ||
            model.scopeCode !== choice.scopeCode ||
            model.policyType !== choice.policyType ||
            Object.keys(model).some(
                key => !['draftProvider', 'scopeCode', 'policyType', 'code', 'name'].includes(key)
            ) ||
            typeof model.name !== 'string' ||
            !model.name.trim() ||
            model.name.length > 120
        )
            throw lifecycle.inputError('Rule authoring selection is unavailable');
        const code = lifecycle.assertCode(model.code);
        const common = { code, name: model.name.trim(), consumerModule: choice.consumerModule };
        if (bands) {
            const definition = await lifecycle.requireRuleSet(request, code);
            if (
                definition.status !== 'DRAFT' ||
                definition.scoreBandSetCode !== code ||
                ['consumerModule', 'propertyProviderCode', 'policyType', 'scopeType', 'scopeCode'].some(
                    key => definition[key] !== choice[key]
                )
            )
                throw lifecycle.inputError('Rule draft does not match this score band selection');
            return lifecycle.createBandSet({
                ...request,
                model: { ...common, outcomeType: choice.bandOutcome, bands: [], gapBehavior: 'REJECT' },
            });
        }
        if (choice.bandOutcome && (await lifecycle.findBandSet(request, code)))
            throw lifecycle.inputError('A score band decision already uses this code');
        return lifecycle.createRuleSet({
            ...request,
            model: {
                ...common,
                policyType: choice.policyType,
                propertyProviderCode: choice.propertyProviderCode,
                scopeType: choice.scopeType,
                scopeCode: choice.scopeCode,
                ...(choice.bandOutcome ? { scoreBandSetCode: code } : {}),
                definition: { groups: [] },
            },
        });
    },

    /**
     * Read one rule definition and its current draft.
     * @param {Object} request Caller context with ruleSetCode.
     * @returns {Promise}
     */
    getDefinition: async function (request) {
        return {
            code: 'RULE_SET_DETAIL',
            data: {
                ...(await this.lifecycle().requireRuleSet(request, request.ruleSetCode)),
                allowedOperations: this.allowedOperations(request, 'ruleDefinitions'),
            },
        };
    },

    /**
     * List the selected rule set’s version history.
     * @param {Object} request Caller context with ruleSetCode.
     * @returns {Promise}
     */
    listVersions: async function (request) {
        this.lifecycle().assertCode(request.ruleSetCode);
        let response = await SERVICE.DefaultRuleSetVersionService.get(
            this.serviceRequest(request, {
                query: { ruleSetCode: request.ruleSetCode },
                searchOptions: { pageSize: 100, pageNumber: 1, sort: { version: -1 } },
            })
        );
        return {
            code: 'RULE_SET_VERSIONS',
            data: this.listRows(response, request, { ruleSetCode: request.ruleSetCode }),
        };
    },

    /**
     * Read the audit history for the selected scope.
     * @param {Object} request Caller context with ruleSetCode.
     * @returns {Promise}
     */
    listAudit: async function (request) {
        this.lifecycle().assertCode(request.ruleSetCode);
        let response = await SERVICE.DefaultRuleAuditEventService.get(
            this.serviceRequest(request, {
                query: { ruleSetCode: request.ruleSetCode },
                searchOptions: { pageSize: 200, pageNumber: 1, sort: { createdAt: -1 } },
            })
        );
        return { code: 'RULE_SET_AUDIT', data: this.listRows(response, request, { ruleSetCode: request.ruleSetCode }) };
    },

    /**
     * Read the selected provider’s authoring fields.
     * @param {Object} request Caller context with propertyProviderCode, tenant, query.
     * @returns {Object}
     */
    propertyCatalogue: function (request) {
        let code = request.propertyProviderCode;
        this.lifecycle().assertCode(code);
        let registry = SERVICE.DefaultRulePropertyCatalogueRegistryService;
        let catalogue = registry.getCatalogue(code, {
            tenant: request.tenant,
            consumerModule: request.query && request.query.consumerModule,
            policyType: request.query && request.query.policyType,
            scopeType: request.query && request.query.scopeType,
            scopeCode: request.query && request.query.scopeCode,
        });
        return {
            code: 'RULE_PROPERTY_CATALOGUE',
            data: {
                catalogue: catalogue,
                operators: SERVICE.DefaultRuleOperatorService.operators(),
                authoring: {
                    contractVersion: 1,
                    groupOperators: ['ALL', 'ANY'],
                    inputQualities: Object.keys(SERVICE.DefaultRuleQualityService.ranks()),
                    missingValueBehaviors: ['REQUIRED', 'OPTIONAL', 'FALLBACK_ALLOWED'],
                    limits: SERVICE.DefaultRuleDefinitionValidationService.limits(request.tenant),
                    operators: SERVICE.DefaultRuleOperatorService.definitions(),
                    outcomeTypes: Object.entries(SERVICE.DefaultRuleOutcomeRegistryService.definitions)
                        .filter(([, definition]) => definition.authoring)
                        .map(([code, definition]) => ({ code, ...definition.authoring })),
                },
            },
        };
    },

    /**
     * Resolve selectable values for the requested property.
     * @param {Object} request Caller context with propertyProviderCode, propertyCode, tenant, query.
     * @returns {Promise}
     */
    propertyValues: async function (request) {
        this.lifecycle().assertCode(request.propertyProviderCode);
        this.lifecycle().assertCode(request.propertyCode);
        let values = await SERVICE.DefaultRulePropertyCatalogueRegistryService.resolveAllowedValues(
            request.propertyProviderCode,
            {
                propertyCode: request.propertyCode,
                context: {
                    request: request,
                    tenant: request.tenant,
                    consumerModule: request.query && request.query.consumerModule,
                    filters: request.query || {},
                },
            }
        );
        return { code: 'RULE_PROPERTY_VALUES', data: values || [] };
    },

    /**
     * List score band sets in the requested scope.
     * @param {Object} request Caller context with query, searchOptions.
     * @returns {Promise}
     */
    listBandSets: async function (request) {
        let response = await SERVICE.DefaultScoreBandSetService.get(
            this.serviceRequest(request, {
                query: request.query || {},
                searchOptions: { pageSize: 100, pageNumber: 1, ...request.searchOptions },
            })
        );
        return { code: 'SCORE_BAND_SET_LIST', data: this.listRows(response, request) };
    },

    /**
     * Load the selected score band set.
     * @param {Object} request Caller context with bandSetCode.
     * @returns {Promise}
     */
    getBandSet: async function (request) {
        return {
            code: 'SCORE_BAND_SET_DETAIL',
            data: {
                ...(await this.lifecycle().requireBandSet(request, request.bandSetCode)),
                allowedOperations: this.allowedOperations(request, 'scoreBandSets'),
            },
        };
    },

    /**
     * Read version history for a score band set.
     * @param {Object} request Caller context with bandSetCode.
     * @returns {Promise}
     */
    listBandVersions: async function (request) {
        this.lifecycle().assertCode(request.bandSetCode);
        let response = await SERVICE.DefaultScoreBandSetVersionService.get(
            this.serviceRequest(request, {
                query: { bandSetCode: request.bandSetCode },
                searchOptions: { pageSize: 100, pageNumber: 1, sort: { version: -1 } },
            })
        );
        return {
            code: 'SCORE_BAND_SET_VERSIONS',
            data: this.listRows(response, request, { bandSetCode: request.bandSetCode }),
        };
    },

    /**
     * Simulate the draft without publishing a version.
     * @param {Object} request Caller context with ruleSetCode, tenant, model, input, correlationId.
     * @returns {Promise}
     * @throws {Error} Simulation requires an editable draft.
     */
    simulateDraft: async function (request) {
        let ruleSet = await this.lifecycle().requireRuleSet(request, request.ruleSetCode);
        this.lifecycle().assertExpectedDraft(request, ruleSet);
        if (ruleSet.status !== 'DRAFT') throw new Error('Simulation requires an editable draft');
        let validation = await this.lifecycle().validateRuleSetDraft(
            Object.assign({}, request, { ruleSetCode: ruleSet.code })
        );
        let bandVersion = ruleSet.scoreBandSetCode
            ? await this.lifecycle().currentBandVersion(request, ruleSet.scoreBandSetCode)
            : null;
        let provider = SERVICE.DefaultRulePropertyCatalogueRegistryService.getProvider(ruleSet.propertyProviderCode);
        let catalogue = provider.getCatalogue({ tenant: request.tenant, consumerModule: ruleSet.consumerModule }) || {};
        let simulationRequest = {
            ruleSet: {
                code: ruleSet.code,
                version: 'DRAFT-' + String(ruleSet.draftRevision || 1),
                minimumScore: ruleSet.minimumScore,
                maximumScore: ruleSet.maximumScore,
                groups: (ruleSet.definition && ruleSet.definition.groups) || [],
                scoreBands: bandVersion ? bandVersion.bands : [],
                gapBehavior: bandVersion ? bandVersion.gapBehavior || 'REJECT' : 'NO_OUTCOME',
            },
            propertyProviderCode: ruleSet.propertyProviderCode,
            propertyCatalogueCode: catalogue.code || ruleSet.propertyProviderCode,
            propertyCatalogueVersion: catalogue.version || ruleSet.propertyCatalogueVersion,
            bandSetCode: bandVersion && bandVersion.bandSetCode,
            bandSetVersion: bandVersion && bandVersion.version,
            input: (request.model && request.model.input) || request.input || {},
            correlationId: request.correlationId || request.requestId,
        };
        let result = SERVICE.DefaultRuleSimulationService.simulate(simulationRequest);
        let simulation = {
            draftRevision: Number(ruleSet.draftRevision || 1),
            sourceHash: result.sourceHash,
            simulatedAt: new Date(),
            bandSetCode: bandVersion && bandVersion.bandSetCode,
            bandSetVersion: bandVersion ? Number(bandVersion.version) : undefined,
            propertyCatalogueCode: simulationRequest.propertyCatalogueCode,
            propertyCatalogueVersion: String(simulationRequest.propertyCatalogueVersion || ''),
        };
        this.lifecycle().assertDraftWrite(
            await SERVICE.DefaultRuleSetService.update(
                this.serviceRequest(request, {
                    query: { code: ruleSet.code, status: 'DRAFT', draftRevision: Number(ruleSet.draftRevision || 1) },
                    model: { $set: { lastSimulation: simulation } },
                })
            )
        );
        if (SERVICE.DefaultRuleAuditService) {
            await SERVICE.DefaultRuleAuditService.record(request, {
                ruleSetCode: ruleSet.code,
                draftRevision: Number(ruleSet.draftRevision || 1),
                eventType: 'RULE_SET_SIMULATED',
                outcome: 'SUCCESS',
                metadata: {
                    sourceHash: result.sourceHash,
                    bandSetCode: bandVersion && bandVersion.bandSetCode,
                    bandSetVersion: bandVersion ? Number(bandVersion.version) : undefined,
                    finalScore: result.finalScore,
                    scoreBandCode: result.scoreBandCode,
                },
            });
        }
        return {
            code: 'RULE_SIMULATION',
            data: Object.assign({ validation: validation.data || validation, simulation: simulation }, result),
        };
    },
};
