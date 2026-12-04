/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { isConfirmedGeneratedRevisionUpdate, generatedRevisionUpdateCount } = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

const ownerDefaults = require('../../config/properties').shoppingList;
const ownerSchemas = require('../schemas/schemas').shoppingList;

/**
 * @module shoppingList/src/service/defaultShoppingListOperationService
 * @description Owns shopping-list wishlist, compare, and save-for-later operations across caller contexts.
 * @layer service
 * @owner shoppingList
 * @override A later active module can extend DefaultShoppingListOperationService through the service loader using the same artifact name.
 */
module.exports = {
    /** Inserts the new owner model once and requires an exact generated save acknowledgement. */
    insert: async function (service, request, model) {
        const receipt = await service.save({ tenant: request.tenant, authData: request.authData, model,
            options: { insertOnly: true, recursive: false } });
        if (receipt?.code !== 'SUC_SAVE_00000' || receipt.failed === true || receipt.error || receipt.success === false ||
            receipt.acknowledged === false || (receipt.errors !== undefined && (!Array.isArray(receipt.errors) || receipt.errors.length)) ||
            !receipt.result || Object.entries(model).some(([key, value]) => !isDeepStrictEqual(receipt.result[key], value)))
            throw new Error('Shopping list insertion is unconfirmed');
    },
    /** Reads a single entry including removed history using the original owner and list identity. */
    entry: async function (request, list, code) {
        const query = { tenant: request.tenant, ownerId: request.ownerId, listCode: list.code, listType: list.listType, code };
        const [row] = await UTILS.readScopedGeneratedRows(SERVICE.DefaultShoppingListEntryService,
            { tenant: request.tenant, authData: request.authData, query }, 2, 1);
        if (row && (!['ACTIVE', 'REMOVED'].includes(row.status) || !Number.isSafeInteger(row.revision) || row.revision < 0))
            throw new Error('Shopping list entry is unavailable');
        return row;
    },
    /** Changes an existing owner entry by its retained revision and confirms the stored successor. */
    setEntryStatus: async function (request, list, entry, status) {
        const query = { tenant: request.tenant, ownerId: request.ownerId, listCode: list.code, listType: list.listType,
            code: entry.code, revision: entry.revision, status: entry.status };
        const revision = entry.revision + 1;
        if (!Number.isSafeInteger(revision)) throw new Error('Shopping list revision is unavailable');
        const result = await SERVICE.DefaultShoppingListEntryService.update({ tenant: request.tenant, authData: request.authData,
            query, model: { code: entry.code, status, revision }, options: { recursive: false, upsert: false } });
        if (!isConfirmedGeneratedRevisionUpdate(result)) throw new Error('Shopping list update is unconfirmed');
        const saved = await this.entry(request, list, entry.code);
        if (!saved || saved.status !== status || saved.revision !== revision || saved.productCode !== entry.productCode ||
            saved.variantCode !== entry.variantCode) throw new Error('Shopping list update is unconfirmed');
    },
    /**
     * Executes `policy` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    policy: function (tenant) { return { ...ownerDefaults.customerApi, ...CONFIG.get('shoppingList', tenant)?.customerApi }; },
    /** Delegates explicit store reference validation to its existing Store owner. @param {Object} request Caller context. @param {string} [persistedStoreCode] Owned list store. @returns {string} Store code. */
    storeCode: function (request, persistedStoreCode) {
        const service = SERVICE.DefaultStoreContextService;
        if (!service || typeof service.resolveStoreCode !== 'function') throw new Error('Store context service is unavailable');
        return service.resolveStoreCode(request, persistedStoreCode);
    },
    /**
     * Executes `supportedTypes` as a loader-visible operation owned by this module.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    supportedTypes: function (tenant) {
        const schemas = global.NODICS?.getModule?.('shoppingList')?.rawSchema || ownerSchemas;
        const listTypes = schemas.shoppingList?.definition?.listType?.enum;
        const entryTypes = schemas.shoppingListEntry?.definition?.listType?.enum;
        if (!Array.isArray(listTypes) || !Array.isArray(entryTypes)) throw new Error('Invalid shopping list types');
        const { supportedListTypes = listTypes.filter(type => entryTypes.includes(type)) } = this.policy(tenant);
        if (!Array.isArray(supportedListTypes) ||
            supportedListTypes.some(type => typeof type !== 'string' || !listTypes.includes(type) || !entryTypes.includes(type))) {
            throw new Error('Invalid shopping list types');
        }
        return new Set(supportedListTypes);
    },
    /**
     * Executes `normalizeType` as a loader-visible operation owned by this module.
     * @param {*} listType Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    normalizeType: function (listType, tenant) {
        const value = String(listType || '').toUpperCase();
        if (!this.supportedTypes(tenant).has(value)) throw new Error('Unsupported shopping list type');
        return value;
    },
    /**
     * Executes `listCode` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    listCode: function (request) {
        return ['shoppingList', request.tenant, request.ownerId, this.normalizeType(request.listType, request.tenant), this.storeCode(request)].join(':');
    },
    /**
     * Executes `limit` as a loader-visible operation owned by this module.
     * @param {*} listType Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    limit: function (listType, tenant) {
        const policy = this.policy(tenant);
        const maximum = listType === 'COMPARE' ? policy.maximumCompareItems :
            listType === 'SAVE_FOR_LATER' ? policy.maximumSaveForLaterItems : policy.maximumWishlistItems;
        if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('Invalid shopping list item limit');
        return maximum;
    },
    /**
     * Executes `entryCode` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @param {*} listCode Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    entryCode: function (request, listCode) {
        const payload = request.payload || {};
        return [listCode, payload.productCode, payload.variantCode || 'default'].join('|');
    },
    /**
     * Executes `listModel` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    listModel: function (request) {
        const payload = request.payload || {}, query = request.query || {}, listType = this.normalizeType(request.listType, request.tenant);
        return {
            code: this.listCode(request),
            tenant: request.tenant,
            ownerId: request.ownerId,
            listType,
            storeCode: this.storeCode(request),
            locale: payload.locale || query.locale || this.policy(request.tenant).defaultLocale,
            status: 'ACTIVE',
            active: true,
            revision: 0,
            correlationId: request.correlationId || request.requestId || crypto.createHash('sha1').update([request.tenant, request.ownerId, listType].join('|')).digest('hex')
        };
    },
    /**
     * Executes `loadList` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    loadList: async function (request) {
        const listCode = this.listCode(request);
        const query = { tenant: request.tenant, ownerId: request.ownerId, code: listCode, status: 'ACTIVE' };
        const [existing] = await UTILS.readScopedGeneratedRows(SERVICE.DefaultShoppingListService,
            { tenant: request.tenant, authData: request.authData, query }, 2, 1);
        if (existing) {
            this.storeCode({ storeCode: existing.storeCode });
            this.storeCode(request, existing.storeCode);
            if (existing.listType !== this.normalizeType(request.listType, request.tenant) ||
                !Number.isSafeInteger(existing.revision) || existing.revision < 0) throw new Error('Shopping list identity is unavailable');
            return existing;
        }
        const model = this.listModel(request);
        let insertFailure;
        try { await this.insert(SERVICE.DefaultShoppingListService, request, model); }
        catch (error) { insertFailure = error; }

        const [created] = await UTILS.readScopedGeneratedRows(SERVICE.DefaultShoppingListService,
            { tenant: request.tenant, authData: request.authData, query }, 2, 1);
        if (!created || created.storeCode !== model.storeCode || created.listType !== model.listType ||
            !Number.isSafeInteger(created.revision) || created.revision < 0)
            throw insertFailure || new Error('Shopping list insertion is unconfirmed');
        return created;
    },
    /**
     * Executes `loadEntries` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @param {*} list Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    loadEntries: async function (request, list) {
        const query = { tenant: request.tenant, ownerId: request.ownerId, listCode: list.code, status: 'ACTIVE' };
        return UTILS.readScopedGeneratedRows(SERVICE.DefaultShoppingListEntryService,
            { tenant: request.tenant, authData: request.authData, query }, this.limit(list.listType, request.tenant));
    },
    /**
     * Executes `response` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @param {*} list Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    response: async function (request, list) {
        const { pendingAddition, ...publicList } = list;
        return { list: publicList, entries: await this.loadEntries(request, list) };
    },
    /**
     * Executes `read` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    read: async function (request) {
        return this.response(request, await this.loadList(request));
    },
    /** Changes one customer's list admission only from the observed revision. A concurrent worker may already have advanced it. */
    changeAdmission: async function (request, list, pendingAddition) {
        const revision = list.revision + 1;
        if (!Number.isSafeInteger(revision)) throw new Error('Shopping list revision is unavailable');
        const query = { tenant: request.tenant, ownerId: request.ownerId, code: list.code, listType: list.listType,
            storeCode: list.storeCode, status: 'ACTIVE', revision: list.revision };
        const receipt = await SERVICE.DefaultShoppingListService.update({ tenant: request.tenant, authData: request.authData,
            query, model: { code: list.code, revision, pendingAddition }, options: { recursive: false, upsert: false } });
        const changed = generatedRevisionUpdateCount(receipt);
        if (changed === undefined)
            throw new Error('Shopping list admission is unconfirmed');
        const current = await this.loadList(request);
        if (current.revision < revision) throw new Error('Shopping list admission is unconfirmed');
        if (current.revision === revision && changed === 1 &&
            !isDeepStrictEqual(current.pendingAddition, pendingAddition)) throw new Error('Shopping list admission is unconfirmed');
        return current;
    },
    /** Finishes a previously admitted addition under the same customer and Store, using its original entry revision. */
    finishAddition: async function (request, list) {
        const pending = list.pendingAddition;
        if (!pending || !Object.keys(pending).length) return list;
        if (!Number.isSafeInteger(pending.previousRevision) || pending.previousRevision < -1 ||
            typeof pending.productCode !== 'string' || !pending.productCode ||
            (pending.variantCode !== undefined && typeof pending.variantCode !== 'string'))
            throw new Error('Shopping list admission is unavailable');
        const code = this.entryCode({ payload: pending }, list.code);
        const matches = row => row && row.productCode === pending.productCode && row.variantCode === pending.variantCode;
        let entry = await this.entry(request, list, code);
        const completed = row => matches(row) && (row.revision > pending.previousRevision + 1 ||
            row.revision === pending.previousRevision + 1 && row.status === 'ACTIVE');
        if (!completed(entry)) {
            try {
                if (pending.previousRevision === -1 && !entry) {
                    await this.insert(SERVICE.DefaultShoppingListEntryService, request, {
                        code, tenant: request.tenant, ownerId: request.ownerId, listCode: list.code, listType: list.listType,
                        productCode: pending.productCode, ...(pending.variantCode === undefined ? {} : { variantCode: pending.variantCode }),
                        status: 'ACTIVE', active: true, revision: 0, correlationId: pending.correlationId
                    });
                } else if (matches(entry) && entry.revision === pending.previousRevision && entry.status === 'REMOVED') {
                    await this.setEntryStatus(request, list, entry, 'ACTIVE');
                } else throw new Error('Shopping list entry identity is unavailable');
            } catch (error) {
                if (!completed(await this.entry(request, list, code))) throw error;
            }
            entry = await this.entry(request, list, code);
            if (!completed(entry)) throw new Error('Shopping list addition is unconfirmed');
        }
        return this.changeAdmission(request, list, {});
    },
    /** Reserves one free place on the existing owner list before adding or reactivating its entry. */
    addEntry: async function (request) {
        const { productCode, variantCode } = request.payload || {};
        if (typeof productCode !== 'string' || !productCode || variantCode !== undefined && typeof variantCode !== 'string')
            throw new Error('Product code is required for shopping list entry');
        let list = await this.loadList(request);
        const code = this.entryCode({ payload: { productCode, variantCode } }, list.code);
        for (let attempt = 0; attempt < 2; attempt++) {
            list = await this.finishAddition(request, list);
            if (list.pendingAddition && Object.keys(list.pendingAddition).length) continue;
            const current = await this.loadEntries(request, list);
            const existing = await this.entry(request, list, code);
            if (existing && (existing.productCode !== productCode || existing.variantCode !== variantCode))
                throw new Error('Shopping list entry identity is unavailable');
            if (existing?.status === 'ACTIVE') return this.response(request, list);
            if (current.length >= this.limit(list.listType, request.tenant)) throw new Error('Shopping list item limit exceeded');
            const admission = { productCode, ...(variantCode === undefined ? {} : { variantCode }),
                previousRevision: existing?.revision ?? -1,
                correlationId: request.correlationId || request.requestId || list.correlationId };
            list = await this.changeAdmission(request, list, admission);
            if (isDeepStrictEqual(list.pendingAddition, admission)) {
                list = await this.finishAddition(request, list);
                return this.response(request, list);
            }
        }
        throw new Error('Shopping list changed; retry the original addition');
    },
    /**
     * Executes `removeEntry` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    removeEntry: async function (request) {
        if (!request.entryCode) throw new Error('Shopping list entry code is required');
        const list = await this.loadList(request);
        const entry = await this.entry(request, list, request.entryCode);
        if (entry?.status === 'ACTIVE') await this.setEntryStatus(request, list, entry, 'REMOVED');
        return this.response(request, list);
    },
    /**
     * Executes `clear` as a loader-visible operation owned by this module.
     * @param {*} request Value defined by the owning module contract.
     * @returns {*} Result defined by the owning module contract.
     * @override Later-loaded modules may replace this member through the standard merge contract.
     */
    clear: async function (request) {
        const list = await this.loadList(request);
        const entries = await this.loadEntries(request, list);
        for (const entry of entries) {
            await this.removeEntry(Object.assign({}, request, { entryCode: entry.code }));
        }
        return this.response(request, list);
    }
};
