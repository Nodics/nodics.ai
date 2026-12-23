/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module cms/service/validation/defaultCmsContractValidationService
 * @description Validates CMS-owned renderer, route, and ordered-composition contracts before persistence.
 * @layer service
 * @owner cms
 * @override Later modules may strengthen validation through service overrides or additional interceptors.
 */
const _ = require('lodash');
const cmsUtilities = require('../../utils/utils');
const runtimeSettings = require('../../utils/cmsRuntimeSettings');

module.exports = {
    /** Initializes the contract-validation lifecycle. */
    init: function () { return Promise.resolve(true); },
    /** Completes the contract-validation lifecycle. */
    postInit: function () { return Promise.resolve(true); },

    /** Rejects executable or malformed renderer identifiers. */
    validateRenderer: function (request) {
        let renderer = request.model && request.model.renderer;
        let policy = this.rendererPolicy();
        if (typeof renderer !== 'string' || !new RegExp(policy.keyPattern).test(renderer) || policy.prohibitedSchemes.some(scheme => renderer.toLowerCase().startsWith(scheme))) {
            return Promise.reject(this.error('CMS_RENDERER_KEY_INVALID', 'renderer must be a logical, non-executable key'));
        }
        return Promise.resolve(true);
    },

    /** Validates declarative localized-property markers on a CMS type code. */
    validateTypeCode: function (request) {
        if (SERVICE.DefaultCmsContentLocalizationService) {
            SERVICE.DefaultCmsContentLocalizationService.validateTypeContract(request.model || {}, request.tenant);
        }
        return Promise.resolve(true);
    },

    /** Validates one tenant-scoped component locale variant against its component type declaration. */
    validateComponentLocalization: async function (request) {
        let model = request.model || {};
        let components = this.items(await SERVICE.DefaultCmsComponentService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: model.componentCode, active: true }, searchOptions: { pageNumber: 1, pageSize: 1, sort: { versionId: -1 } } }));
        if (components.length < 1) throw this.error('ERR_CMS_00109', 'CMS localization component is unavailable');
        let component = components.sort((left, right) => (right.versionId || 0) - (left.versionId || 0))[0];
        let typeCode = component.typeCode && component.typeCode.code || component.typeCode;
        let types = this.items(await SERVICE.DefaultCmsTypeCodeService.get({ tenant: request.tenant, authData: request.authData,
            query: { code: typeCode, kind: 'COMPONENT', active: true }, searchOptions: { pageNumber: 1, pageSize: 1, sort: { versionId: -1 } } }));
        if (types.length < 1) throw this.error('ERR_CMS_00109', 'CMS localization type contract is unavailable');
        let typeContract = types.sort((left, right) => (right.versionId || 0) - (left.versionId || 0))[0];
        SERVICE.DefaultCmsContentLocalizationService.validateTypeContract(typeContract, request.tenant);
        SERVICE.DefaultCmsContentLocalizationService.validateVariant(model, typeContract, component, request.tenant);
        return true;
    },

    /** Normalizes and validates route and redirect paths. */
    validateRoute: function (request) {
        let model = request.model || {};
        if (typeof model.path !== 'string' || model.path.charAt(0) !== '/' || model.path.includes('://')) {
            return Promise.reject(this.error('ERR_CMS_00112', 'Enter a website path beginning with /, for example /contact.'));
        }
        model.path = model.path.replace(/\/+/g, '/');
        if (model.routeType === 'REDIRECT' && (typeof model.redirectPath !== 'string' ||
            !model.redirectPath.startsWith('/') || model.redirectPath.startsWith('//') ||
            model.redirectPath.includes('://') || /[\\\u0000-\u0020\u007f]/.test(model.redirectPath))) {
            return Promise.reject(this.error('ERR_CMS_00113', 'Enter a redirect path on this website, for example /contact.'));
        }
        return Promise.resolve(true);
    },

    /** Validates association identity and rejects occupied slot positions. */
    validateAssociation: async function (request) {
        let model = request.model || {};
        model.slot = model.slot || 'default';
        if (!model.source || !model.target || !Number.isInteger(model.index) || model.index < 0) {
            throw this.error('CMS_ASSOCIATION_INVALID', 'source, target, slot, and a non-negative integer index are required');
        }
        let allowReplacement = model.allowCmsAssociationReplacement === true ||
            request.options && request.options.allowCmsAssociationReplacement === true;
        delete model.allowCmsAssociationReplacement;
        if (model.active === false) return true;
        const intent = _.cloneDeep(_.pick(model, ['code', 'source', 'target', 'slot', 'index', 'active']));
        const query = { source: model.source, slot: model.slot, index: model.index, active: true };
        const candidates = await this.associationRecords(request, query);
        const codes = [...new Set(candidates.map(row => row.code))].sort();
        if (codes.some(code => typeof code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(code)))
            throw this.error('ERR_CMS_00104', 'Slot position evidence has invalid identities');
        let heads = [];
        if (codes.length) {
            const rows = await this.associationRecords(request, { code: { $in: codes } });
            try {
                // Standalone validation can run before the module loader builds UTILS.
                const registry = typeof UTILS !== 'undefined' && 'cmsCurrentRecordHeads' in UTILS ? UTILS : cmsUtilities;
                heads = registry.cmsCurrentRecordHeads(rows);
            } catch (_) {
                throw this.error('ERR_CMS_00104', 'Current slot positions have invalid or ambiguous history');
            }
            if (heads.length !== codes.length) throw this.error('ERR_CMS_00104', 'Current slot position evidence is incomplete');
        }
        if (!_.isEqual(intent, _.pick(model, ['code', 'source', 'target', 'slot', 'index', 'active'])))
            throw this.error('ERR_CMS_00104', 'The placement changed while its slot position was checked');
        let conflicts = heads.filter(item => item.code !== model.code &&
            Object.entries(query).every(([key, value]) => _.isEqual(item[key], value)));
        if (conflicts.length && allowReplacement &&
            SERVICE.DefaultCmsComponentDetailService &&
            (typeof SERVICE.DefaultCmsComponentDetailService.remove === 'function' ||
                typeof SERVICE.DefaultCmsComponentDetailService.update === 'function')) {
            await Promise.all(conflicts.map(conflict => {
                let base = { tenant: request.tenant, authData: request.authData, query: { code: conflict.code } };
                if (typeof SERVICE.DefaultCmsComponentDetailService.remove === 'function') {
                    return SERVICE.DefaultCmsComponentDetailService.remove(base);
                }
                return SERVICE.DefaultCmsComponentDetailService.update(Object.assign({}, base, { model: { $set: { active: false } } }));
            }));
            conflicts = [];
        }
        if (conflicts.length) throw this.error('CMS_ASSOCIATION_POSITION_CONFLICT', 'slot position is already occupied for this source');
        return true;
    },

    /** Reads complete bounded position evidence with the original generated-service authority and tenant. */
    associationRecords: async function (request, query) {
        const tenant = request.tenant, auth = _.cloneDeep(request.authData), expected = _.cloneDeep(query);
        const read = { tenant, authData: _.cloneDeep(auth), query: _.cloneDeep(query),
            options: { recursive: false, skipItemCache: true },
            searchOptions: { pageSize: 101, pageNumber: 1, sort: { versionId: -1 } } };
        const response = await SERVICE.DefaultCmsComponentDetailService.get(read);
        const matches = row => _.isPlainObject(row) && Object.entries(expected).every(([key, value]) =>
            _.isPlainObject(value) && Object.keys(value).length === 1 && Array.isArray(value.$in)
                ? value.$in.includes(row[key]) : _.isEqual(row[key], value));
        if (request.tenant !== tenant || !_.isEqual(request.authData, auth) || read.tenant !== tenant ||
            read.schemaModel?.tenant !== tenant || !_.isEqual(read.authData, auth) || !_.isEqual(read.query, expected) ||
            !_.isPlainObject(response) || response.code !== 'SUC_FIND_00000' || response.error ||
            response.success !== undefined && response.success !== true || response.acknowledged !== undefined && response.acknowledged !== true ||
            response.errors !== undefined && response.errors !== null && (!Array.isArray(response.errors) || response.errors.length) ||
            !_.isEqual(response.query, expected) || !Number.isSafeInteger(response.count) || response.count < 0 || response.count > 100 ||
            !Array.isArray(response.result) || response.result.length !== response.count || response.total !== undefined && response.total !== response.count ||
            [response, ...(response.result || [])].some(row => row && ['tenant', 'tenantCode'].some(key => row[key] !== undefined && row[key] !== tenant)) ||
            response.result.some(row => !matches(row))) throw this.error('ERR_CMS_00104', 'Current slot position evidence is unavailable or incomplete');
        return response.result;
    },

    /** Validates template slot authoring rules without duplicating component type authority. */
    validateSlotDefinition: async function (request) {
        let model = request.model || {};
        if (model.minItems !== undefined && (!Number.isInteger(Number(model.minItems)) || Number(model.minItems) < 0)) {
            throw this.error('ERR_CMS_00095', 'CMS slot minItems must be a non-negative integer');
        }
        if (model.maxItems !== undefined && (!Number.isInteger(Number(model.maxItems)) || Number(model.maxItems) < 0)) {
            throw this.error('ERR_CMS_00095', 'CMS slot maxItems must be a non-negative integer');
        }
        if (model.minItems !== undefined && model.maxItems !== undefined && Number(model.maxItems) < Number(model.minItems)) {
            throw this.error('ERR_CMS_00095', 'CMS slot maxItems must be greater than or equal to minItems');
        }
        ['allowedComponentTypes', 'allowedComponentTypeGroups'].forEach(property => {
            if (model[property] !== undefined && !Array.isArray(model[property])) {
                throw this.error('ERR_CMS_00095', 'CMS slot allowlists must be arrays');
            }
        });
        if (model.template) {
            if (typeof model.template !== 'string' || !model.template.trim()) {
                throw this.error('ERR_CMS_00095', 'CMS slot template code must be a non-empty string');
            }
            await this.validateReference(request, 'DefaultCmsPageTemplateService', { code: model.template, active: true }, 'ERR_CMS_00095', 'CMS slot template is unavailable', true, true);
        }
        return true;
    },

    /** Validates navigation targets, URL safety, and parent tree cycles. */
    validateNavigationNode: async function (request) {
        let model = request.model || {};
        let nodeType = model.nodeType || 'PAGE';
        if (!['PAGE', 'ROUTE', 'EXTERNAL', 'CONTAINER'].includes(nodeType)) {
            throw this.error('ERR_CMS_00096', 'CMS navigation node type is invalid');
        }
        if (model.parent && model.code && model.parent === model.code) {
            throw this.error('ERR_CMS_00096', 'CMS navigation node cannot be its own parent');
        }
        const target = nodeType === 'PAGE' ? model.targetPage : nodeType === 'ROUTE' ? model.targetRoute : undefined;
        if (['PAGE', 'ROUTE'].includes(nodeType) && (typeof target !== 'string' || !target.trim())) {
            throw this.error('ERR_CMS_00096', 'CMS navigation target code must be a non-empty string');
        }
        if (nodeType === 'PAGE') await this.validateReference(request, 'DefaultCmsPageService', { code: model.targetPage, active: true }, 'ERR_CMS_00096', 'CMS navigation target page is unavailable', false, true);
        if (nodeType === 'ROUTE') await this.validateReference(request, 'DefaultCmsPageRouteService', { code: model.targetRoute, active: true }, 'ERR_CMS_00096', 'CMS navigation target route is unavailable', false, true);
        if (nodeType === 'EXTERNAL' && !this.safeExternalUrl(model.externalUrl)) {
            throw this.error('ERR_CMS_00096', 'CMS navigation external URL is unsafe');
        }
        if (nodeType === 'CONTAINER' && (model.targetPage || model.targetRoute || model.externalUrl)) {
            throw this.error('ERR_CMS_00096', 'CMS navigation container nodes must not declare a target');
        }
        if (model.parent) await this.validateNavigationCycle(request, model);
        return true;
    },

    /** Validates declarative restriction type contracts. */
    validateRestrictionType: function (request) {
        let model = request.model || {};
        let allowedTargets = this.restrictionPolicy().targetTypes;
        if (model.targetTypes !== undefined && (!Array.isArray(model.targetTypes) || model.targetTypes.some(target => !allowedTargets.includes(target)))) {
            throw this.error('ERR_CMS_00097', 'CMS restriction type targetTypes are invalid');
        }
        if (model.propertySchema !== undefined && (!model.propertySchema || typeof model.propertySchema !== 'object' || Array.isArray(model.propertySchema))) {
            throw this.error('ERR_CMS_00097', 'CMS restriction type propertySchema must be a declarative object');
        }
        if (model.evaluator !== undefined && !this.safeLogicalKey(model.evaluator)) {
            throw this.error('ERR_CMS_00097', 'CMS restriction evaluator must be a logical backend key');
        }
        return Promise.resolve(true);
    },

    /** Validates restriction assignment targets and declarative property values. */
    validateRestriction: async function (request) {
        let model = request.model || {};
        let allowedTargets = this.restrictionPolicy().targetTypes;
        if (model.targetType && !allowedTargets.includes(model.targetType)) {
            throw this.error('ERR_CMS_00098', 'CMS restriction targetType is invalid');
        }
        if (model.mode && !['INCLUDE', 'EXCLUDE'].includes(model.mode)) {
            throw this.error('ERR_CMS_00098', 'CMS restriction mode is invalid');
        }
        if (model.properties !== undefined && (!model.properties || typeof model.properties !== 'object' || Array.isArray(model.properties))) {
            throw this.error('ERR_CMS_00098', 'CMS restriction properties must be declarative object values');
        }
        if (model.restrictionType) await this.validateReference(request, 'DefaultCmsRestrictionTypeService', { code: model.restrictionType, active: true }, 'ERR_CMS_00098', 'CMS restriction type is unavailable');
        if (model.targetType && model.targetCode) {
            await this.validateReference(request, this.restrictionTargetService(model.targetType), { code: model.targetCode, active: true }, 'ERR_CMS_00098', 'CMS restriction target is unavailable', true);
        }
        return true;
    },

    /** Validates association fields and identifies the owner reference independently of persistence. */
    componentMediaReference: function (model, policy) {
        model.slot = model.slot || 'default';
        model.mediaType = model.mediaType || 'IMAGE';
        let hasMedia = !!model.mediaCode;
        let hasMediaSet = !!model.mediaSetCode;
        if (!model.componentCode || !model.componentMediaCode || hasMedia === hasMediaSet ||
            !(policy.mediaTypes || []).includes(model.mediaType) ||
            !(policy.roles || []).includes(model.role) ||
            !Number.isInteger(Number(model.position)) || Number(model.position) < 0) {
            throw this.error('ERR_CMS_00094', 'CMS component media identity, type, role, target, or position is invalid');
        }
        if (model.localeCode && !new RegExp(policy.localePattern).test(model.localeCode)) {
            throw this.error('ERR_CMS_00094', 'CMS component media locale is invalid');
        }
        return hasMediaSet ? ['MEDIA_SET', model.mediaSetCode] : ['MEDIA', model.mediaCode];
    },

    /** Checks a Designer draft reference before its planned component has been saved. */
    validateDraftComponentMediaReference: async function (request) {
        const reference = this.componentMediaReference(request.model || {}, this.mediaReferencePolicy());
        await this.validateNMediaReference(request, ...reference);
        return true;
    },

    /** Validates one persisted component association to a Media item or Media Set. */
    validateComponentMedia: async function (request) {
        let model = request.model || {};
        let policy = this.mediaReferencePolicy();
        const reference = this.componentMediaReference(model, policy);
        await this.validateComponent(model, request);
        await this.validateNMediaReference(request, ...reference);
        let response = await SERVICE.DefaultCmsComponentMediaService.get({
            tenant: request.tenant,
            authData: request.authData,
            query: { componentCode: model.componentCode, active: true },
            searchOptions: { pageNumber: 1, pageSize: runtimeSettings.integer(policy, runtimeSettings.defaults.mediaReference, 'maximumReferencesPerComponent') + 1 }
        });
        let references = this.items(response).filter(item => item.code !== model.code);
        if (references.length >= runtimeSettings.integer(policy, runtimeSettings.defaults.mediaReference, 'maximumReferencesPerComponent') ||
            references.some(item => item.role === model.role && (item.slot || 'default') === model.slot &&
                (item.localeCode || '') === (model.localeCode || '') && Number(item.position) === Number(model.position))) {
            throw this.error('ERR_CMS_00094', 'CMS component media order is duplicated or exceeds configured bounds');
        }
        return true;
    },

    /** Validates a component-media patch by merging it with the current record. */
    validateComponentMediaUpdate: async function (request) {
        let response = await SERVICE.DefaultCmsComponentMediaService.get({
            tenant: request.tenant,
            authData: request.authData,
            query: request.query,
            searchOptions: { pageNumber: 1, pageSize: 2 }
        });
        let items = this.items(response);
        if (items.length !== 1) throw this.error('ERR_CMS_00094', 'CMS component media update target must resolve exactly one record');
        let current = items[0];
        let patch = request.model || {};
        ['code', 'componentMediaCode', 'componentCode'].forEach(property => {
            if (patch[property] !== undefined && JSON.stringify(patch[property]) !== JSON.stringify(current[property])) {
                throw this.error('ERR_CMS_00094', 'CMS component media identity is immutable');
            }
        });
        await this.validateComponentMedia(Object.assign({}, request, { model: Object.assign({}, current, patch) }));
        return true;
    },

    /** Validates the owning component is available in CMS. */
    validateComponent: async function (model, request) {
        let response = await SERVICE.DefaultCmsComponentService.get({
            tenant: request.tenant,
            authData: request.authData,
            query: { code: model.componentCode, active: true },
            searchOptions: { pageNumber: 1, pageSize: 2, sort: { versionId: -1 } }
        });
        let matches = this.items(response).filter(item => {
            let source = item && item._doc || item;
            let code = source && source.code && source.code.code || source && source.code;
            return code === model.componentCode;
        });
        // Staged CMS schemas retain immutable revisions for the same business
        // component code. A media association is valid when at least one active
        // component revision exists; requiring a single active document breaks
        // valid release upgrades and prevents media publication.
        if (matches.length < 1) throw this.error('ERR_CMS_00094', 'CMS component for media association is unavailable');
        return true;
    },

    /** Validates media identity through media-owned reference lookup. */
    validateNMediaReference: async function (request, referenceType, referenceCode) {
        const policy = this.mediaReferencePolicy();
        const local = !policy.targetAuthority ||
            SERVICE.DefaultModuleService?.isCurrentRuntimeAuthority?.(policy.targetAuthority) === true;
        const enterprise = request.authData?.entCode || request.authData?.enterpriseCode;
        const matches = value => value && value.referenceType === referenceType && value.code === referenceCode &&
            (!value.enterpriseCode || value.enterpriseCode === enterprise);
        if (local && typeof SERVICE.DefaultMediaReferenceLookupService?.validateInternal === 'function') {
            let result = await SERVICE.DefaultMediaReferenceLookupService.validateInternal({
                tenant: request.tenant,
                authData: request.authData,
                body: { referenceType: referenceType, referenceCode: referenceCode }
            });
            if (matches(result)) return true;
        } else if (SERVICE.DefaultModuleService && SERVICE.DefaultModuleService.invokeModule &&
            typeof NODICS !== 'undefined' && NODICS.getInternalAuthToken) {
            let token = NODICS.getInternalAuthToken(request.tenant);
            if (!token) throw this.error('ERR_CMS_00094', 'Media service token is unavailable');
            let result = await SERVICE.DefaultModuleService.invokeModule({
                secureTransport: { required: true },
                followRedirects: false,
                local: false,
                moduleName: runtimeSettings.text(policy, runtimeSettings.defaults.mediaReference, 'moduleName'),
                connectionName: policy.connectionName,
                targetAuthority: policy.targetAuthority,
                apiVersion: runtimeSettings.text(policy, runtimeSettings.defaults.mediaReference, 'apiVersion'),
                apiName: runtimeSettings.text(policy, runtimeSettings.defaults.mediaReference, 'apiName'),
                methodName: 'POST',
                tenant: request.tenant,
                requestBody: { referenceType: referenceType, referenceCode: referenceCode },
                timeoutMs: runtimeSettings.integer(policy, runtimeSettings.defaults.mediaReference, 'requestTimeoutMs'),
                maxAttempts: runtimeSettings.integer(policy, runtimeSettings.defaults.mediaReference, 'maximumAttempts'),
                header: { Authorization: 'Bearer ' + token },
                responseSelector: response => response && (response.data || response.result)
            });
            if (matches(result)) return true;
        }
        throw this.error('ERR_CMS_00094', 'media reference is unavailable for CMS component media');
    },

    /** Extracts generated-service result items. */
    items: function (response) {
        return response && Array.isArray(response.result) ? response.result : [];
    },

    /** Validates a generated-service reference; only a declared pre-write empty lookup may defer import. */
    validateReference: async function (request, serviceName, query, code, message, optionalWhenServiceMissing, preWriteDependency) {
        let service = serviceName && typeof SERVICE !== 'undefined' && SERVICE ? SERVICE[serviceName] : null;
        if (!service || typeof service.get !== 'function') {
            if (optionalWhenServiceMissing) return true;
            throw this.error(code, message);
        }
        if (!query || Object.keys(query).some(key => query[key] === undefined || query[key] === null || query[key] === '')) {
            throw this.error(code, message);
        }
        let criteria = Object.assign({}, query);
        let response = await service.get({
            tenant: request.tenant,
            authData: request.authData,
            options: Object.assign({}, request.options || {}, { recursive: false }, preWriteDependency ? { skipItemCache: true } : {}),
            query: query,
            searchOptions: { pageNumber: 1, pageSize: 2, sort: { versionId: -1 } }
        });
        if (preWriteDependency === true && response && (
            /^ERR_/u.test(String(response.code || '')) || response.success === false || response.error ||
            Number(response.responseCode || response.statusCode || 0) >= 400 ||
            Array.isArray(response.errors) && response.errors.length > 0
        )) throw this.error(code, message);
        let matches = this.items(response).filter(item => Object.keys(criteria).every(key => {
            let source = item && item._doc || item;
            let actual = source && source[key] && source[key].code || source && source[key];
            let expected = criteria[key] && criteria[key].code || criteria[key];
            return actual === expected;
        }));
        // Staged CMS schemas retain multiple immutable revisions with the same
        // business code. A reference is valid when at least one active exact
        // revision exists; the descending version sort keeps lookup behavior
        // deterministic without requiring an unversioned duplicate count of one.
        if (matches.length < 1) {
            let error = this.error(code, message);
            // Do not reinterpret access/provider failures, malformed responses or
            // mismatched records as proof that an unapplied dependency can retry.
            // Native generated reads carry SUC_FIND_00000, not a separate HTTP
            // status. If a transport adds statuses, each must confirm success.
            if (preWriteDependency === true && response && response.code === 'SUC_FIND_00000' &&
                response.count === 0 && Array.isArray(response.result) && response.result.length === 0 &&
                [response.responseCode, response.statusCode].every(status => status === undefined ||
                    Number(status) >= 200 && Number(status) < 300)) {
                error.metadata = Object.assign({}, error.metadata || {}, {
                    importRetry: { kind: 'DEPENDENCY', writeOutcome: 'NOT_APPLIED' }
                });
            }
            throw error;
        }
        return true;
    },

    /** Follows navigation parents to reject cycles when the navigation service is available. */
    validateNavigationCycle: async function (request, model) {
        let service = typeof SERVICE !== 'undefined' && SERVICE ? SERVICE.DefaultCmsNavigationNodeService : null;
        if (!service || typeof service.get !== 'function' || !model.code) return true;
        let seen = new Set([model.code]);
        let parent = model.parent;
        let depth = 0;
        const maxDepth = runtimeSettings.integer(this.navigationPolicy(), runtimeSettings.defaults.navigation, 'maxParentDepth');
        while (parent) {
            if (seen.has(parent)) throw this.error('ERR_CMS_00096', 'CMS navigation node parent cycle is invalid');
            seen.add(parent);
            if (++depth > maxDepth) throw this.error('ERR_CMS_00096', 'CMS navigation tree exceeds configured parent depth');
            let response = await service.get({
                tenant: request.tenant,
                authData: request.authData,
                options: Object.assign({}, request.options || {}, { recursive: false }),
                query: { code: parent, active: true },
                searchOptions: { pageNumber: 1, pageSize: 2 }
            });
            let next = this.items(response)[0];
            parent = next && next.parent;
        }
        return true;
    },

    /** Returns whether a value is a safe logical backend key. */
    safeLogicalKey: function (value) {
        return typeof value === 'string' && new RegExp(this.rendererPolicy().keyPattern).test(value) &&
            !this.rendererPolicy().prohibitedSchemes.some(scheme => value.toLowerCase().startsWith(scheme));
    },

    /** Returns whether an external URL is permitted for navigation authoring. */
    safeExternalUrl: function (value) {
        if (typeof value !== 'string') return false;
        try {
            let parsed = new URL(value);
            return ['https:', 'http:'].includes(parsed.protocol) && !!parsed.hostname;
        } catch (error) {
            return false;
        }
    },

    /** Maps restriction target types to generated CMS services. */
    restrictionTargetService: function (targetType) {
        return {
            PAGE: 'DefaultCmsPageService',
            COMPONENT: 'DefaultCmsComponentService',
            SLOT: 'DefaultCmsSlotDefinitionService',
            NAVIGATION: 'DefaultCmsNavigationNodeService',
            ROUTE: 'DefaultCmsPageRouteService'
        }[targetType];
    },

    /** Returns the effective layered renderer policy. */
    rendererPolicy: function () {
        let configured = typeof CONFIG !== 'undefined' && CONFIG.get ? (CONFIG.get('cms') || {}).renderer : {};
        return Object.assign({}, runtimeSettings.defaults.renderer, configured || {});
    },

    /** Returns effective layered CMS component-media policy. */
    mediaReferencePolicy: function () {
        let configured = typeof CONFIG !== 'undefined' && CONFIG.get ? (CONFIG.get('cms') || {}).mediaReference : {};
        return { ...runtimeSettings.defaults.mediaReference, ...configured,
            mediaTypes: runtimeSettings.schemaSelection('cmsComponentMedia', 'mediaType', configured?.mediaTypes) };
    },

    /** Returns effective layered CMS navigation policy. */
    navigationPolicy: function () {
        let configured = typeof CONFIG !== 'undefined' && CONFIG.get ? (CONFIG.get('cms') || {}).navigation : {};
        return { ...runtimeSettings.defaults.navigation, ...configured };
    },

    /** Returns effective layered CMS restriction policy. */
    restrictionPolicy: function () {
        let configured = typeof CONFIG !== 'undefined' && CONFIG.get ? (CONFIG.get('cms') || {}).restrictions : {};
        return { ...configured,
            targetTypes: runtimeSettings.schemaSelection('cmsRestriction', 'targetType', configured?.targetTypes) };
    },

    /** Creates a stable CMS contract error. */
    error: function (code, message) {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message);
        error.code = error.code || code;
        return error;
    }
};
