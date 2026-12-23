/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';

/**
 * @module nService/service/authentication/defaultRuntimeRemoteScopeService
 * @description Resolve technical destinations for local dispatch and Profile's deployment checks. No grant is issued here.
 * @layer service
 * @owner nService
 * @override A deployment can narrow candidates. Only current Profile assignments authorize them.
 */
const fs = require('node:fs');
const path = require('node:path');
const { clientRequests } = require('../../utils/utils');

module.exports = {
    /** Read only ordinary owner files selected by the installed Framework graph, never paths from a deployment property. */
    source: function (directory, relative) {
        if (!directory) return;
        if (!['src/utils/utils.js', 'src/router/routers.js'].includes(relative))
            throw new Error('Unknown integration source');
        const file = path.join(directory, relative);
        const entry = fs.lstatSync(file, { throwIfNoEntry: false });
        if (!entry) return;
        if (!entry.isFile() || fs.realpathSync(file) !== file) throw new Error('Invalid integration owner source');
        return require(file);
    },

    /** Read a selected namespace only from the unique remote Framework owner that contributes it. */
    contribution: function (property, selections = [], read, eligible) {
        const parts = property.split('.');
        if (!Array.isArray(selections)) throw new Error('Invalid runtime configuration selectors');
        const matching = selections.filter(item => item?.namespace === parts[0] &&
            (item.path === undefined || (Array.isArray(item.path) && item.path.length > 0 &&
                item.path.every((part, index) => part === parts[index + 1]))));
        if (matching.length > 1) throw new Error('Ambiguous integration target for ' + property);
        const name = matching[0]?.moduleName;
        if (!name || !eligible(name)) return;
        const target = read(name, property);
        if (target?.moduleName !== name || target.targetAuthority?.publication !== 'OPERATIONAL')
            throw new Error('Unexpected integration target for ' + property);
        return eligible(name, target.targetAuthority) ? target : undefined;
    },

    /** Check reachability only. This employee permission must never enter a service token. */
    acceptsEmployee: function (name, route, receivers) {
        if (!receivers?.length || route?.method !== 'POST' || route.secured !== true ||
            route.active === false || !route.authTokenTypes?.includes('access') || !route.permission) return false;
        const admission = require('../../../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
        const same = require('node:util').isDeepStrictEqual;
        return receivers.every(peer => {
            const matches = Object.values(peer.routers[name] || {}).flatMap(group => Object.values(group || {}))
                .filter(candidate => candidate?.method === route.method && candidate.key === route.key);
            const [selected] = matches;
            if (matches.length !== 1 || selected.active === false ||
                !['controller', 'operation', 'secured', 'authTokenTypes', 'accessGroups', 'permission', 'apiExposure']
                    .every(field => same(selected[field], route[field]))) return false;
            const category = typeof route.apiExposure === 'string' ? route.apiExposure : route.apiExposure?.category;
            return category ? admission.isApiExposureEnabled(category, {
                requireAdmission: route.apiExposure?.requireAdmission === true, route: selected
            }, { get: peer.read }) : !route.apiExposure?.requireAdmission;
        });
    },

    /** Read a named baseline on the selected owner without importing an accelerator into a generic client. */
    ownerRoute: function (directory, name, group, operation) {
        const router = this.source(directory, 'src/router/routers.js')?.[name];
        const entries = router && Object.hasOwn(router, group) && router[group];
        if (!entries || !Object.hasOwn(entries, operation)) return undefined;
        const { key, method, secured, authTokenTypes, active, operation: action } = entries[operation];
        return { key, method, secured, authTokenTypes: authTokenTypes?.slice(), active, operation: action };
    },

    /** Resolve an exact client method. A multi-purpose endpoint requires the owner's specific selector. */
    permissions: function (name, directory, routes, read, receivers, admitted) {
        const original = this.source(directory, 'src/router/routers.js')?.[name];
        const admission = require('../../../../nRouter/src/service/request/defaultRequestHandlerPipelineService');
        const find = (router, key, method) => Object.values(router || {}).flatMap(group => Object.values(group || {}))
            .filter(item => item?.key === key && item.method === method);
        const result = new Set();
        let selectedAny = false;
        for (const operation of routes) {
            const { apiName: key, methodName: method = 'POST', permissionPath } =
                typeof operation === 'string' ? { apiName: operation } : operation;
            const invalid = () => new Error('Invalid service route for ' + name + ' ' + key);
            const route = find(original, key, method);
            if (route.length !== 1 || !['GET', 'POST'].includes(method)) throw invalid();
            const [baseline] = route;
            const permission = (entry, get) => {
                if (!entry || entry.secured !== true || !Array.isArray(entry.authTokenTypes) ||
                    !entry.authTokenTypes.includes('service')) throw invalid();
                const codes = [entry.permission, ...[].concat(entry.permissions || [])].filter(value => value !== undefined);
                if (entry.permissionConfig && entry.permissionConfig !== 'authSecurity.internalToken.routePermission')
                    codes.push(get(entry.permissionConfig));
                if (!codes.length && entry.permissionConfig === 'authSecurity.internalToken.routePermission') return;
                const code = permissionPath ? get(permissionPath) : codes.length === 1 && codes[0];
                if (!codes.includes(code) || typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9_.:-]{0,191}$/.test(code)) throw invalid();
                return code;
            };
            if (baseline.active === false) throw invalid();
            const expected = permission(baseline, path => read(name, path));
            if (receivers && !receivers.length) throw invalid();
            const eligible = (receivers || []).every(peer => {
                const matches = find(peer.routers[name], key, method);
                if (!matches.length || matches[0].active === false) return false;
                const [selected] = matches;
                if (baseline.permissionConfig?.endsWith('.permission') &&
                    peer.read(baseline.permissionConfig.replace(/\.permission$/, '.enabled')) === false) return false;
                if (selected.permissionConfig !== baseline.permissionConfig ||
                    (selected.permissionConfig === 'authSecurity.internalToken.routePermission' &&
                        peer.read(selected.permissionConfig) !== require('../../../../nAuth/config/properties').authSecurity.internalToken.routePermission)) throw invalid();
                if (matches.length !== 1 || selected.controller !== baseline.controller ||
                    selected.operation !== baseline.operation || permission(selected, peer.read) !== expected ||
                    !require('node:util').isDeepStrictEqual(selected.apiExposure, baseline.apiExposure)) throw invalid();
                const category = typeof selected.apiExposure === 'string' ? selected.apiExposure : selected.apiExposure?.category;
                return category ? admission.isApiExposureEnabled(category, {
                    requireAdmission: selected.apiExposure?.requireAdmission === true, route: selected
                }, { get: peer.read }) : !selected.apiExposure?.requireAdmission;
            });
            if (!eligible) continue;
            admitted?.(operation, expected);
            if (expected) result.add(expected);
            selectedAny = true;
        }
        if (!selectedAny) return null;
        return [...result].sort();
    },

    /** Project an ordered candidate list and the narrower owner evidence usable once during private Profile Init. */
    project: function (runtime, assignments, context, read, directory, metadata = {}) {
        const owners = assignments.filter(row => row.projectCode === runtime.projectCode && row.environment === runtime.environment);
        const local = name => runtime.modules.includes(name) && !runtime.remoteModules.includes(name) &&
            !owners.some(row => row.moduleName === name && row.publication === runtime.publication && row.server !== runtime.server);
        const available = (name, publication = 'OPERATIONAL', authority = {}) => {
            const matches = owners.filter(row => row.moduleName === name && row.publication === publication);
            return matches.length === 1 && matches[0].server !== runtime.server && !local(name) &&
                (authority.server === undefined || authority.server === matches[0].server) &&
                (authority.environment === undefined || authority.environment === runtime.environment);
        };
        const targets = new Set();
        const calls = [];
        const add = (name, publication, route, caller) => {
            if (!['OPERATIONAL', 'STAGED'].includes(publication)) throw new Error('Invalid integration publication');
            if (available(name, publication)) calls.push({ name, publication, route, caller });
        };
        if (local('nService')) {
            const profile = read('profileModuleName', context.readModuleProperty('config', 'profileModuleName'));
            if (profile === 'profile' && available(profile)) targets.add(profile);
            const registration = { ...context.readModuleProperty('nService', 'backofficeRegistration'),
                ...read('backofficeRegistration', {}) };
            if (registration.enabled === true && registration.moduleName === 'backoffice' && available(registration.moduleName))
                targets.add(registration.moduleName);
        }
        const startup = new Set(targets);
        const registry = () => require(
            '../../../../../../nodics.process/modules/workflow/src/service/operation/defaultProcessActionAdapterRegistryService'
        );
        const reviewedActions = (placements, claim) =>
            registry().reviewedRemoteTargets(context.readModuleProperty, placements, metadata.receivers, claim);
        if (local('workflow') && metadata.setting?.('process.actionAdapters.enabled') !== false) {
            for (const target of reviewedActions(owners.filter(row => available(row.moduleName, row.publication) &&
                (!metadata.kind || metadata.kind(row.moduleName) === 'capability') &&
                (!metadata.entry || (metadata.entry(row.moduleName) && directory(row.moduleName))))))
                add(target.name, target.publication, target.apiName);
        }
        // Project pure client builders from active local modules before starting any service.
        if (local('profile') || available('profile')) {
            const callers = runtime.modules.filter(name => local(name) && directory(name) &&
                (!metadata.entry || metadata.entry(name))).sort();
            const process = owners.find(row => row.moduleName === 'workflow' && row.publication === 'OPERATIONAL');
            const discovery = {
                local,
                available,
                contributions: metadata.contributions || [],
                // A receiver may need independent proof for a callback. Check the actual local
                // operation on every replica. Its inbound duty never enters the outbound scope.
                // Check an owner switch on each selected peer without copying its default to the client.
                receiverEnabled: (name, property) => {
                    const placements = owners.filter(row => row.moduleName === name && row.publication === 'OPERATIONAL');
                    if (placements.length !== 1) return false;
                    const replicas = metadata.receivers?.(placements[0]);
                    return !!replicas?.length && replicas.every(peer => peer.read(property) === true);
                },
                ownerRoute: (name, group, operation) => this.ownerRoute(directory(name), name, group, operation),
                acceptsEmployee: (name, route) => local(name) &&
                    this.acceptsEmployee(name, route, metadata.receivers?.(runtime)),
                accepts: (name, route) => {
                    if (!local(name) || !directory(name) || !route?.key || route.method !== 'POST') return false;
                    return this.permissions(name, directory(name), [route.key], context.readModuleProperty,
                        metadata.receivers?.(runtime)) !== null;
                },
                setting: (owner, namespace, path) => {
                    if (metadata.setting) return metadata.setting(namespace + '.' + path);
                    const overrides = read?.(namespace, {});
                    const parts = path.split('.');
                    const value = parts.reduce((parent, part) => parent?.[part], overrides);
                    if (value !== undefined) return value;
                    return context.readModuleProperty(owner, [namespace, ...parts], { optionalProperty: true });
                },
                // Reverse proof is available only to the selected action receiver. Its owner still
                // chooses whether the client consumes a claim and supplies the exact authority.
                callback: (name, operation, reviewRoute) => {
                    if (!available('workflow') || !callers.includes(name) ||
                        (metadata.kind && metadata.kind(name) !== 'capability') ||
                        metadata.receivers?.(process)?.some(peer => peer.read('process.actionAdapters.enabled') === false))
                        return false;
                    const placements = owners.filter(row => row.moduleName === name && row.publication === runtime.publication);
                    if (placements.length !== 1 || placements[0].server !== runtime.server) return false;
                    if (reviewRoute) {
                        return registry().consumesReviewClaim(context.readModuleProperty, placements[0],
                            metadata.receivers?.(runtime), operation, reviewRoute) && discovery.accepts(name, reviewRoute);
                    }
                    return reviewedActions(placements, operation || true).some(action =>
                        discovery.accepts(name, { key: action.apiName, method: 'POST' }));
                },
                // Use the same active capability metadata as publication at execution time.
                capabilityProperty: (name, property) => {
                    if (!callers.includes(name) || metadata.kind?.(name) !== 'capability') return undefined;
                    return context.readModuleProperty(name, property, { optionalProperty: true });
                },
                contribution: property => {
                    const owner = this.contribution(property, metadata.contributions, context.readModuleProperty,
                        (name, pin) => available(name, 'OPERATIONAL', pin) && directory(name));
                    if (!owner || !metadata.setting) return owner;
                    const effective = metadata.setting(property);
                    if (effective?.moduleName !== owner.moduleName || effective.targetAuthority?.publication !== 'OPERATIONAL' ||
                        !available(owner.moduleName, 'OPERATIONAL', effective.targetAuthority)) return;
                    if (['apiName', 'apiPrefix'].some(key => owner[key] !== effective[key]))
                        throw new Error('Unexpected integration operation for ' + property);
                    return effective;
                },
            };
            for (const caller of callers) {
                const clients = this.source(directory(caller), 'src/utils/utils.js');
                for (const operation of clientRequests(clients, runtime.publication, discovery)) {
                    const { moduleName: name, publication = 'OPERATIONAL', apiName } = operation;
                    if (!available(name, publication)) continue;
                    if (operation.authority) {
                        const binding = metadata.setting ? metadata.setting(operation.authority) :
                            context.readModuleProperty(caller, operation.authority);
                        if (!binding) continue;
                        const authority = binding?.targetAuthority || binding;
                        if (authority?.publication !== publication || (binding.moduleName !== undefined && binding.moduleName !== name))
                            throw new Error('Unexpected integration target for ' + caller);
                        if (!available(name, publication, authority)) continue;
                    }
                    if (typeof apiName !== 'string' || !apiName.startsWith('/'))
                        throw new Error('Invalid service operation for ' + caller);
                    add(name, publication, operation, caller);
                }
            }
        }
        for (const call of calls) targets.add(call.name);
        const selection = runtime.identity.remoteModules;
        if (selection !== undefined && (!Array.isArray(selection) || selection.some(name => typeof name !== 'string' ||
            !/^[A-Za-z][A-Za-z0-9_.-]{0,127}$/.test(name)) || new Set(selection).size !== selection.length)) {
            throw new Error('Invalid remote module selection');
        }
        // Sort a detached selection. Never change the active module graph or a customer's narrower selection.
        const names = (selection === undefined ? [...targets] : selection.filter(name => targets.has(name))).sort();
        const integrations = [];
        for (const name of names) {
            const required = calls.filter(call => call.name === name);
            if (!required.length || !directory(name)) continue;
            if (new Set(required.map(call => call.publication)).size !== 1) throw new Error('Conflicting service publications');
            const routes = [...new Set(required.map(call => call.route))];
            const receiver = owners.find(row => row.moduleName === name && row.publication === required[0].publication);
            const permissions = this.permissions(name, directory(name), routes, context.readModuleProperty,
                metadata.receivers?.(receiver), (operation, permission) => {
                    // A sibling route on the same target cannot qualify this caller. Keep only
                    // verified client identities and operation coordinates off the signed scope.
                    const call = required.find(item => item.route === operation);
                    if (call?.caller && metadata.receivers && permission) metadata.admitClient?.({
                        caller: call.caller, target: name, receiver: receiver.server, publication: receiver.publication,
                        method: operation.methodName || 'POST', key: operation.apiName, permission
                    });
                });
            if (permissions) integrations.push({ name, permissions });
            else if (!startup.has(name)) targets.delete(name);
        }
        return { names: names.filter(name => targets.has(name)), startup: names.filter(name => startup.has(name)), integrations };
    }
};
