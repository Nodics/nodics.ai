/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/* Nodics - governed by the repository LICENSE. */

/**
 * @module cms/service/designer/defaultCmsDesignerReadService
 * @description Reopens bounded, explicitly owned Staged page compositions without adopting legacy content.
 * @owner cms
 * @layer service
 * @override Extend faithful draft projections through the CMS owner; never flatten unsupported relationships.
 */
const crypto = require('crypto');
const _ = require('lodash');
const cmsUtilities = require('../../utils/utils');

module.exports = {
    /** Initializes this owner service. */
    init: function () { return Promise.resolve(true); },
    /** Completes service initialization. */
    postInit: function () { return Promise.resolve(true); },

    /** Lists only explicitly owned page heads; the existing complete-read bound is never increased or truncated. */
    listPages: async function (request) {
        const scope = await this.readScope(request);
        const rows = await this.currentHeads('DefaultCmsPageService', request, {
            'authoringScope.enterpriseCode': scope.enterpriseCode,
            'authoringScope.catalogCode': scope.catalogCode,
            'authoringScope.siteCode': scope.siteCode
        }, scope);
        const pages = rows.filter(row => row.active === true).map(row => ({ code: row.code, name: row.name || row.code }));
        this.access().authorize(request, 'cms.backoffice.view');
        return { result: { pages } };
    },

    /** Reads exact current heads, retaining placement, locale and Media identities for a faithful bounded nested draft. */
    getDraft: async function (request) {
        const scope = await this.readScope(request), input = request.cmsDesigner || request.body || {};
        if (input.pageCode && input.page?.code && input.pageCode !== input.page.code) this.access().deny();
        const pageCode = input.pageCode || input.page?.code;
        const evidence = [];
        const exact = async (service, code) => {
            const rows = await this.access().assertIdentity(service, request, code, scope);
            if (!rows.length) {
                if (service === 'DefaultCmsPageService') throw new CLASSES.NodicsError('ERR_CMS_00088', 'The page has no saved record in this authoring scope.');
                this.fail('A referenced saved component is unavailable. Inspect the page before editing.');
            }
            const head = this.heads(rows)[0];
            if (head.active !== true) this.fail('This saved record is inactive. Inspect its retained history instead.');
            evidence.push([service, head]);
            return head;
        };
        const related = async (service, query) => {
            const heads = await this.currentHeads(service, request, query, scope);
            // Retired heads are part of the source stamp, but never replaced with an older active version.
            heads.forEach(head => evidence.push([service, head]));
            return heads.filter(row => row.active === true);
        };
        const page = await exact('DefaultCmsPageService', pageCode);
        const issues = [];
        if (!Array.isArray(page.cmsSite) || page.cmsSite.length !== 1 || page.cmsSite[0] !== scope.siteCode)
            issues.push('This page has a shared or unsupported Site binding.');
        if (page.cmsComponents !== undefined && (!Array.isArray(page.cmsComponents) || page.cmsComponents.length))
            issues.push('This page contains embedded components that this editor cannot safely change.');
        const seen = new Set([page.code]);
        const limits = SERVICE.DefaultCmsDesignerCompositionService.authoringPolicy();
        let count = 0;
        const sectionsFor = async (source, depth) => {
            const placements = await related('DefaultCmsComponentDetailService', { source });
            if (placements.length && depth > limits.maximumCompositionDepth) this.fail('This composition exceeds the supported nesting depth.');
            const sections = [];
            for (const placement of placements.sort((left, right) => left.index - right.index || left.code.localeCompare(right.code))) {
                if (!Number.isSafeInteger(placement.index) || placement.index < 0 || typeof placement.slot !== 'string' || !placement.slot)
                    this.fail('The saved placement order or slot is invalid.');
                if (seen.has(placement.target)) this.fail('This composition reuses a component or contains a cycle. Inspect its shared relationships before editing.');
                if (++count > limits.maximumCompositionComponents) this.fail('This composition exceeds the supported number of content blocks.');
                seen.add(placement.target);
                const component = await exact('DefaultCmsComponentService', placement.target);
                if (component.properties !== undefined && !_.isPlainObject(component.properties)) this.fail('The saved component content is not compatible with this editor.');
                const nested = await sectionsFor(component.code, depth + 1);
                if (component.subComponents !== undefined && (!Array.isArray(component.subComponents) || component.subComponents.some(value =>
                    !nested.some(section => section.code === (typeof value === 'string' ? value : value?.code)))))
                    issues.push('A nested reference does not match the saved parent placements. Inspect its relationships before editing.');
                const localizations = await related('DefaultCmsComponentLocalizationService', { componentCode: component.code });
                if (localizations.some(row => typeof row.locale !== 'string' || !row.locale.trim() ||
                    row.properties !== undefined && !_.isPlainObject(row.properties) || row.seo !== undefined && !_.isPlainObject(row.seo)))
                    this.fail('The saved translation content is not compatible with this editor.');
                if (new Set(localizations.map(row => row.locale)).size !== localizations.length) this.fail('The saved component has ambiguous translations.');
                const media = await related('DefaultCmsComponentMediaService', { componentCode: component.code });
                sections.push({ code: placement.code, slot: placement.slot, index: placement.index, components: [{
                    code: component.code, typeCode: component.typeCode, renderer: component.renderer,
                    accessMode: component.accessMode, properties: _.cloneDeep(component.properties || {}),
                    ...(nested.length ? { sections: nested } : {}),
                    localizations: localizations.map(row => ({ code: row.code, locale: row.locale,
                        properties: _.cloneDeep(row.properties || {}), seo: _.cloneDeep(row.seo), status: row.status })),
                    media: media.map(row => _.pick(row, ['code', 'componentMediaCode', 'mediaCode', 'mediaSetCode',
                        'mediaType', 'role', 'slot', 'localeCode', 'position', 'altText', 'caption']))
                }] });
            }
            return sections;
        };
        const sections = await sectionsFor(page.code, 0);
        const routes = await related('DefaultCmsPageRouteService', { page: page.code });
        if (routes.some(route => route.site !== scope.siteCode)) this.access().deny();
        if (routes.length > 1) issues.push('This page has multiple routes. Choose a route in a specialized editor before changing its composition.');
        const navigation = routes.length === 1 ? await related('DefaultCmsNavigationNodeService', {
            site: scope.siteCode, targetPage: page.code, nodeType: 'PAGE', locale: routes[0].locale, channel: routes[0].channel
        }) : [];
        // A site may point its menu directly at the route instead of the page.
        if (routes.length === 1) navigation.push(...await related('DefaultCmsNavigationNodeService', {
            site: scope.siteCode, targetRoute: routes[0].code, nodeType: 'ROUTE', locale: routes[0].locale, channel: routes[0].channel
        }));
        if (navigation.some(node => node.restrictions !== undefined &&
            (!Array.isArray(node.restrictions) || node.restrictions.length)))
            issues.push('This menu has additional access rules. Review it in the navigation workspace before editing this page.');
        if (navigation.length > 1) issues.push('This page has multiple menu entries. Inspect them in the navigation workspace before editing its composition.');
        const draft = {
            catalogCode: scope.catalogCode, siteCode: scope.siteCode, templateCode: page.template,
            page: { code: page.code, name: page.name || page.code, typeCode: page.typeCode, renderer: page.renderer },
            sections, ...(routes.length === 1 ? { route: _.pick(routes[0], ['code', 'path', 'locale', 'channel',
                'routeType', 'redirectPath', 'deliveryState', 'accessMode']) } : {}),
            ...(navigation.length === 1 ? { navigation: _.pick(navigation[0], ['code', 'site', 'parent',
                'name', 'title', 'nodeType', 'targetPage', 'targetRoute', 'position', 'status', 'locale', 'channel', 'restrictions']) } : {})
        };
        const impact = await this.sharedPlacements(request, draft, scope);
        if (impact.length) {
            evidence.push(['placements', impact]);
            if (input.sharedEdit === 'COPY') {
                draft.sharedEdit = 'COPY';
                const composer = SERVICE.DefaultCmsDesignerCompositionService;
                const targets = new Set(impact.map(row => row.target));
                for (const entry of composer.compositionEntries(draft)) {
                    if (!targets.has(entry.component.code)) continue;
                    await this.copyBlock(request, scope, entry.component, page.code, composer);
                }
            } else if (input.sharedEdit === 'ALL') {
                await this.verifySharedPages(request, scope, impact);
                draft.sharedEdit = 'ALL';
            } else issues.push('A content block is used outside this draft. Review its placements or use a separate block before saving.');
        }
        if (draft.sharedEdit) evidence.push(['editScope', draft.sharedEdit]);
        this.access().authorize(request, 'cms.backoffice.view');
        const sourceVersion = crypto.createHash('sha256').update(this.stable(evidence)).digest('hex');
        return { result: { draft: Object.assign(draft, { sourceVersion }), editable: issues.length === 0,
            issues: [...new Set(issues)], additionalPlacements: impact.length, sourceVersion } };
    },

    /** Check shared content on open and again at save. Reveal no foreign page identifiers. */
    sharedPlacements: async function (request, draft, scope) {
        const planned = SERVICE.DefaultCmsDesignerCompositionService.compositionEntries(draft).map(entry => entry.placement);
        if (!planned.length) return [];
        const targets = [...new Set(planned.map(item => item.target))];
        const rows = await this.currentHeads('DefaultCmsComponentDetailService', request, { target: { $in: targets } }, scope);
        return rows.filter(row => row.active === true && !planned.some(item =>
            item.code === row.code && item.source === row.source && item.target === row.target))
            .sort((a, b) => a.code.localeCompare(b.code));
    },

    /** Reuse only logical Media links, regenerating all copied child identities. */
    copyBlock: async function (request, scope, block, page, composer) {
        const code = composer.derivedCode('copy', [page, block.code]);
        if ((await this.access().assertIdentity('DefaultCmsComponentService', request, code, scope)).length)
            this.fail('The page copy already exists. Reopen the page before editing.');
        block.code = code;
        for (const row of block.localizations || []) {
            delete row.code;
            row.code = composer.localizationModel(block, row).code;
        }
        for (const [index, row] of (block.media || []).entries()) {
            delete row.code;
            delete row.componentMediaCode;
            row.code = composer.mediaModel(block, row, index).code;
        }
        for (const section of block.sections || []) {
            for (const child of section.components) await this.copyBlock(request, scope, child, page, composer);
            section.code = composer.sectionCode(code, section, section.components[0]);
        }
    },

    /** Editing everywhere requires write access to every direct page in the same site. */
    verifySharedPages: async function (request, scope, rows) {
        this.access().authorize(request, 'cms.authoring.write');
        for (const row of rows) {
            const pages = await this.access().assertIdentity('DefaultCmsPageService', request, row.source, scope, true);
            if (this.heads(pages)[0]?.active !== true) this.access().deny();
        }
    },

    /** Never infer shared-write intent from a submitted component identity. */
    placementIssue: async function (request, draft, scope) {
        const rows = await this.sharedPlacements(request, draft, scope);
        if (!rows.length) return;
        if (draft.sharedEdit === 'ALL' && draft.sourceVersion) {
            const current = (await this.getDraft(request)).result;
            if (current.editable && current.sourceVersion === draft.sourceVersion &&
                current.draft.sharedEdit === 'ALL' && this.stable(rows) ===
                this.stable(await this.sharedPlacements(request, current.draft, scope))) return;
        }
        return 'A content block is used outside this draft. Review its placements or use a separate block before saving.';
    },

    /** Resolves candidate identities globally before relationship filters, so moved or retired history cannot reappear. */
    currentHeads: async function (service, request, query, scope) {
        const candidates = await this.access().records(service, request, query);
        const codes = this.heads(candidates).map(row => row.code);
        if (!codes.length) return [];
        const all = await this.access().records(service, request, { code: { $in: codes } });
        if (all.some(row => !this.access().matches(row, scope, service))) this.access().deny();
        const heads = this.heads(all);
        if (heads.length !== codes.length) this.access().deny();
        return heads.filter(row => this.access().queryMatches(row, query));
    },

    /** Pins the original employee and explicit Site/Catalog on the authoring runtime only. */
    readScope: async function (request) {
        if (CONFIG.get('runtimeRole')?.publication !== 'STAGED') this.access().deny();
        return this.access().scope(request, 'cms.backoffice.view');
    },

    /** Chooses current heads without resurrecting inactive history or accepting tied/malformed versions. */
    heads: function (rows) {
        try {
            // Standalone validation can run before the module loader builds UTILS.
            const registry = typeof UTILS !== 'undefined' && 'cmsCurrentRecordHeads' in UTILS ? UTILS : cmsUtilities;
            return registry.cmsCurrentRecordHeads(rows);
        } catch (_) {
            this.access().deny();
        }
    },

    /** Canonicalizes source records for an opaque preflight stamp; it is not a transaction or write lock. */
    stable: function (value) {
        const normalize = item => Array.isArray(item) ? item.map(normalize) : _.isPlainObject(item)
            ? Object.fromEntries(Object.keys(item).sort().map(key => [key, normalize(item[key])])) : item;
        return JSON.stringify(normalize(value));
    },
    /** Uses the existing CMS input failure for unsupported saved record shapes. */
    fail: function (message) { throw new CLASSES.NodicsError('ERR_CMS_00100', message); },
    /** Reuses the sole Designer admission and generated-read authority. */
    access: function () { return SERVICE.DefaultCmsDesignerAccessService; }
};
