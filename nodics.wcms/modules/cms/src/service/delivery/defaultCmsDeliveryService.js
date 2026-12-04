/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const _ = require('lodash');

/**
 * @module cms/service/delivery/defaultCmsDeliveryService
 * @description Resolves a bounded, tenant-aware, client-safe CMS page graph using generated CMS schema services.
 * @layer service
 * @owner cms
 * @override Later modules may replace individual methods to customize routing, projection, or graph resolution.
 */
const localizationOwner = require('../localization/defaultCmsContentLocalizationService');

const deliveryDefaults = require('../../../config/properties').cms.delivery;

module.exports = {
    /** Recognizes the only immutable mode supported by CMS delivery. */
    isImmutableDelivery: function (entries) {
        return Array.isArray(entries) && entries.length === 1 && entries[0] === 'IMMUTABLE';
    },
    /** Initializes the delivery service lifecycle. */
    init: function () { return Promise.resolve(true); },
    /** Completes the delivery service lifecycle. */
    postInit: function () { return Promise.resolve(true); },

    /** Admits the exact immutable delivery mode on a participating publication receiver. */
    validateImmutableDeliverySelection: function ({ entries }) {
        const role = CONFIG.get('runtimeRole')?.publication;
        return ['STAGED', 'ONLINE'].includes(role) && CONFIG.get('cms')?.publication?.runtimeRole === role &&
            this.isImmutableDelivery(entries);
    },

    /** Reads the exact local deployment decision before selecting any delivery storage. */
    immutableDelivery: async function (request) {
        const policy = CONFIG.get('cms')?.publication || {};
        if (typeof NODICS === 'undefined' || !NODICS.getModule?.('cms') ||
            !['STAGED', 'ONLINE'].includes(policy.runtimeRole)) return policy.enabled === true;
        const { tenant } = request;
        if (!tenant || (request.authData?.tenant !== undefined && request.authData.tenant !== tenant))
            throw this.error('ERR_CMS_00090', 'Publication delivery tenant is unavailable');
        try {
            const owner = SERVICE.DefaultRuntimeReceiverApprovalService;
            const scope = owner.scope(tenant, 'cms', 'immutableDelivery');
            const approval = await owner.read(scope);
            if (tenant !== request.tenant || owner.scope(tenant, 'cms', 'immutableDelivery').code !== scope.code)
                throw new Error('Publication selection changed');
            if (!approval) {
                if (policy.enabled != null || policy.runtimeRole !== 'ONLINE') return policy.enabled === true;
                const requiresDecision = await owner.requiresOwnOnlineDecision(scope);
                if (tenant !== request.tenant || typeof requiresDecision !== 'boolean') throw new Error();
                if (!requiresDecision) return false;
            } else if (policy.enabled !== false && approval.status === 'APPROVED' &&
                this.isImmutableDelivery(approval.entries)) return true;
        } catch (_) {
            throw this.error('ERR_CMS_00090', 'Publication delivery selection is unavailable');
        }
        // A revoked selection does not fall back to mutable authoring content.
        throw this.error('ERR_CMS_00090', 'Immutable publication delivery is disabled');
    },

    /** Resolves one route into a versioned client-safe page graph. */
    resolvePage: async function (request) {
        let context = this.normalizeContext(request);
        let accessMode = this.resolveAccessMode(request);
        let composition = this.employeeCompositionScope(request, context, accessMode);
        if (await this.immutableDelivery(request)) return this.resolvePublishedManifest(request, context, accessMode, composition);
        if (composition) throw this.error('ERR_CMS_00090', 'shared composition requires Online publication');
        let route = await this.resolveRoute(request, context, accessMode);
        if (route.routeType === 'REDIRECT') {
            return { result: { contractVersion: 1, type: 'REDIRECT', path: context.path, redirectPath: route.redirectPath } };
        }
        let pageCode = this.codeOf(route.page);
        let page = await this.getSingle(SERVICE.DefaultCmsPageService, request, { code: pageCode, active: true }, 'ERR_CMS_00088');
        let templateCode = this.codeOf(page.template);
        let template = templateCode ? await this.getSingle(SERVICE.DefaultCmsPageTemplateService, request,
            { code: templateCode, active: true }, 'ERR_CMS_00089') : undefined;
        let graph = await this.resolveGraph(request, [page.code], accessMode, context.locale);
        return {
            result: {
                contractVersion: 1,
                site: context.site,
                path: context.path,
                locale: context.locale,
                channel: context.channel,
                page: this.documentationPageHeadings(this.projectPage(page, template, graph[page.code] || []))
            }
        };
    },

    /** Proves a stable public Online page for governed knowledge ingestion, without exposing private manifests or accepting an authenticated access override. */
    publishedKnowledge: async function (request) {
        const publication = (CONFIG.get('cms') || {}).publication || {};
        if (publication.runtimeRole !== 'ONLINE' || !await this.immutableDelivery(request))
            throw this.error('ERR_CMS_00090', 'Published knowledge requires Online delivery');
        const context = this.normalizeContext(request);
        const publicRequest = { ...request, router: { ...request.router, publicAccess: true },
            delivery: { ...context, accessMode: 'PUBLIC' } };
        const read = async () => {
            const value = (await this.resolvePublishedManifest(publicRequest, context, 'PUBLIC', undefined, true)).result;
            if (!value || value.accessMode !== 'PUBLIC' || !value.page || !Array.isArray(value.page.components) ||
                ['site','path','locale','channel'].some(key => value[key] !== context[key]))
                throw this.error('ERR_CMS_00091', 'Public publication scope is invalid');
            const json = JSON.stringify(value);
            const maximum = this.settings().maximumKnowledgePageBytes;
            if (!Number.isSafeInteger(maximum) || maximum < 1 || Buffer.byteLength(json) > maximum)
                throw this.error('ERR_CMS_00091', 'Published page exceeds knowledge delivery bounds');
            return { value, digest: require('node:crypto').createHash('sha256').update(json).digest('hex') };
        };
        const first = await read(), current = await read();
        if (first.digest !== current.digest) throw this.error('ERR_CMS_00090', 'Publication changed during the read');
        return { result: { contractVersion: 1, scope: context,
            publication: { state: 'ONLINE', accessMode: 'PUBLIC', contentDigest: current.digest }, content: current.value } };
    },

    /** Resolves the requested CMS delivery access boundary. */
    resolveAccessMode: function (request) {
        if (request.router && request.router.publicAccess === true &&
            !(request.authData && request.authData.tokenType === 'storefront_context')) return 'PUBLIC';
        let accessMode = String(request.delivery && request.delivery.accessMode || 'AUTHENTICATED').toUpperCase();
        return ['PUBLIC', 'AUTHENTICATED', 'CUSTOMER'].includes(accessMode) ? accessMode : 'AUTHENTICATED';
    },

    /** Resolves an exact locale route before the configured legacy default route. */
    resolveRoute: async function (request, context, accessMode) {
        let localization = this.localizationPolicy(request.tenant);
        let locales = [context.locale];
        if (localization.legacyRouteLocale && localization.legacyRouteLocale !== context.locale) locales.push(localization.legacyRouteLocale);
        for (let locale of locales) {
            let models = await this.getMany(SERVICE.DefaultCmsPageRouteService, request, {
                site: context.site, path: context.path, locale: locale, channel: context.channel,
                deliveryState: 'ONLINE', accessMode: accessMode, active: true
            });
            if (models.length > 1) throw this.error('ERR_CMS_00087', 'content identity is ambiguous');
            if (models.length === 1) return models[0];
        }
        throw this.error('ERR_CMS_00087', 'content was not found');
    },

    /** Resolves delivery exclusively through the configured immutable Online manifest authority. */
    resolvePublishedManifest: async function (request, context, accessMode, composition, requirePublicProof = false) {
        const read = (kind, service, query, code) => composition
            ? this.readEmployeeCompositionRecord(kind, composition, query, code)
            : this.getSingle(service, request, query, code);
        let pointer = await read('pointer', SERVICE.DefaultCmsOnlinePublicationPointerService, {
            site: context.site, path: context.path, locale: context.locale, channel: context.channel,
            accessMode: accessMode, active: true
        }, 'ERR_CMS_00090');
        if (composition && (typeof pointer.manifestCode !== 'string' || !pointer.manifestCode || pointer.manifestCode.length > 256)) {
            throw this.error('ERR_CMS_00091', 'shared composition manifest pin is invalid');
        }
        let manifest = await read('manifest', SERVICE.DefaultCmsPublicationManifestService,
            { code: pointer.manifestCode, active: true }, 'ERR_CMS_00091');
        if (requirePublicProof && (pointer.active !== true || manifest.active !== true || manifest.code !== pointer.manifestCode ||
            pointer.accessMode !== 'PUBLIC' || ['site', 'path', 'locale', 'channel'].some(key => pointer[key] !== context[key])))
            throw this.error('ERR_CMS_00091', 'Public publication identity is invalid');
        let snapshot = manifest.snapshot;
        if (snapshot && [0, 2].includes(snapshot.contractVersion) && snapshot.bundleType === 'SITE') {
            if (composition && snapshot.site !== context.site) throw this.error('ERR_CMS_00091', 'shared composition Site is invalid');
            let matches = (snapshot.routes || []).filter(route => route.site === context.site && route.path === context.path &&
                route.locale === context.locale && route.channel === context.channel &&
                route.accessMode === accessMode);
            if (matches.length !== 1) throw this.error('ERR_CMS_00091', 'published bundle route is missing or ambiguous');
            snapshot = this.expandSharedComponents(matches[0], manifest.snapshot && manifest.snapshot.sharedComponents);
            snapshot = this.filterDocumentationNavigation(snapshot, manifest.snapshot.routes, manifest.snapshot.sharedComponents);
        }
        if (composition && (!snapshot || ![0, 1, 2].includes(snapshot.contractVersion) ||
            !snapshot.page || manifest.code !== pointer.manifestCode ||
            ['site', 'path', 'locale', 'channel'].some(field => snapshot[field] !== context[field] || pointer[field] !== context[field]) ||
            snapshot.accessMode !== 'AUTHENTICATED' || pointer.accessMode !== 'AUTHENTICATED')) {
            throw this.error('ERR_CMS_00091', 'shared composition publication scope is invalid');
        }
        const page = this.documentationPageHeadings(snapshot?.page);
        return { result: page === snapshot?.page ? snapshot : { ...snapshot, page } };
    },

    /** Allocates distinct public fragments for repeated headings in retained article snapshots. */
    documentationHeadingProperties: function (properties) {
        if (!Array.isArray(properties?.blocks) || !Array.isArray(properties.headings)) return properties;
        const sections = properties.blocks.filter(block => block?.kind === 'heading' && typeof block.anchor === 'string' && block.anchor);
        const reserved = new Set(sections.map(block => block.anchor));
        if (reserved.size === sections.length) return properties;
        const assigned = new Set();
        const nextSuffix = new Map();
        const fragments = new Map();
        const identity = heading => JSON.stringify([heading.anchor, heading.text, heading.level]);
        const blocks = properties.blocks.map(block => {
            if (block?.kind !== 'heading' || !reserved.has(block.anchor)) return block;
            let fragment = block.anchor;
            if (assigned.has(fragment)) {
                let suffix = nextSuffix.get(block.anchor) || 2;
                do { fragment = block.anchor + '-' + suffix++; } while (reserved.has(fragment) || assigned.has(fragment));
                nextSuffix.set(block.anchor, suffix);
            }
            assigned.add(fragment);
            const key = identity(block);
            if (!fragments.has(key)) fragments.set(key, []);
            fragments.get(key).push(fragment);
            return fragment === block.anchor ? block : { ...block, anchor: fragment };
        });
        const headings = properties.headings.map(heading => {
            if (!heading || typeof heading !== 'object') return heading;
            const fragment = fragments.get(identity(heading))?.shift();
            return fragment && fragment !== heading.anchor ? { ...heading, anchor: fragment } : heading;
        });
        return { ...properties, blocks, headings };
    },

    /** Projects only article fragments on an already admitted page, leaving the stored snapshot untouched. */
    documentationPageHeadings: function (page) {
        const project = component => {
            if (!component || typeof component !== 'object') return component;
            const properties = component.renderer === 'documentation.component.article'
                ? this.documentationHeadingProperties(component.properties) : component.properties;
            const children = component.components;
            const projected = Array.isArray(children) ? children.map(project) : undefined;
            const changedChildren = projected?.some((child, index) => child !== children[index]);
            if (properties === component.properties && !changedChildren) return component;
            return { ...component, ...(properties === component.properties ? {} : { properties }),
                ...(changedChildren ? { components: projected } : {}) };
        };
        return project(page);
    },

    /** Limits documentation links to routes in this exact immutable publication scope. */
    filterDocumentationNavigation: function (snapshot, routes, sharedComponents) {
        const scopedRoutes = (routes || []).filter(route => ['site', 'locale', 'channel', 'accessMode']
            .every(field => route[field] === snapshot[field]));
        const available = new Set(scopedRoutes.map(route => route.path));
        const documents = new Map();
        const collect = (component, route) => {
            if (component.renderer === 'documentation.component.article' && component.properties?.code) {
                const properties = component.properties;
                // Ambiguous identities never become navigable references.
                documents.set(properties.code, documents.has(properties.code) ? null : { properties, route });
            }
            (component.components || []).forEach(child => collect(child, route));
        };
        for (const route of scopedRoutes) {
            const expanded = this.expandSharedComponents(route, sharedComponents);
            (expanded.page?.components || []).forEach(component => collect(component, route.path));
        }
        const project = component => {
            let properties = component.properties;
            if (component.renderer === 'documentation.component.navigation') {
                properties = Object.assign({}, properties, { items: (properties?.items || [])
                    .filter(item => available.has(item.route)) });
            } else if (component.renderer === 'documentation.component.article') {
                const seen = new Set();
                const relatedLinks = (properties?.references || []).flatMap(reference => {
                    const target = documents.get(reference.documentId);
                    if (!target || target.properties.source?.owner !== reference.owner ||
                        reference.anchor && !(target.properties.headings || []).some(heading => heading.anchor === reference.anchor)) return [];
                    const route = target.route + (reference.anchor ? '#' + reference.anchor : '');
                    if (seen.has(route)) return [];
                    seen.add(route);
                    return [{ title: target.properties.title, route }];
                });
                properties = Object.assign({}, properties, { relatedLinks,
                    previous: available.has(properties?.previous?.route) ? properties.previous : undefined,
                    next: available.has(properties?.next?.route) ? properties.next : undefined });
            }
            return Object.assign({}, component, { properties: properties,
                components: (component.components || []).map(project) });
        };
        return Object.assign({}, snapshot, { page: Object.assign({}, snapshot.page, {
            components: (snapshot.page && snapshot.page.components || []).map(project)
        }) });
    },
    /** Authorizes explicitly shared static employee composition without changing the caller or accepting a storage selector. */
    employeeCompositionScope: function (request, context, accessMode) {
        const baselines = (((CONFIG.get('cms') || {}).publication || {}).baselines || {});
        const policies = Object.values(baselines).filter(item => item && item.rootType === 'site' &&
            item.rootCode === context.site && item.employeeCompositionPaths !== undefined);
        if (!policies.length) return undefined;
        if (policies.length !== 1 || !Array.isArray(policies[0].employeeCompositionPaths) ||
            policies[0].employeeCompositionPaths.length > 32 ||
            policies[0].employeeCompositionPaths.some(path => typeof path !== 'string' || path.length > 256 ||
                !/^\/[A-Za-z0-9_/-]*$/.test(path) || path.includes('//')) ||
            new Set(policies[0].employeeCompositionPaths).size !== policies[0].employeeCompositionPaths.length) {
            throw this.error('ERR_CMS_00083', 'shared composition policy is invalid');
        }
        if (!policies[0].employeeCompositionPaths.includes(context.path)) return undefined;
        if ((((CONFIG.get('cms') || {}).publication || {}).runtimeRole) !== 'ONLINE') {
            throw this.error('ERR_CMS_00090', 'shared composition requires Online delivery');
        }
        const auth = request.authData || {};
        const security = SERVICE.DefaultSecuredRequestPipelineService;
        const permission = this.settings().authenticatedPermission;
        if (accessMode !== 'AUTHENTICATED' || request.router && request.router.publicAccess === true ||
            auth.tokenType !== 'access' || auth.principalType !== 'human' ||
            !(auth.principalId || auth.loginId) || !request.tenant || auth.tenant !== request.tenant ||
            !auth.entCode || request.entCode && auth.entCode !== request.entCode ||
            !permission || !security || typeof security.getGrantedPermissions !== 'function' ||
            typeof security.isPermissionGranted !== 'function' ||
            !security.isPermissionGranted(permission, security.getGrantedPermissions(request), {})) {
            throw this.error('ERR_CMS_00086', 'shared composition requires an authorized employee');
        }
        const identity = SERVICE.DefaultIdentityGovernanceService;
        if (!identity || typeof identity.getSystemAuthData !== 'function') {
            throw this.error('ERR_CMS_00083', 'shared composition reader is unavailable');
        }
        const authData = identity.getSystemAuthData();
        const tenant = CONFIG.get('defaultTenant');
        if (!authData || typeof tenant !== 'string' || !tenant.trim()) throw this.error('ERR_CMS_00083', 'shared composition reader is unavailable');
        return { tenant, authData };
    },
    /** Reads exactly one private Online pointer or pinned manifest; never forwards caller options or reads business records. */
    readEmployeeCompositionRecord: async function (kind, scope, query, code) {
        const service = kind === 'pointer' ? SERVICE.DefaultCmsOnlinePublicationPointerService :
            kind === 'manifest' ? SERVICE.DefaultCmsPublicationManifestService : undefined;
        if (!service || typeof service.get !== 'function') throw this.error(code, 'shared composition reader is unavailable');
        const response = await service.get({ tenant: scope.tenant, authData: scope.authData,
            options: { recursive: false }, searchOptions: { pageSize: 2, pageNumber: 1 }, query: query });
        if (!response || !Array.isArray(response.result) || response.result.length !== 1) {
            throw this.error(code, 'shared composition is missing or ambiguous');
        }
        return response.result[0];
    },
    /** Rehydrates compacted site-bundle component references for the selected delivery route. */
    expandSharedComponents: function (route, sharedComponents) {
        if (!sharedComponents || typeof sharedComponents !== 'object') return route;
        let seen = new Set();
        let expand = component => {
            if (!component || typeof component !== 'object') return component;
            if (!component.componentRef) {
                return Object.assign({}, component, {
                    components: [].concat(component.components || []).map(expand)
                });
            }
            let ref = String(component.componentRef);
            if (seen.has(ref)) throw this.error('ERR_CMS_00091', 'published component reference cycle detected');
            let shared = sharedComponents[ref];
            if (!shared || typeof shared !== 'object') throw this.error('ERR_CMS_00091', 'published component reference is missing');
            seen.add(ref);
            let expanded = Object.assign({}, shared, {
                components: [].concat(shared.components || []).map(expand)
            });
            seen.delete(ref);
            return expanded;
        };
        return Object.assign({}, route, { page: Object.assign({}, route.page || {}, {
            components: [].concat(route.page && route.page.components || []).map(expand)
        }) });
    },

    /** Validates and normalizes site, path, locale, and channel input. */
    normalizeContext: function (request) {
        let input = request.delivery || {};
        let settings = this.settings();
        if (!input.site || !input.path) throw this.error('ERR_CMS_00084', 'site and path are required');
        if (typeof input.path !== 'string' || input.path.charAt(0) !== '/' || input.path.includes('://')) {
            throw this.error('ERR_CMS_00085', 'path must be an absolute application path');
        }
        return {
            site: String(input.site),
            path: input.path.replace(/\/+/g, '/'),
            locale: String(input.locale || this.localizationPolicy(request.tenant).defaultLocale || settings.defaultLocale),
            channel: String(input.channel || settings.defaultChannel)
        };
    },

    /** Resolves component associations breadth-first within configured bounds. */
    resolveGraph: async function (request, rootCodes, accessMode, locale) {
        let settings = this.settings();
        let graph = {};
        let visited = new Set();
        let frontier = rootCodes.slice();
        let count = 0;
        for (let depth = 0; frontier.length > 0; depth++) {
            let sources = frontier.filter(code => code && !visited.has(code));
            if (sources.length === 0) break;
            if (depth >= settings.maxDepth) throw this.error('ERR_CMS_00092', 'component graph exceeds configured depth');
            sources.forEach(code => visited.add(code));
            let associations = await this.getMany(SERVICE.DefaultCmsComponentDetailService, request, {
                source: { $in: sources }, active: true
            });
            associations.sort((left, right) => (left.index || 0) - (right.index || 0));
            let targetCodes = Array.from(new Set(associations.map(item => this.codeOf(item.target)).filter(Boolean)));
            count += targetCodes.length;
            if (count > settings.maxComponents) throw this.error('ERR_CMS_00093', 'component graph exceeds configured size');
            let components = targetCodes.length ? await this.getMany(SERVICE.DefaultCmsComponentService, request, {
                code: { $in: targetCodes }, active: true
            }) : [];
            const variants = targetCodes.length && SERVICE.DefaultCmsComponentLocalizationService ?
                await this.readyDeliveryVariants(request, targetCodes, settings.maxComponents) : [];
            let variantsByComponent = variants.reduce((result, variant) => {
                result[variant.componentCode] = result[variant.componentCode] || [];
                result[variant.componentCode].push(variant);
                return result;
            }, {});
            let mediaByComponent = targetCodes.length ? await this.resolveComponentMedia(request, targetCodes, locale) : {};
            if (accessMode === 'PUBLIC' && components.some(component => component.accessMode !== 'PUBLIC')) {
                throw this.error('ERR_CMS_00086', 'public page composition contains protected content');
            }
            let byCode = components.reduce((result, component) => {
                result[component.code] = component;
                return result;
            }, {});
            sources.forEach(source => {
                graph[source] = associations.filter(item => item.source === source).map(item => {
                    let target = byCode[this.codeOf(item.target)];
                    return target ? this.projectComponent(target, item, mediaByComponent[target.code] || [],
                        variantsByComponent[target.code] || [], locale, request.tenant) : null;
                }).filter(Boolean);
            });
            frontier = components.map(component => component.code);
        }
        Object.keys(graph).forEach(source => {
            graph[source].forEach(component => { component.components = graph[component.code] || []; });
        });
        return graph;
    },

    /** Selects complete, reviewed translations for mutable delivery before applying the locale chain. */
    readyDeliveryVariants: async function (request, targetCodes, limit) {
        const rows = await this.getMany(SERVICE.DefaultCmsComponentLocalizationService, request,
            { componentCode: { $in: targetCodes }, active: true }, limit + 1);
        if (rows.length > limit) throw this.error('ERR_CMS_00093', 'component localization lookup exceeds configured size');
        const latest = new Map();
        for (const row of rows) {
            const version = row.versionId ?? 0;
            if (!row.code || !targetCodes.includes(row.componentCode) || !Number.isSafeInteger(version) || version < 0)
                throw this.error('ERR_CMS_00109', 'CMS localization identity is invalid');
            const prior = latest.get(row.code);
            if (!prior || prior.version < version) latest.set(row.code, { version, row, count: 1 });
            else if (prior.version === version) prior.count++;
        }
        const heads = [...latest.values()];
        if (heads.some(head => head.count !== 1)) throw this.error('ERR_CMS_00109', 'CMS localization identity is ambiguous');
        return heads.map(head => head.row).filter(row => row.active === true && row.status === 'READY');
    },

    /** Loads exactly one active record or throws a stable identity error. */
    getSingle: async function (service, request, query, code) {
        let models = await this.getMany(service, request, query);
        if (models.length !== 1) throw this.error(code, models.length ? 'content identity is ambiguous' : 'content was not found');
        return models[0];
    },

    /** Loads records through an existing generated schema service. */
    getMany: async function (service, request, query, pageSize) {
        let settings = this.settings();
        const tenant = request.tenant;
        if (typeof tenant !== 'string' || !tenant.trim() || (request.authData?.tenant !== undefined && request.authData.tenant !== tenant))
            throw this.error('ERR_CMS_00090', 'CMS delivery tenant is unavailable');
        let response = await service.get({
            tenant,
            authData: this.persistenceAuthData(request),
            options: Object.assign({}, request.options || {}, { recursive: false }),
            searchOptions: { pageSize: pageSize ?? settings.maxComponents },
            query: query
        });
        return response && Array.isArray(response.result) ? response.result : [];
    },

    /** Uses the framework system principal for private Online persistence reads. */
    persistenceAuthData: function (request) {
        const identity = SERVICE.DefaultIdentityGovernanceService;
        if (!identity || typeof identity.getSystemAuthData !== 'function') {
            throw this.error('ERR_CMS_00083', 'CMS delivery persistence identity is unavailable');
        }
        const authData = identity.getSystemAuthData();
        if (!authData || authData.isSystem !== true || !Array.isArray(authData.userGroups) || !authData.userGroups.length) {
            throw this.error('ERR_CMS_00083', 'CMS delivery persistence identity is invalid');
        }
        return authData;
    },

    /** Resolves a public delivery URL for a media code without exposing provider storage details. */
    mediaDeliveryUrl: function (mediaCode) {
        let settings = this.settings();
        let baseUrl = String(settings.mediaDeliveryBaseUrl || deliveryDefaults.mediaDeliveryBaseUrl).replace(/\/+$/g, '');
        return mediaCode ? baseUrl + '/' + encodeURIComponent(mediaCode) : undefined;
    },

    /** Loads safe media metadata for component-media associations. */
    resolveMediaMetadata: async function (request, mediaCodes) {
        let codes = Array.from(new Set([].concat(mediaCodes || []).filter(Boolean)));
        if (!codes.length || !SERVICE.DefaultMediaService) return {};
        let rows = await this.getMany(SERVICE.DefaultMediaService, request, { code: { $in: codes }, active: true });
        return rows.reduce((result, media) => {
            result[media.code] = this.pickDefined(media, ['code', 'name', 'description', 'folderCode', 'formatCode',
                'mimeType', 'sizeBytes', 'extension', 'access', 'businessPurpose', 'ownerType', 'ownerReference', 'reusable', 'status']);
            result[media.code].deliveryUrl = this.mediaDeliveryUrl(media.code);
            result[media.code].publicUrl = result[media.code].deliveryUrl;
            return result;
        }, {});
    },

    /** Resolves ordered CMS-owned media associations for resolved components. */
    resolveComponentMedia: async function (request, componentCodes, locale) {
        if (!SERVICE.DefaultCmsComponentMediaService) return {};
        let references = await this.getMany(SERVICE.DefaultCmsComponentMediaService, request, {
            componentCode: { $in: componentCodes },
            active: true
        });
        references = SERVICE.DefaultCmsContentLocalizationService ?
            SERVICE.DefaultCmsContentLocalizationService.selectMedia(references, locale, request.tenant) : references;
        references.sort((left, right) => (left.position || 0) - (right.position || 0));
        let mediaByCode = await this.resolveMediaMetadata(request, references.map(item => item.mediaCode));
        return references.reduce((result, item) => {
            result[item.componentCode] = result[item.componentCode] || [];
            result[item.componentCode].push(this.projectComponentMedia(item, mediaByCode[item.mediaCode]));
            return result;
        }, {});
    },

    /** Projects safe page fields and resolved components. */
    projectPage: function (page, template, components) {
        let result = this.pickDefined(page, ['code', 'name', 'typeCode', 'template', 'renderer', 'rendererContractVersion',
            'rendererChannels', 'rendererDeprecated', 'rendererReplacement']);
        if (template) {
            result.templateContract = this.pickDefined(template, ['code', 'renderer', 'contractVersion']);
        }
        return Object.assign(result, { components: components });
    },

    /** Projects safe component and association fields. */
    projectComponent: function (component, association, componentMedia, variants, locale, tenant) {
        let result = this.pickDefined(component, ['code', 'typeCode', 'active', 'renderer', 'rendererContractVersion',
            'rendererChannels', 'rendererDeprecated', 'rendererReplacement', 'properties']);
        result.properties = this.deliveryProperties(result.properties);
        if (SERVICE.DefaultCmsContentLocalizationService) {
            let resolved = SERVICE.DefaultCmsContentLocalizationService.resolve(component, variants, locale, tenant);
            result.properties = this.deliveryProperties(resolved.properties);
            result.localization = resolved.localization;
        }
        if (componentMedia && componentMedia.length) result.media = componentMedia;
        return Object.assign(result, { slot: association.slot || 'default', index: association.index || 0, components: [] });
    },

    /** Projects client-safe CMS media-association fields without storage authority. */
    projectComponentMedia: function (reference, media) {
        let projected = this.pickDefined(reference, ['componentMediaCode', 'mediaCode', 'mediaSetCode', 'mediaType',
            'role', 'slot', 'localeCode', 'position', 'altText', 'caption']);
        if (media) projected.media = media;
        if (reference.mediaCode && !projected.deliveryUrl) {
            projected.deliveryUrl = media && media.deliveryUrl || this.mediaDeliveryUrl(reference.mediaCode);
            projected.publicUrl = projected.deliveryUrl;
        }
        return projected;
    },

    /** Copies only defined allowlisted fields into a detached object. */
    pickDefined: function (source, fields) {
        let value = {};
        fields.forEach(field => { if (source[field] !== undefined) value[field] = _.cloneDeep(source[field]); });
        return value;
    },

    /** Removes authoring/search-only payload from client delivery contracts. */
    deliveryProperties: function (properties) {
        if (!properties || typeof properties !== 'object' || Array.isArray(properties)) return properties || {};
        let blocked = new Set(['searchText', 'searchKeywords', 'indexText']);
        return Object.keys(properties).reduce((result, key) => {
            if (!blocked.has(key)) result[key] = properties[key];
            return result;
        }, {});
    },

    /** Normalizes a reference object or scalar into its stable code. */
    codeOf: function (value) {
        return value && typeof value === 'object' ? value.code : value;
    },

    /** Returns effective layered delivery limits and defaults. */
    settings: function () {
        let configured = typeof CONFIG !== 'undefined' && CONFIG.get ? (CONFIG.get('cms') || {}).delivery : {};
        if (!configured || !configured.defaultLocale || !configured.defaultChannel ||
            !Number.isSafeInteger(configured.maxDepth) || configured.maxDepth < 1 ||
            !Number.isSafeInteger(configured.maxComponents) || configured.maxComponents < 1) {
            throw this.error('ERR_CMS_00083', 'CMS delivery configuration is incomplete');
        }
        return Object.assign({}, configured);
    },

    /** Returns locale-delivery compatibility policy without exposing authoring configuration. */
    localizationPolicy: function (tenant) {
        return localizationOwner.currentPolicy(tenant);
    },

    /** Creates a stable CMS delivery error. */
    error: function (code, message) {
        let error = typeof CLASSES !== 'undefined' && CLASSES.NodicsError ? new CLASSES.NodicsError(code, message) : new Error(message);
        error.code = error.code || code;
        return error;
    }
};
