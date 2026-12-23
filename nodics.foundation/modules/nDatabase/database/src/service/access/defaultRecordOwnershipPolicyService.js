/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module database/service/access/DefaultRecordOwnershipPolicyService
 * @description Applies schema-declared record ownership constraints to the
 * existing generated CRUD request before persistence. Later modules may
 * override this service or schema ownership metadata without changing core.
 * @layer service
 * @owner database
 * @override A later active module can extend DefaultRecordOwnershipPolicyService through the service loader using the same artifact name.
 */
const { excludesHumanEligibilityByServiceGroup } = require('../../../../../nAuth/src/utils/utils');

module.exports = {
    /** Returns ownership metadata from the effective layered schema. */
    getPolicy: function (request) {
        return request.schemaModel && request.schemaModel.rawSchema && request.schemaModel.rawSchema.ownership || {};
    },
    /** Resolves the stable authenticated principal identifier. */
    getActor: function (authData) {
        authData = authData || {};
        return authData.loginId || authData.serviceId || authData.sub || authData.code || authData.userId || authData.uid || authData.email;
    },
    /** Resolve only active group ancestry. An unhydrated group cannot add a parent.
     * @param {Object} auth Verified principal context.
     * @returns {string[]} Active subject and bypass group codes.
     */
    groupCodes: function (auth) {
        const groups = Array.isArray(auth.userGroups) ? auth.userGroups : [];
        const router = typeof SERVICE !== 'undefined' && SERVICE.DefaultSecuredRequestPipelineService;
        if (router?.getEffectiveUserGroupCodes) return router.getEffectiveUserGroupCodes(groups);
        return groups.filter(group => group?.active !== false)
            .map(group => typeof group === 'string' ? group : group?.code).filter(Boolean);
    },
    /** Determines whether trusted system or configured groups bypass ownership. */
    shouldBypass: function (request, policy) {
        let authData = request.authData || request.autData || {};
        const groups = this.groupCodes(authData);
        // A subject stays a subject even when a supplemental group is present.
        if (policy.principalTypes?.includes(authData.principalType) ||
            policy.subjectGroups?.some(group => groups.includes(group))) return false;
        if (authData.isSystem === true && !authData.tokenType && !authData.principalType &&
            !request.httpRequest && !request.router) return true;
        if (authData.tokenType === 'access' || ['human', 'customer'].includes(authData.principalType))
            return groups.some(group => !excludesHumanEligibilityByServiceGroup([group]) && policy.bypassGroups?.includes(group));
        return groups.some(group => (policy.bypassGroups || []).includes(group));
    },
    /** Determines whether ownership applies to the current principal and schema. */
    isApplicable: function (request, policy) {
        if (policy.enabled !== true || this.shouldBypass(request, policy)) return false;
        let authData = request.authData || request.autData || {};
        if (!policy.principalTypes || policy.principalTypes.length === 0) return true;
        let groups = this.groupCodes(authData);
        if ((policy.subjectGroups || []).some(group => groups.includes(group))) return true;
        return Boolean(authData.principalType && policy.principalTypes.includes(authData.principalType));
    },
    /** Preserve owner and creation attribution across plain or operator updates; stamp the authenticated editor. */
    stampOwnedUpdate: function (model, ownerProperty, actor) {
        if (!model || typeof model !== 'object' || Array.isArray(model))
            throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Invalid owned record update');
        const protectedFields = new Set([ownerProperty, 'ownerType', 'createdBy', 'updatedBy']);
        const protectedPath = path => typeof path === 'string' && (protectedFields.has(path.split('.')[0]) ||
            path === ownerProperty || path.startsWith(ownerProperty + '.') || ownerProperty.startsWith(path + '.'));
        let operatorUpdate = false;
        for (const [key, value] of Object.entries(model)) {
            if (!key.startsWith('$')) {
                if (protectedPath(key)) delete model[key];
                continue;
            }
            operatorUpdate = true;
            if (!value || typeof value !== 'object' || Array.isArray(value))
                throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Invalid owned record update');
            for (const field of Object.keys(value)) {
                if (protectedPath(field) || (key === '$rename' && protectedPath(value[field]))) delete value[field];
            }
            if (!Object.keys(value).length) delete model[key];
        }
        if (operatorUpdate) {
            model.$set = Object.assign({}, model.$set, { updatedBy: actor });
        } else {
            model.updatedBy = actor;
        }
    },
    /**
     * Applies create attribution or owner-scoped query constraints.
     * @returns {Promise<boolean>} Resolves when the request is safely constrained.
     */
    enforce: function (request, operation) {
        try {
            let policy = this.getPolicy(request);
            if (!this.isApplicable(request, policy)) return Promise.resolve(true);
            let authData = request.authData || request.autData || {};
            if ((authData.tenant && request.tenant && authData.tenant !== request.tenant) ||
                (authData.entCode && authData.enterpriseCode && authData.entCode !== authData.enterpriseCode))
                throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Owned record context mismatch');
            let actor = this.getActor(authData);
            if (!actor) return Promise.reject(new CLASSES.NodicsError('ERR_AUTH_00003', 'Authenticated principal is required for owned records'));
            let ownerProperty = policy.ownerProperty || 'ownerId';
            if (operation === 'create') {
                let models = request.models || [request.model];
                models.filter(Boolean).forEach(model => {
                    if (model[ownerProperty] && model[ownerProperty] !== actor) throw new CLASSES.NodicsError('ERR_AUTH_00003', 'Record ownership cannot be assigned to another principal');
                    model[ownerProperty] = actor;
                    model.ownerType = authData.principalType;
                    model.createdBy = actor;
                    model.updatedBy = actor;
                });
            } else {
                if (operation === 'remove' && (!request.query || Object.keys(request.query).length === 0)) {
                    if (request.codes && request.codes.length > 0) request.query = { code: { $in: request.codes } };
                    else if (request.ids && request.ids.length > 0) request.query = { _id: { $in: request.ids.map(id => SERVICE.DefaultDatabaseConfigurationService.toObjectId(request.schemaModel, id)) } };
                }
                request.query = Object.assign({}, request.query || {}, { [ownerProperty]: actor });
                if (operation === 'update') {
                    request.model = request.model || {};
                    this.stampOwnedUpdate(request.model, ownerProperty, actor);
                }
            }
            return Promise.resolve(true);
        } catch (error) {
            return Promise.reject(error);
        }
    }
};
