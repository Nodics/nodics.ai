/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('crypto');
const { isDeepStrictEqual } = require('node:util');
const { isCompleteGeneratedFind, confirmedGeneratedInsertRow } = require('../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module cms/service/publication/DefaultCmsPublicationManifestOrchestrationService
 * @description Builds immutable client-safe CMS manifests and atomically switches tenant-scoped Online pointers.
 * @layer service
 * @owner cms
 * @override Projects may extend manifest projection while preserving exact-version reads, deterministic integrity, and pointer CAS semantics.
 */
const localizationOwner = require('../localization/defaultCmsContentLocalizationService');
const runtimeSettings = require('../../utils/cmsRuntimeSettings');

module.exports = {
    /** Initializes CMS publication manifests. */
    init: function () { return Promise.resolve(true); },
    /** Completes CMS publication manifest initialization. */
    postInit: function () { return Promise.resolve(true); },
    /** Normalizes generated-service results. */
    items: function (response) { return response && Array.isArray(response.result) ? response.result : []; },
    /** Returns a provider-neutral affected-record count. */
    affected: function (response) {
        let value = response && response.result !== undefined ? response.result : response;
        return value && (value.modifiedCount || value.nModified || value.n || value.result && this.affected(value.result)) || 0;
    },
    /** Maps CMS schema identities to their generated services. */
    serviceFor: function (schema) {
        let names = { cmsSite: 'DefaultCmsSiteService', cmsPageRoute: 'DefaultCmsPageRouteService', cmsPage: 'DefaultCmsPageService',
            cmsComponentDetail: 'DefaultCmsComponentDetailService', cmsComponent: 'DefaultCmsComponentService',
            cmsComponentLocalization: 'DefaultCmsComponentLocalizationService', cmsComponentMedia: 'DefaultCmsComponentMediaService',
            cmsTypeCode: 'DefaultCmsTypeCodeService',
            cmsPageTemplate: 'DefaultCmsPageTemplateService', cmsSlotDefinition: 'DefaultCmsSlotDefinitionService' };
        if (!names[schema] || !SERVICE[names[schema]]) throw new CLASSES.NodicsError('CMS_PUBLICATION_SERVICE_UNAVAILABLE', 'CMS manifest service is unavailable');
        return SERVICE[names[schema]];
    },
    /** Loads one exact immutable dependency version. */
    load: async function (identity, request) {
        if (identity.schema === 'cmsExperiencePlacement') return SERVICE.DefaultWcmsExperiencePublicationSourceService.load(identity);
        let response = await this.serviceFor(identity.schema).get({ tenant: request.tenant, authData: request.authData,
            transactionContext: request.transactionContext,
            query: { code: identity.code, versionId: Number(identity.version), active: true }, searchOptions: { pageNumber: 1, pageSize: 1 } });
        let model = this.items(response)[0];
        if (!model) throw new CLASSES.NodicsError('CMS_PUBLICATION_DEPENDENCY_MISSING', 'Frozen CMS dependency version is unavailable');
        return model;
    },
    /** Derives reader search from reachable exact frozen articles, never a stale shared scaffold or latest read. */
    documentationNavigationProperties: function (properties, models, route, publicationRoutes, tenant) {
        const entries = Object.entries(models);
        const associations = new Map();
        for (const [key, item] of entries) {
            if (!key.startsWith('cmsComponentDetail:') || item.active === false) continue;
            const source = item.source && item.source.code || item.source;
            if (!associations.has(source)) associations.set(source, []);
            associations.get(source).push(item.target && item.target.code || item.target);
        }
        const articles = new Map();
        const scopedRoutes = (publicationRoutes || entries.filter(([key]) => key.startsWith('cmsPageRoute:')).map(([, candidate]) => candidate))
            .filter(candidate => candidate.active !== false && candidate.routeType !== 'REDIRECT' &&
                ['site', 'locale', 'channel', 'accessMode'].every(field => candidate[field] === route[field]));
        for (const candidate of scopedRoutes) {
            const pageCode = candidate.page && candidate.page.code || candidate.page;
            if (!models['cmsPage:' + pageCode] || models['cmsPage:' + pageCode].active === false) continue;
            const pending = [pageCode], seen = new Set();
            while (pending.length) {
                const source = pending.pop();
                if (seen.has(source)) continue;
                seen.add(source);
                for (const code of associations.get(source) || []) {
                    const component = models['cmsComponent:' + code];
                    if (!component || component.active === false) continue;
                    pending.push(code);
                    if (component.renderer !== 'documentation.component.article') continue;
                    const variants = entries.filter(([key, variant]) => key.startsWith('cmsComponentLocalization:') && variant.componentCode === code)
                        .map(([, variant]) => variant);
                    const resolved = SERVICE.DefaultCmsContentLocalizationService
                        ? SERVICE.DefaultCmsContentLocalizationService.resolve(component, variants, route.locale, tenant).properties : component.properties;
                    if (!resolved || typeof resolved.code !== 'string' || !resolved.source?.owner || resolved.route !== candidate.path) continue;
                    articles.set(resolved.code, articles.has(resolved.code) ? null : resolved);
                }
            }
        }
        return Object.assign({}, properties, { items: [].concat(properties && properties.items || []).flatMap(item => {
            const article = item && articles.get(item.code);
            if (!article || article.route !== item.route) return [];
            const keywords = Array.isArray(article.searchKeywords) ? article.searchKeywords : [];
            return [Object.assign({}, item, { title: article.title, summary: article.summary, searchKeywords: keywords,
                maturityState: article.maturityState, implementationState: article.implementationState, lifecycleState: article.lifecycleState,
                searchText: typeof article.searchText === 'string' ? article.searchText : [article.title, article.summary, ...keywords].filter(Boolean).join(' ') })];
        }) });
    },
    /** Produces one detached client-safe page graph from preloaded exact frozen dependencies. */
    buildRouteSnapshot: function (models, route, publicationRoutes, tenant) {
        if (!route) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_MISSING', 'Frozen CMS route is unavailable');
        let pageCode = route.page && route.page.code || route.page;
        let page = models['cmsPage:' + pageCode];
        if (!page) throw new CLASSES.NodicsError('CMS_PUBLICATION_PAGE_INVALID', 'Frozen CMS page is unavailable');
        let templateCode = page.template && page.template.code || page.template;
        let template = templateCode && models['cmsPageTemplate:' + templateCode];
        if (templateCode && !template) throw new CLASSES.NodicsError('CMS_PUBLICATION_TEMPLATE_MISSING', 'Frozen CMS page template is unavailable');
        let associations = Object.keys(models).filter(key => key.startsWith('cmsComponentDetail:')).map(key => models[key]);
        let components = Object.keys(models).filter(key => key.startsWith('cmsComponent:')).reduce((result, key) => {
            result[models[key].code] = models[key]; return result;
        }, {});
        let localizations = Object.keys(models).filter(key => key.startsWith('cmsComponentLocalization:')).map(key => models[key]);
        let media = Object.keys(models).filter(key => key.startsWith('cmsComponentMedia:')).map(key => models[key]);
        let build = (source, ancestors) => {
            ancestors = new Set(ancestors || []);
            if (ancestors.has(source)) throw new CLASSES.NodicsError('CMS_PUBLICATION_GRAPH_CYCLE', 'Frozen CMS component graph contains a cycle');
            ancestors.add(source);
            return associations.filter(item => item.source === source).sort((a, b) => Number(a.index || 0) - Number(b.index || 0)).map(item => {
                let code = item.target && item.target.code || item.target;
                let component = components[code];
                if (!component) throw new CLASSES.NodicsError('CMS_PUBLICATION_COMPONENT_MISSING',
                    'Frozen CMS component is unavailable: ' + String(code));
                let variants = localizations.filter(variant => variant.componentCode === component.code);
                let resolved = SERVICE.DefaultCmsContentLocalizationService ? SERVICE.DefaultCmsContentLocalizationService.resolve(
                    component, variants, route.locale, tenant) : { properties: component.properties };
                let componentMedia = media.filter(reference => reference.componentCode === component.code);
                if (SERVICE.DefaultCmsContentLocalizationService) componentMedia = SERVICE.DefaultCmsContentLocalizationService.selectMedia(
                    componentMedia, route.locale, tenant);
                return { code: component.code, typeCode: component.typeCode, active: component.active !== false, renderer: component.renderer,
                    rendererContractVersion: component.rendererContractVersion, rendererChannels: component.rendererChannels,
                    rendererDeprecated: component.rendererDeprecated, rendererReplacement: component.rendererReplacement,
                    properties: this.deliveryProperties(component.renderer === 'documentation.component.navigation'
                        ? this.documentationNavigationProperties(resolved.properties, models, route, publicationRoutes, tenant) : resolved.properties), localization: resolved.localization,
                    media: componentMedia.map(reference => ({ componentMediaCode: reference.componentMediaCode,
                        mediaCode: reference.mediaCode, mediaSetCode: reference.mediaSetCode, mediaType: reference.mediaType,
                        role: reference.role, slot: reference.slot, localeCode: reference.localeCode,
                        position: reference.position, altText: reference.altText, caption: reference.caption })),
                    slot: item.slot || 'default', index: Number(item.index || 0), components: build(component.code, ancestors) };
            });
        };
        const entry = route.navigationEntry;
        const navigation = entry && route.routeType === 'PAGE' && typeof entry.code === 'string' &&
            typeof entry.title === 'string' && entry.title.trim() && Number.isSafeInteger(entry.position) ?
            [{ code: entry.code, title: entry.title, position: entry.position, path: route.path, pageCode }] : undefined;
        return { contractVersion: 0, site: route.site, path: route.path, locale: route.locale, channel: route.channel,
            accessMode: route.accessMode, ...(navigation ? { navigation } : {}), page: { code: page.code, name: page.name, typeCode: page.typeCode,
                template: page.template, renderer: page.renderer, rendererContractVersion: page.rendererContractVersion,
                rendererChannels: page.rendererChannels, rendererDeprecated: page.rendererDeprecated,
                rendererReplacement: page.rendererReplacement,
                templateContract: template && { code: template.code, renderer: template.renderer, contractVersion: template.contractVersion },
                components: build(page.code) } };
    },
    /** Resolves concrete publication locales for the configured shared-route sentinel. */
    routePublicationLocales: function (route, tenant) {
        const policy = localizationOwner.currentPolicy(tenant);
        if (!policy.legacyRouteLocale || route.locale !== policy.legacyRouteLocale) return [route.locale];
        const supplied = Array.isArray(policy.supportedLocales) && !policy.supportedLocales.length ? [policy.defaultLocale] : policy.supportedLocales;
        const maximum = this.maximumRoutes();
        if (!Array.isArray(supplied) || !supplied.length || supplied.length > maximum || supplied.some(locale => typeof locale !== 'string' || !locale.trim()))
            throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'Shared-route locale boundary is invalid');
        const canonicalize = SERVICE.DefaultCmsContentLocalizationService && SERVICE.DefaultCmsContentLocalizationService.canonicalize;
        const locales = supplied.map(locale => canonicalize ? canonicalize.call(SERVICE.DefaultCmsContentLocalizationService, locale, tenant) : Intl.getCanonicalLocales(locale)[0]);
        if (locales.some(locale => !locale || locale === policy.legacyRouteLocale) || new Set(locales).size !== locales.length)
            throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'Shared-route locale identities are ambiguous');
        return locales;
    },
    /** Projects only frozen routes; an explicit locale wins over its shared-route projection. */
    publicationRoutes: function (routes, tenant) {
        const projected = new Map();
        for (const route of routes) for (const locale of this.routePublicationLocales(route, tenant)) {
            const candidate = Object.assign({}, route, { locale });
            const key = JSON.stringify([route.site, route.path, locale, route.channel, route.accessMode]);
            const explicit = locale === route.locale;
            const previous = projected.get(key);
            if (previous && previous.explicit === explicit)
                throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'Frozen publication route identity is ambiguous');
            if (!previous || explicit) projected.set(key, { route: candidate, explicit });
        }
        const maximum = this.maximumRoutes();
        if (projected.size > maximum) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'Publication route boundary exceeded');
        return Array.from(projected.values(), entry => entry.route);
    },
    /** Builds concrete immutable locale snapshots without treating a route sentinel as a language. */
    buildSnapshot: async function (publication, request) {
        let models = {};
        for (let identity of publication.dependencies || []) models[identity.schema + ':' + identity.code] = await this.load(identity, request);
        let sourceRoutes;
        let site;
        if (publication.rootType === 'site') {
            const model = models['cmsSite:' + publication.rootCode];
            if (!model) throw new CLASSES.NodicsError('CMS_PUBLICATION_SITE_MISSING', 'Frozen CMS site is unavailable');
            SERVICE.DefaultCmsPublicationAdapterService.assertRootScope(publication, model);
            site = model.code;
            sourceRoutes = Object.keys(models).filter(key => key.startsWith('cmsPageRoute:')).map(key => models[key])
                .filter(route => route.site === site).sort((left, right) => String(left.path).localeCompare(String(right.path)));
        } else {
            const route = models['cmsPageRoute:' + publication.rootCode];
            if (!route) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_MISSING', 'Frozen CMS route is unavailable');
            SERVICE.DefaultCmsPublicationAdapterService.assertRootScope(publication, route);
            site = route.site;
            sourceRoutes = [route];
        }
        if (!sourceRoutes.length) throw new CLASSES.NodicsError('CMS_PUBLICATION_SITE_EMPTY', 'Frozen CMS publication contains no routes');
        const routes = this.publicationRoutes(sourceRoutes, request.tenant);
        if (publication.rootType !== 'site' && routes.length === 1) return this.buildRouteSnapshot(models, routes[0], routes, request.tenant);
        return this.compactSiteSnapshot({ contractVersion: 2, bundleType: 'SITE', site,
            routes: routes.map(route => this.buildRouteSnapshot(models, route, routes, request.tenant)) });
    },
    /** Returns the serialized size used by target request-boundary checks. */
    manifestBytes: function (manifest) {
        return Buffer.byteLength(JSON.stringify(manifest || {}), 'utf8');
    },
    /** Returns true for a site-index manifest that points at prepared route manifests. */
    isSiteIndexManifest: function (manifest) {
        return Boolean(manifest && manifest.snapshot && manifest.snapshot.bundleType === 'SITE_INDEX');
    },
    /** Computes the integrity hash for one manifest content model. */
    contentHash: function (dependencies, snapshot, mediaAssets, cmsExperiencePlacements) {
        let contentModel = { dependencies: dependencies, snapshot: snapshot };
        if (mediaAssets && mediaAssets.length) contentModel.mediaAssets = mediaAssets;
        if (cmsExperiencePlacements && cmsExperiencePlacements.length) contentModel.cmsExperiencePlacements = cmsExperiencePlacements;
        return crypto.createHash('sha256').update(JSON.stringify(contentModel)).digest('hex');
    },
    /** Compare retained content across owners without reading a new draft or persisting transferred Media bytes. */
    retainedProof: async function (manifest, request) {
        if (!manifest || manifest.active !== true || !manifest.snapshot || !Array.isArray(manifest.dependencies) ||
            !/^[a-f0-9]{64}$/.test(manifest.contentHash || '')) return undefined;
        const index = this.isSiteIndexManifest(manifest);
        const scopes = this.deliveryScopes(manifest);
        if (!scopes.length || scopes.length > this.maximumRoutes()) return undefined;
        const children = [];
        const seen = new Set();
        for (const scope of scopes) {
            const fields = ['site', 'path', 'locale', 'channel', 'accessMode'];
            if (!scope || fields.some(key => typeof scope[key] !== 'string' || !scope[key])) return undefined;
            const key = JSON.stringify(fields.map(field => scope[field]));
            if (seen.has(key)) return undefined;
            seen.add(key);
            if (!index) {
                if (!scope.page?.code || !Array.isArray(scope.page.components)) return undefined;
                continue;
            }
            if (!scope.manifestCode || !scope.contentHash) return undefined;
            const child = await this.getManifest(scope.manifestCode, request);
            if (!child || child.code !== scope.manifestCode || child.rootType !== 'pageRoute' ||
                child.publicationCode !== manifest.publicationCode || child.sourceVersion !== manifest.sourceVersion ||
                child.contentHash !== scope.contentHash || child.snapshot?.bundleType ||
                fields.some(field => child.snapshot?.[field] !== scope[field])) return undefined;
            const proof = await this.retainedProof(child, request);
            if (!proof) return undefined;
            children.push(proof);
        }
        // contentHash includes transient transfer bytes. Compare the exact retained projection separately.
        const media = this.redactMediaAssets(manifest.mediaAssets);
        const retained = this.contentHash(manifest.dependencies, manifest.snapshot, media, manifest.cmsExperiencePlacements);
        if (!media.length && retained !== manifest.contentHash) return undefined;
        return crypto.createHash('sha256').update(JSON.stringify([manifest.code, manifest.publicationCode,
            manifest.rootType, manifest.rootCode, manifest.sourceVersion, manifest.contentHash, retained, children])).digest('hex');
    },
    /** Persists a prebuilt immutable manifest and returns it with transient media bytes attached. */
    saveManifestModel: async function (model, mediaAssets, request) {
        const { tenant, authData, transactionContext } = request;
        const actor = structuredClone(authData);
        const unchanged = () => request.tenant === tenant && isDeepStrictEqual(request.authData, actor);
        const expected = structuredClone(model);
        const identity = ['code', 'publicationCode', 'rootType', 'rootCode', 'sourceVersion', 'contentHash'];
        const service = SERVICE.DefaultCmsPublicationManifestService;
        const found = await service.get({ tenant, authData, transactionContext, skipcache: true,
            options: { recursive: false, skipItemCache: true }, query: { code: expected.code },
            searchOptions: { pageNumber: 1, pageSize: 2 } });
        if (!unchanged() || !isCompleteGeneratedFind(found, 1))
            throw new CLASSES.NodicsError('CMS_PUBLICATION_MANIFEST_CONFLICT', 'Inspect the original manifest before continuing');
        const row = found.result[0] || confirmedGeneratedInsertRow(await service.save({ tenant, authData, transactionContext, model }));
        if (!unchanged() || !row || row.active !== true || (row.tenant !== undefined && row.tenant !== tenant) ||
            !identity.every(key => row[key] === expected[key]) ||
            this.contentHash(row.dependencies, row.snapshot, row.mediaAssets, row.cmsExperiencePlacements) !==
                this.contentHash(expected.dependencies, expected.snapshot, expected.mediaAssets, expected.cmsExperiencePlacements))
            throw new CLASSES.NodicsError('CMS_PUBLICATION_MANIFEST_CONFLICT', 'The exact publication manifest could not be confirmed');
        return this.withTransferMediaAssets(row, mediaAssets);
    },
    /** Builds bounded route manifests plus one small site index for large site publications. */
    persistChunkedSite: async function (publication, siteManifest, request) {
        let routes = [].concat(siteManifest && siteManifest.snapshot && siteManifest.snapshot.routes || []);
        let childManifests = [];
        for (let index = 0; index < routes.length; index += 1) {
            let route = siteManifest.snapshot.sharedComponents ? SERVICE.DefaultCmsDeliveryService.expandSharedComponents(routes[index], siteManifest.snapshot.sharedComponents) : routes[index];
            let routeMediaCodes = this.collectMediaCodes(route);
            if (index === 0) {
                [].concat(publication && publication.mediaCodes || []).forEach(code => {
                    code = String(code || '').trim();
                    if (code && !routeMediaCodes.includes(code)) routeMediaCodes.push(code);
                });
                routeMediaCodes.sort();
            }
            let childCode = [siteManifest.code, 'route', index + 1,
                crypto.createHash('sha256').update([route.site, route.path, route.locale, route.channel, route.accessMode].join('|')).digest('hex').slice(0, 12)
            ].join('_');
            let mediaRequest = Object.assign({}, request, { publicationCode: publication.code, manifestCode: childCode });
            let mediaAssets = routeMediaCodes.length ? await SERVICE.DefaultMediaPublicationTransferService.exportReferenced(routeMediaCodes, mediaRequest) : [];
            await this.assertMediaUses(route, mediaAssets, request);
            let placements = siteManifest.cmsExperiencePlacements || [];
            let contentHash = this.contentHash(siteManifest.dependencies, route, mediaAssets, placements);
            let model = { code: childCode, active: true, publicationCode: publication.code, rootType: 'pageRoute',
                rootCode: route.path, sourceVersion: publication.sourceVersion, dependencies: siteManifest.dependencies,
                snapshot: route, contentHash: contentHash, parentManifestCode: siteManifest.code,
                createdBy: siteManifest.createdBy, correlationId: siteManifest.correlationId };
            if (placements.length) model.cmsExperiencePlacements = placements;
            if (mediaAssets.length) model.mediaAssets = this.redactMediaAssets(mediaAssets);
            childManifests.push(await this.saveManifestModel(model, mediaAssets, request));
        }
        let indexSnapshot = { contractVersion: 3, bundleType: 'SITE_INDEX', site: siteManifest.snapshot.site,
            routes: childManifests.map(manifest => ({ site: manifest.snapshot.site, path: manifest.snapshot.path,
                locale: manifest.snapshot.locale, channel: manifest.snapshot.channel, accessMode: manifest.snapshot.accessMode,
                manifestCode: manifest.code, contentHash: manifest.contentHash })) };
        let indexCode = siteManifest.code + '_index';
        let indexModel = { code: indexCode, active: true, publicationCode: publication.code, rootType: publication.rootType,
            rootCode: publication.rootCode, sourceVersion: publication.sourceVersion, dependencies: siteManifest.dependencies,
            snapshot: indexSnapshot, contentHash: this.contentHash(siteManifest.dependencies, indexSnapshot),
            createdBy: siteManifest.createdBy, correlationId: siteManifest.correlationId };
        let indexManifest = await this.saveManifestModel(indexModel, [], request);
        return Object.assign({}, indexManifest, { preparedRouteManifests: childManifests });
    },
    /** Stores repeated component subtrees once per site bundle while preserving route-local page contracts. */
    compactSiteSnapshot: function (snapshot) {
        if (!snapshot || snapshot.bundleType !== 'SITE' || !Array.isArray(snapshot.routes)) return snapshot;
        let sharedComponents = {};
        let identities = {};
        let compactComponent = component => {
            let model = Object.assign({}, component, {
                components: [].concat(component.components || []).map(compactComponent)
            });
            let hash = crypto.createHash('sha256').update(JSON.stringify(model)).digest('hex').slice(0, 16);
            let identity = [component.code || 'component', hash].join('_').replace(/[^A-Za-z0-9_-]/g, '_');
            if (!identities[identity]) {
                identities[identity] = true;
                sharedComponents[identity] = model;
            }
            return { componentRef: identity };
        };
        let routes = snapshot.routes.map(route => Object.assign({}, route, {
            page: Object.assign({}, route.page || {}, {
                components: [].concat(route.page && route.page.components || []).map(compactComponent)
            })
        }));
        return Object.assign({}, snapshot, { routes: routes, sharedComponents: sharedComponents });
    },
    /** Collects referenced concrete media identities from a detached snapshot. */
    collectMediaCodes: function (snapshot) {
        let codes = new Set();
        let visit = value => {
            if (Array.isArray(value)) return value.forEach(visit);
            if (!value || typeof value !== 'object') return;
            if (value.mediaCode) codes.add(value.mediaCode);
            Object.keys(value).forEach(key => visit(value[key]));
        };
        visit(snapshot);
        return Array.from(codes).sort();
    },
    /** Check a single use per component and image, including compact site snapshots and nested components. */
    assertMediaUses: async function (snapshot, mediaAssets, request) {
        const { tenant } = request, actor = structuredClone(request.authData);
        const assets = new Map(mediaAssets.map(item => [item.code, item]));
        const checked = new Set(), active = new Set(), visited = new Set();
        const visit = async components => {
            for (const item of components || []) {
                const component = item.componentRef ? snapshot.sharedComponents?.[item.componentRef] : item;
                if (!component?.code || active.has(component))
                    throw new CLASSES.NodicsError('CMS_PUBLICATION_MANIFEST_INTEGRITY', 'Invalid component reference');
                if (visited.has(component)) continue;
                active.add(component);
                for (const binding of component.media || []) {
                    if (!binding.mediaCode && binding.mediaSetCode) continue;
                    const asset = assets.get(binding.mediaCode);
                    const key = JSON.stringify([component.code, binding.mediaCode]);
                    if (checked.has(key)) continue;
                    if (!asset || !await SERVICE.DefaultMediaLibraryService.approvedUse(asset, {
                        ownerModule: 'cms', ownerSchema: 'cmsComponent', ownerCode: component.code
                    }, request) || request.tenant !== tenant || !isDeepStrictEqual(actor, request.authData))
                        throw new CLASSES.NodicsError('ERR_MED_00012', 'Confirm the image use for this component through Media');
                    checked.add(key);
                }
                await visit(component.components);
                active.delete(component);
                visited.add(component);
            }
        };
        for (const route of snapshot.routes || [snapshot]) await visit(route.page?.components);
    },
    /** Combines content-graph media with application-declared media that belongs to the same governed release. */
    publicationMediaCodes: function (publication, snapshot) {
        let codes = new Set(this.collectMediaCodes(snapshot));
        [].concat(publication && publication.mediaCodes || []).forEach(code => {
            code = String(code || '').trim();
            if (code) codes.add(code);
        });
        return Array.from(codes).sort();
    },
    /** Uses only placement values frozen in the reviewed dependency journal. Legacy publications never read mutable placements. */
    publicationExperiencePlacements: async function (publication) {
        return (publication.dependencies || []).filter(identity => identity.schema === 'cmsExperiencePlacement')
            .map(identity => SERVICE.DefaultWcmsExperiencePublicationSourceService.load(identity));
    },
    /** Removes transfer-only bytes before manifests are stored in Mongo. */
    redactMediaAssets: function (mediaAssets) {
        return [].concat(mediaAssets || []).map(asset => {
            if (!asset || typeof asset !== 'object') return asset;
            let redacted = Object.assign({}, asset);
            delete redacted.contentBase64;
            return redacted;
        });
    },
    /** Attaches transient media bytes to a durable manifest for one deployment call. */
    withTransferMediaAssets: function (manifest, mediaAssets) {
        if (!mediaAssets || !mediaAssets.length) return manifest;
        return Object.assign({}, manifest, { mediaAssets: mediaAssets });
    },
    /** Removes authoring/search-only payload from immutable delivery snapshots. */
    deliveryProperties: function (properties) {
        if (!properties || typeof properties !== 'object' || Array.isArray(properties)) return properties || {};
        let blocked = new Set(['searchText', 'searchKeywords', 'indexText']);
        return Object.keys(properties).reduce((result, key) => {
            if (!blocked.has(key)) result[key] = properties[key];
            return result;
        }, {});
    },
    /** Reuse the original operation identity for both a newly frozen manifest and its recovery read. */
    publicationManifestCode: function (publication, revision) {
        return [publication.code, publication.sourceVersion, Number(revision || 0)].join('_');
    },
    /** Persists one deterministic immutable publication manifest idempotently. */
    persist: async function (publication, request) {
        let snapshot = await this.buildSnapshot(publication, request);
        let cmsExperiencePlacements = await this.publicationExperiencePlacements(publication, snapshot, request);
        let mediaCodes = this.publicationMediaCodes(publication, snapshot);
        let code = this.publicationManifestCode(publication, publication.revision);
        let mediaRequest = Object.assign({}, request, { publicationCode: publication.code, manifestCode: code });
        let mediaAssets = mediaCodes.length ? await SERVICE.DefaultMediaPublicationTransferService.exportReferenced(mediaCodes, mediaRequest) : [];
        await this.assertMediaUses(snapshot, mediaAssets, request);
        let contentHash = this.contentHash(publication.dependencies, snapshot, mediaAssets, cmsExperiencePlacements);
        let persistedMediaAssets = this.redactMediaAssets(mediaAssets);
        let model = { code: code, active: true, publicationCode: publication.code, rootType: publication.rootType,
            rootCode: publication.rootCode, sourceVersion: publication.sourceVersion, dependencies: publication.dependencies,
            snapshot: snapshot, contentHash: contentHash, createdBy: publication.requestedBy ||
                request.authData && (request.authData.principalId || request.authData.code),
            correlationId: request.correlationId || request.requestId };
        if (persistedMediaAssets.length) model.mediaAssets = persistedMediaAssets;
        if (cmsExperiencePlacements.length) model.cmsExperiencePlacements = cmsExperiencePlacements;
        return this.saveManifestModel(model, mediaAssets, request);
    },
    /** Imports one integrity-checked immutable manifest into the target CMS repository idempotently. */
    importManifest: async function (manifest, request) {
        let contentModel = { dependencies: manifest.dependencies, snapshot: manifest.snapshot };
        if (Object.prototype.hasOwnProperty.call(manifest, 'mediaAssets')) contentModel.mediaAssets = manifest.mediaAssets;
        if (Object.prototype.hasOwnProperty.call(manifest, 'cmsExperiencePlacements')) {
            contentModel.cmsExperiencePlacements = manifest.cmsExperiencePlacements;
        }
        let content = JSON.stringify(contentModel);
        let hash = crypto.createHash('sha256').update(content).digest('hex');
        if (!manifest.contentHash || hash !== manifest.contentHash) throw new CLASSES.NodicsError('CMS_PUBLICATION_MANIFEST_INTEGRITY', 'CMS publication manifest integrity validation failed');
        let safe = { code: manifest.code, active: true, publicationCode: manifest.publicationCode, rootType: manifest.rootType,
            rootCode: manifest.rootCode, sourceVersion: manifest.sourceVersion, dependencies: manifest.dependencies,
            snapshot: manifest.snapshot, contentHash: manifest.contentHash, createdBy: manifest.createdBy,
            correlationId: request.correlationId || request.requestId || manifest.correlationId };
        if (Object.prototype.hasOwnProperty.call(manifest, 'mediaAssets')) safe.mediaAssets = this.redactMediaAssets(manifest.mediaAssets);
        if (Object.prototype.hasOwnProperty.call(manifest, 'cmsExperiencePlacements')) {
            safe.cmsExperiencePlacements = manifest.cmsExperiencePlacements;
        }
        return this.saveManifestModel(safe, [], request);
    },
    /** Returns the current Online pointer for a route scope. */
    getPointer: async function (route, request) {
        let response = await SERVICE.DefaultCmsOnlinePublicationPointerService.get({ tenant: request.tenant, authData: request.authData,
            options: { recursive: false, skipItemCache: true },
            transactionContext: request.transactionContext,
            query: { site: route.site, path: route.path, locale: route.locale, channel: route.channel, accessMode: route.accessMode, active: true },
            searchOptions: { pageNumber: 1, pageSize: 1 } });
        return this.items(response)[0];
    },
    /** Returns a route pointer regardless of active delivery state for safe reactivation. */
    getStoredPointer: async function (route, request) {
        const response = await SERVICE.DefaultCmsOnlinePublicationPointerService.get({ tenant: request.tenant, authData: request.authData,
            options: { recursive: false, skipItemCache: true }, transactionContext: request.transactionContext,
            query: { site: route.site, path: route.path, locale: route.locale, channel: route.channel, accessMode: route.accessMode },
            searchOptions: { pageNumber: 1, pageSize: 2 } });
        if (!isCompleteGeneratedFind(response, 1)) throw new CLASSES.NodicsError('ERR_CMS_00117');
        const pointer = response.result[0];
        if (pointer && (pointer.tenant !== undefined && pointer.tenant !== request.tenant ||
            ['site', 'path', 'locale', 'channel', 'accessMode'].some(field => pointer[field] !== route[field])))
            throw new CLASSES.NodicsError('ERR_CMS_00117');
        return pointer;
    },
    /** Rejects an invalid owner bound before fetching or expanding a publication. */
    maximumRoutes: function () {
        const maximum = global.CONFIG?.get ? CONFIG.get('cms')?.publication?.maxBundleRoutes :
            require('../../../config/properties').cms.publication.maxBundleRoutes;
        if (!Number.isSafeInteger(maximum) || maximum < 1)
            throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'Publication route boundary is invalid');
        return maximum;
    },

    /** Returns every bounded Online pointer for one site bundle. */
    getSitePointers: async function (site, request) {
        const maximum = this.maximumRoutes();
        let response = await SERVICE.DefaultCmsOnlinePublicationPointerService.get({ tenant: request.tenant, authData: request.authData,
            options: { recursive: false, skipItemCache: true },
            transactionContext: request.transactionContext, query: { site: site, active: true }, searchOptions: { pageNumber: 1, pageSize: maximum + 1 } });
        let pointers = this.items(response);
        if (pointers.length > maximum) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_BOUNDARY', 'CMS site pointer boundary exceeded');
        return pointers;
    },
    /** Returns bounded active and inactive pointer lineage used to protect live and rollback media. */
    getRetentionPointers: async function (request) {
        const retention = CONFIG.get('cms')?.publication?.mediaGarbageCollection;
        const maximum = runtimeSettings.integer(retention, runtimeSettings.defaults.publication.mediaGarbageCollection, 'maximumPointers');
        let response = await SERVICE.DefaultCmsOnlinePublicationPointerService.get({ tenant: request.tenant,
            authData: request.authData, query: {}, skipcache: true, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: maximum + 1 } });
        let pointers = this.items(response);
        if (pointers.length > maximum) throw new CLASSES.NodicsError('CMS_PUBLICATION_MEDIA_RETENTION_BOUNDARY', 'CMS publication pointer retention boundary exceeded');
        if (!isCompleteGeneratedFind(response, maximum) ||
            pointers.some(row => row.tenant !== undefined && row.tenant !== request.tenant))
            throw new CLASSES.NodicsError('CMS_PUBLICATION_MEDIA_RETENTION_INCOMPLETE', 'The complete Online pointer set is required.');
        return pointers;
    },
    /** Resolves route-level and site-bundle delivery scopes from a manifest snapshot. */
    deliveryScopes: function (manifest) {
        let snapshot = manifest && manifest.snapshot;
        if (snapshot && (snapshot.bundleType === 'SITE' || snapshot.bundleType === 'SITE_INDEX') && Array.isArray(snapshot.routes)) return snapshot.routes;
        return snapshot ? [snapshot] : [];
    },
    /** Atomically switches one route scope to an immutable manifest. */
    activateScope: async function (manifest, scope, request) {
        let current = await this.getStoredPointer(scope, request);
        if (current && current.active !== false && current.manifestCode === manifest.code) {
            return { version: manifest.code, previousOnlineVersion: current.previousManifestCode };
        }
        let patch = { active: true, manifestCode: manifest.code,
            previousManifestCode: current && current.active !== false ? current.manifestCode : undefined,
            revision: Number(current && current.revision || 0) + 1,
            activatedBy: request.authData && (request.authData.principalId || request.authData.code), correlationId: request.correlationId || request.requestId };
        if (current) {
            let response = await SERVICE.DefaultCmsOnlinePublicationPointerService.update({ tenant: request.tenant, authData: request.authData,
                transactionContext: request.transactionContext,
                query: { code: current.code, revision: Number(current.revision || 0) }, model: patch });
            if (this.affected(response) !== 1) throw new CLASSES.NodicsError('CMS_PUBLICATION_POINTER_CONFLICT', 'CMS Online pointer revision conflict');
        } else {
            let key = [scope.site, scope.path, scope.locale, scope.channel, scope.accessMode].join('|');
            try {
                await SERVICE.DefaultCmsOnlinePublicationPointerService.save({ tenant: request.tenant, authData: request.authData,
                    transactionContext: request.transactionContext,
                    model: Object.assign({ code: crypto.createHash('sha256').update(key).digest('hex'), active: true,
                        site: scope.site, path: scope.path, locale: scope.locale, channel: scope.channel, accessMode: scope.accessMode }, patch) });
            } catch (error) {
                let winner = await this.getPointer(scope, request);
                if (!winner || winner.manifestCode !== manifest.code) throw error;
                return { version: manifest.code, previousOnlineVersion: winner.previousManifestCode };
            }
        }
        return { version: manifest.code, previousOnlineVersion: current && current.manifestCode };
    },
    /** Atomically switches either one route or every route in one site manifest. */
    activate: async function (manifest, request) {
        let scopes = this.deliveryScopes(manifest);
        if (!Array.isArray(scopes) || !scopes.length) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_MISSING', 'CMS publication contains no delivery scope');
        let activations = [];
        for (let scope of scopes) activations.push(await this.activateScope(manifest, scope, request));
        let previous = Array.from(new Set(activations.map(item => item.previousOnlineVersion).filter(Boolean)));
        return { version: manifest.code, previousOnlineVersion: previous.length === 1 ? previous[0] : undefined,
            routeCount: scopes.length };
    },
    /** Atomically disables every active pointer owned by one immutable manifest. */
    withdraw: async function (manifest, request) {
        let scopes = this.deliveryScopes(manifest);
        if (!Array.isArray(scopes) || !scopes.length) throw new CLASSES.NodicsError('CMS_PUBLICATION_ROUTE_MISSING', 'CMS publication contains no delivery scope');
        let count = 0;
        for (let scope of scopes) {
            let current = await this.getPointer(scope, request);
            if (!current) continue;
            if (current.manifestCode !== manifest.code) {
                throw new CLASSES.NodicsError('CMS_PUBLICATION_WITHDRAWAL_SCOPE_CONFLICT', 'CMS Online pointer belongs to a different release');
            }
            let response = await SERVICE.DefaultCmsOnlinePublicationPointerService.update({ tenant: request.tenant, authData: request.authData,
                transactionContext: request.transactionContext,
                query: { code: current.code, revision: Number(current.revision || 0) },
                model: { active: false, revision: Number(current.revision || 0) + 1,
                    correlationId: request.correlationId || request.requestId } });
            if (this.affected(response) !== 1) throw new CLASSES.NodicsError('CMS_PUBLICATION_POINTER_CONFLICT', 'CMS Online pointer revision conflict');
            count += 1;
        }
        return { version: manifest.code, routeCount: count };
    },
    /** Retention requires a complete, uncached result before an asset can be considered unreferenced. */
    getManifest: async function (code, request, forRetention = false) {
        let response = await SERVICE.DefaultCmsPublicationManifestService.get({ tenant: request.tenant, authData: request.authData,
            options: { recursive: false, skipItemCache: true },
            transactionContext: request.transactionContext,
            query: { code: code }, searchOptions: { pageNumber: 1, pageSize: forRetention ? 2 : 1 },
            ...(forRetention ? { skipcache: true } : {}) });
        if (forRetention && (!isCompleteGeneratedFind(response, 1) || response.result[0]?.code !== code ||
            response.result[0].tenant !== undefined && response.result[0].tenant !== request.tenant))
            throw new CLASSES.NodicsError('CMS_PUBLICATION_MEDIA_RETENTION_INCOMPLETE', 'A protected manifest could not be confirmed.');
        return this.items(response)[0];
    }
};
