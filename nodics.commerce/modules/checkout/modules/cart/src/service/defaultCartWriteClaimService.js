/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

'use strict';
const { createHash, randomUUID } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const {
    isConfirmedGeneratedRevisionUpdate
} = require('../../../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');

/**
 * @module cart/service/DefaultCartWriteClaimService
 * @description Serializes scoped basket edits and Checkout closure across Native processes and restarts.
 * @owner cart
 * @layer service
 * @override Preserve insert-only identity and the original Cart, entry, command and revision fences.
 */
module.exports = {
    /** Hashes the canonical basket claim fields for stable intent comparison. */
    hashClaimFields: function (fields) {
        return createHash('sha256')
            .update(
                JSON.stringify(fields, (_, value) =>
                    value && typeof value === 'object' && !Array.isArray(value)
                        ? Object.fromEntries(
                              Object.keys(value)
                                  .sort()
                                  .map((key) => [key, value[key]])
                          )
                        : value
                )
            )
            .digest('hex');
    },
    /** Returns the Cart conflict reported for stale or competing basket writes. */
    writeConflict: function () {
        return new CLASSES.NodicsError('ERR_CART_WRITE_CONFLICT');
    },
    /** Copies the JSON data stored in a durable claim. */
    copyClaimData: function (obj) {
        return JSON.parse(JSON.stringify(obj));
    },
    /** Retains numeric and decimal-string basket revisions as used by Native JSON clients. */
    suppliedRevision: function (value) {
        if (value === undefined) return undefined;
        const revision = typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value) ? Number(value) : value;
        if (!Number.isSafeInteger(revision) || revision < 0) throw this.writeConflict();
        return revision;
    },
    /** Advances a verified basket revision within the safe integer range. */
    nextRevision: function (value) {
        if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(value + 1)) throw this.writeConflict();
        return value + 1;
    },

    /**
     * Qualifies installed code uniqueness and native single-row revision predicates before first use.
     * @param {string} tenant Effective Cart persistence tenant.
     * @returns {Promise<*>} Resolves after verifying all three native storage fences.
     */
    qualify: async function (tenant) {
        const models = NODICS.getModels('cart', tenant);
        for (const schema of ['cart', 'cartEntry', 'cartWriteClaimRecord']) {
            const model = models?.[UTILS.createModelName(schema)];
            if (
                !model ||
                model.versioned === true ||
                model.primaryKey !== 'code' ||
                typeof model.compareAndSetItem !== 'function' ||
                typeof model.updateItems !== 'function' ||
                model.rawSchema?.definition?.revision?.type !== 'int' ||
                SERVICE.DefaultModelConcurrencyService.getField(model.rawSchema) ||
                model.dataBase?.getOptions?.()?.modelUpdateOptions?.upsert === true
            )
                throw this.writeConflict();
            const evidence = await SERVICE.DefaultDatabaseModelHandlerService.inspectIndexes(model);
            if (
                evidence?.versioned !== false ||
                !evidence.indexes?.some(
                    (index) =>
                        index.unique === true &&
                        !index.sparse &&
                        !index.partialFilterExpression &&
                        (!index.collation || index.collation.locale === 'simple') &&
                        index.key?.code === 1 &&
                        Object.keys(index.key).every((key) => ['code', 'tenant'].includes(key))
                )
            )
                throw this.writeConflict();
        }
    },
    /**
     * Reads a generated owner record by exact identity. Ambiguous rows never confirm a write.
     * @param {Object} service Installed generated model service.
     * @param {Object} context Scoped internal generated persistence context.
     * @param {Object} query Exact original row and revision predicate.
     * @returns {Promise<*>} Confirmed matching generated row or undefined.
     */
    one: async function (service, context, query) {
        const rows = await UTILS.readScopedGeneratedRows(service, { ...context, query }, 2, 1);
        if (rows.length > 1 || rows.some((row) => !row || Object.entries(query).some(([k, v]) => row[k] !== v)))
            throw this.writeConflict();
        return rows[0];
    },
    /**
     * Returns an exact generated-revision acknowledgement. No fallback may upsert.
     * @param {Object} service Installed generated model service.
     * @param {Object} context Scoped internal generated persistence context.
     * @param {Object} query Exact original row and revision predicate.
     * @param {Object} patch Approved owner successor fields.
     * @returns {Promise<*>} Whether exactly one original revision changed.
     */
    cas: async function (service, context, query, patch) {
        const result = await service.update({
            ...context,
            query,
            model: { $set: patch },
            options: { upsert: false, recursive: false }
        });
        return isConfirmedGeneratedRevisionUpdate(result);
    },
    /**
     * Reconciles ambiguous first use against the exact intended identity.
     * @param {Object} service Installed generated model service.
     * @param {Object} context Scoped internal generated persistence context.
     * @param {Object} query Exact original row and revision predicate.
     * @param {Object} record Original insert-only record.
     * @returns {Promise<*>} Confirmed retained record after insert or duplicate.
     */
    insert: async function (service, context, query, record) {
        try {
            await service.save({
                ...context,
                model: structuredClone(record),
                options: { insertOnly: true, recursive: false }
            });
        } catch (error) {
            const retained = await this.one(service, context, query);
            if (retained) return retained;
            throw error;
        }
        const retained = await this.one(service, context, query);
        if (!retained) throw this.writeConflict();
        return retained;
    },
    /**
     * Gets the admitted Cart and its private coordinator. Canonical typed participant checks precede private reads.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {boolean} [initialize] Whether first-use storage may be created.
     * @returns {Promise<*>} Scoped Cart and its private coordination services.
     */
    scope: async function (request, initialize = true) {
        const cartCode = request.cartCode || request.payload?.cartCode;
        if (
            !cartCode ||
            !request.tenant ||
            !request.ownerId ||
            (request.cartCode && request.payload?.cartCode && request.cartCode !== request.payload.cartCode)
        )
            throw this.writeConflict();
        const ops = SERVICE.DefaultCartOperationService;
        const cart = await ops.loadCart({ ...request, cartCode });
        const scope = this.copyClaimData({
            tenant: request.tenant,
            enterpriseCode: cart.enterpriseCode,
            ownerId: cart.ownerId,
            storeCode: cart.storeCode,
            cartCode: cart.code
        });
        const context = { tenant: request.tenant, authData: ops.serviceAuthData(request) };
        const key = { tenant: request.tenant, code: 'cartLock_' + this.hashClaimFields([scope.tenant, scope.cartCode]) };
        const journal = SERVICE.DefaultCartWriteClaimRecordService;
        if (initialize) await this.qualify(request.tenant);
        let lock = await this.one(journal, context, key);
        if (!lock && !initialize) return { cart, scope, key, context, journal, lock };
        if (!lock) {
            if (cart.active !== true || cart.status !== 'ACTIVE') throw new CLASSES.NodicsError('ERR_CART_CLOSED');
            lock = await this.insert(journal, context, key, { ...key, scope, state: 'FREE', revision: 0 });
        }
        if (!isDeepStrictEqual(lock.scope, scope)) throw this.writeConflict();
        return { cart, scope, key, context, journal, lock };
    },
    /**
     * Fences private coordinator transitions by its original epoch and state. A lost acknowledgement is confirmed only by readback.
     * @param {Object} s Verified Cart, exact scope, coordinator and storage context.
     * @param {Object} prior Read-back prior coordinator revision.
     * @param {Object} patch Approved owner successor fields.
     * @returns {Promise<*>} Confirmed new coordinator generation.
     */
    replace: async function (s, prior, patch) {
        const revision = this.nextRevision(prior.revision);
        const expected = { ...patch, revision };
        const query = { ...s.key, revision: prior.revision, state: prior.state };
        await this.cas(s.journal, s.context, query, expected);
        const current = await this.one(s.journal, s.context, s.key);
        if (!current || !Object.entries(expected).every(([key, value]) => isDeepStrictEqual(current[key], value)))
            throw this.writeConflict();
        return current;
    },
    /**
     * Identifies the exact original Checkout command and its admitted participant, without persisting bearer material.
     * @param {Object} s Verified Cart, exact scope, coordinator and storage context.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} orderCode Exact independently admitted Order identity.
     * @returns {string} Stable digest of the original placement and signed actor.
     */
    checkoutDigest: function (s, request, orderCode) {
        if (
            typeof orderCode !== 'string' ||
            !orderCode ||
            (request.payload?.orderCode && request.payload.orderCode !== orderCode) ||
            typeof request.idempotencyKey !== 'string' ||
            !request.idempotencyKey
        )
            throw this.writeConflict();
        return this.hashClaimFields([
            s.scope,
            'CHECKOUT',
            request.ownerRef,
            request.actorRef || [
                request.authData?.principalType,
                request.authData?.principalId,
                request.authData?.loginId
            ],
            orderCode,
            request.idempotencyKey
        ]);
    },
    /**
     * Reads the complete active entry set and retains its original codes and revisions in a stable order.
     * @param {Object} s Verified Cart, exact scope, coordinator and storage context.
     * @param {Object} request Admitted original participant or Checkout request.
     * @returns {Promise<*>} Ordered exact active entry identities and revisions.
     */
    entries: async function (s, request) {
        const rows = await SERVICE.DefaultCartOperationService.loadEntries({ ...request, cartCode: s.scope.cartCode });
        const codes = new Set();
        return rows
            .map((row) => {
                if (
                    row.tenant !== s.scope.tenant ||
                    row.enterpriseCode !== s.scope.enterpriseCode ||
                    row.ownerId !== s.scope.ownerId ||
                    row.cartCode !== s.scope.cartCode ||
                    row.status !== 'ACTIVE' ||
                    row.active !== true ||
                    !row.code ||
                    codes.has(row.code) ||
                    !Number.isSafeInteger(row.revision) ||
                    row.revision < 0
                )
                    throw this.writeConflict();
                codes.add(row.code);
                return { code: row.code, revision: row.revision };
            })
            .sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
    },
    /**
     * Builds an owner-private Checkout handle bound to an exact order, Cart business revision and claim epoch.
     * @param {Object} s Verified Cart, exact scope, coordinator and storage context.
     * @param {Object} lock Stored coordinator state.
     * @returns {Object} Private original scope, epoch and business revision.
     */
    checkoutHandle: function (s, lock) {
        return {
            cartCode: s.scope.cartCode,
            orderCode: lock.intent.orderCode,
            commandDigest: lock.commandDigest,
            epoch: lock.epoch,
            cartRevision: lock.intent.cartRevision,
            closed: lock.state === 'CLOSED'
        };
    },
    /**
     * Claims the currently open basket before the first Checkout effect, or reuses this exact original placement claim.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} orderCode Exact independently admitted Order identity.
     * @returns {Promise<*>} Original held Checkout handle.
     */
    acquireCheckout: async function (request, orderCode) {
        if (
            typeof orderCode !== 'string' ||
            !orderCode ||
            typeof request.idempotencyKey !== 'string' ||
            !request.idempotencyKey
        )
            throw this.writeConflict();
        const s = await this.scope(request),
            lock = s.lock;
        const commandDigest = this.checkoutDigest(s, request, orderCode);
        if (await this.one(s.journal, s.context, { tenant: s.scope.tenant, code: 'cartCompensated_' + commandDigest }))
            throw this.writeConflict();
        const envelopeRevision = this.suppliedRevision(request.expectedCartRevision);
        const bodyRevision = this.suppliedRevision(request.payload?.expectedCartRevision);
        if (envelopeRevision !== undefined && bodyRevision !== undefined && bodyRevision !== envelopeRevision)
            throw this.writeConflict();
        const expected = envelopeRevision ?? bodyRevision;
        if (
            ['PREPARED', 'EXECUTING', 'CLOSING', 'CLOSED'].includes(lock.state) &&
            lock.commandDigest === commandDigest
        ) {
            if (expected !== undefined && expected !== lock.intent.cartRevision) throw this.writeConflict();
            return this.checkoutHandle(s, lock);
        }
        if (s.cart.status !== 'ACTIVE' || s.cart.active !== true) throw new CLASSES.NodicsError('ERR_CART_CLOSED');
        if (lock.state !== 'FREE') throw this.writeConflict();
        const cart = await SERVICE.DefaultCartOperationService.loadCart({ ...request, cartCode: s.scope.cartCode });
        if (
            cart.status !== 'ACTIVE' ||
            cart.active !== true ||
            !Number.isSafeInteger(cart.revision) ||
            (expected !== undefined && expected !== cart.revision)
        )
            throw this.writeConflict();
        const entries = await this.entries(s, request);
        if (!entries.length) throw new CLASSES.NodicsError('ERR_CART_VALIDATION_FAILED');
        const claim = await this.replace(s, lock, {
            state: 'PREPARED',
            epoch: this.nextRevision(lock.revision),
            commandDigest,
            intent: { orderCode, cartRevision: cart.revision, entries }
        });
        return this.checkoutHandle(s, claim);
    },
    /**
     * Reads the original durable handle without creating a coordinator or changing an existing basket.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} orderCode Exact independently admitted Order identity.
     * @returns {Promise<*>} Matching retained handle or undefined.
     */
    retainedCheckout: async function (request, orderCode) {
        if (!orderCode || !request.idempotencyKey) throw this.writeConflict();
        const s = await this.scope(request, false),
            lock = s.lock;
        if (
            !lock ||
            !['PREPARED', 'EXECUTING', 'CLOSING', 'CLOSED'].includes(lock.state) ||
            lock.commandDigest !== this.checkoutDigest(s, request, orderCode)
        )
            return undefined;
        return this.checkoutHandle(s, lock);
    },
    /**
     * Adopts close-only fencing for an independently verified already-placed auction or historical order.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} orderCode Exact independently admitted Order identity.
     * @param {string[]} expectedEntryCodes Original CartEntry identities verified against the placed Order.
     * @returns {Promise<*>} Verified close-only handle.
     */
    adoptClosure: async function (request, orderCode, expectedEntryCodes) {
        if (!orderCode || !request.idempotencyKey) throw this.writeConflict();
        const s = await this.scope(request),
            lock = s.lock;
        const commandDigest = this.checkoutDigest(s, request, orderCode);
        if (
            !Array.isArray(expectedEntryCodes) ||
            !expectedEntryCodes.length ||
            expectedEntryCodes.some((code) => typeof code !== 'string' || !code) ||
            (await this.one(s.journal, s.context, { tenant: s.scope.tenant, code: 'cartCompensated_' + commandDigest }))
        )
            throw this.writeConflict();
        const expected = [...expectedEntryCodes].sort();
        if (['EXECUTING', 'CLOSING', 'CLOSED'].includes(lock.state) && lock.commandDigest === commandDigest) {
            if (
                !isDeepStrictEqual(
                    expected,
                    lock.intent.entries.map((entry) => entry.code)
                )
            )
                throw this.writeConflict();
            return this.checkoutHandle(s, lock);
        }
        if (lock.state !== 'FREE' || s.cart.status !== 'ACTIVE' || s.cart.active !== true) throw this.writeConflict();
        const cart = await SERVICE.DefaultCartOperationService.loadCart({ ...request, cartCode: s.scope.cartCode });
        if (cart.status !== 'ACTIVE' || cart.active !== true || !Number.isSafeInteger(cart.revision)) throw this.writeConflict();
        const active = await this.entries(s, request);
        const known = new Map(active.map((entry) => [entry.code, entry]));
        if (new Set(expected).size !== expected.length || active.some((entry) => !expected.includes(entry.code)))
            throw this.writeConflict();
        const entries = [];
        for (const code of expected) {
            if (known.has(code)) {
                entries.push(known.get(code));
                continue;
            }
            const retired = await this.one(
                SERVICE.DefaultCartEntryService,
                s.context,
                this.copyClaimData({
                    tenant: s.scope.tenant,
                    enterpriseCode: s.scope.enterpriseCode,
                    ownerId: s.scope.ownerId,
                    cartCode: s.scope.cartCode,
                    code
                })
            );
            if (
                !retired ||
                retired.status !== 'REMOVED' ||
                retired.active !== false ||
                !Number.isSafeInteger(retired.revision) ||
                retired.revision < 1
            )
                throw this.writeConflict();
            entries.push({ code, revision: retired.revision - 1 });
        }
        const held = await this.replace(s, lock, {
            state: 'CLOSING',
            epoch: this.nextRevision(lock.revision),
            commandDigest,
            intent: { orderCode, cartRevision: cart.revision, entries }
        });
        return this.checkoutHandle(s, held);
    },
    /**
     * Revalidates the original independently supplied command and exact epoch before any release or retirement.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {Object} claim Original internal Checkout handle.
     * @returns {Promise<*>} Validated original coordinator and scope.
     */
    matchCheckout: async function (request, claim) {
        const s = await this.scope(request);
        if (
            !claim ||
            !request.idempotencyKey ||
            !['PREPARED', 'EXECUTING', 'CLOSING', 'CLOSED'].includes(s.lock.state) ||
            claim.cartCode !== s.cart.code ||
            claim.epoch !== s.lock.epoch ||
            claim.commandDigest !== s.lock.commandDigest ||
            claim.cartRevision !== s.lock.intent.cartRevision ||
            claim.orderCode !== s.lock.intent.orderCode ||
            this.checkoutDigest(s, request, claim.orderCode) !== claim.commandDigest
        )
            throw this.writeConflict();
        return s;
    },
    /**
     * Wins the one dispatch transition. An ambiguous acknowledgement or concurrent winner cannot admit dispatch.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {Object} claim Original internal Checkout handle.
     * @returns {Promise<*>} Original handle only for the unique acknowledged winner.
     */
    startEffects: async function (request, claim) {
        const s = await this.matchCheckout(request, claim);
        if (s.lock.state !== 'PREPARED') throw this.writeConflict();
        const changed = await this.cas(
            s.journal,
            s.context,
            {
                ...s.key,
                revision: s.lock.revision,
                state: 'PREPARED',
                epoch: claim.epoch,
                commandDigest: claim.commandDigest
            },
            { state: 'EXECUTING', revision: this.nextRevision(s.lock.revision) }
        );
        if (!changed) throw this.writeConflict();
        const confirmed = await this.matchCheckout(request, claim);
        if (confirmed.lock.state !== 'EXECUTING') throw this.writeConflict();
        return this.checkoutHandle(confirmed, confirmed.lock);
    },
    /**
     * Releases only this command's still-executing claim after Checkout confirms terminal compensation.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} orderCode Exact independently admitted Order identity.
     * @returns {Promise<*>} Whether the exact terminal operation released its fence.
     */
    releaseCompensated: async function (request, orderCode) {
        if (!orderCode || !request.idempotencyKey) throw this.writeConflict();
        const s = await this.scope(request, false);
        const commandDigest = this.checkoutDigest(s, request, orderCode);
        if (!s.lock || !['EXECUTING', 'COMPENSATING'].includes(s.lock.state) || s.lock.commandDigest !== commandDigest)
            return false;
        if (s.cart.status !== 'ACTIVE' || s.cart.active !== true || s.cart.revision !== s.lock.intent.cartRevision)
            throw this.writeConflict();
        const held =
            s.lock.state === 'COMPENSATING' ? s.lock : await this.replace(s, s.lock, { state: 'COMPENSATING' });
        const receiptKey = { tenant: s.scope.tenant, code: 'cartCompensated_' + commandDigest };
        const receipt = await this.insert(s.journal, s.context, receiptKey, {
            ...receiptKey,
            state: 'DONE',
            revision: 0,
            scope: s.scope,
            epoch: held.epoch,
            intent: { orderCode }
        });
        if (
            !isDeepStrictEqual(receipt.scope, s.scope) ||
            receipt.state !== 'DONE' ||
            receipt.epoch !== held.epoch ||
            receipt.intent.orderCode !== orderCode
        )
            throw this.writeConflict();
        await this.replace(s, held, { state: 'FREE' });
        return true;
    },
    /**
     * Releases only the exact active Checkout epoch after its caller positively proves no business effect happened.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {Object} claim Original internal Checkout handle.
     * @returns {Promise<*>} Resolves after releasing the exact pre-effect epoch.
     */
    releaseCheckout: async function (request, claim) {
        const s = await this.matchCheckout(request, claim);
        if (
            s.lock.state !== 'PREPARED' ||
            s.cart.status !== 'ACTIVE' ||
            s.cart.active !== true ||
            s.cart.revision !== claim.cartRevision
        )
            throw this.writeConflict();
        await this.replace(s, s.lock, { state: 'FREE' });
    },
    /**
     * Reconciles one immutable business write using its frozen old revision or insert-only absence.
     * @param {Object} service Installed generated model service.
     * @param {Object} context Scoped internal generated persistence context.
     * @param {Object} query Exact original row and revision predicate.
     * @param {number} previousRevision Frozen previous row revision, or -1 for insert-only.
     * @param {Object} patch Approved owner successor fields.
     * @returns {Promise<*>} Resolves after exact successor readback.
     */
    apply: async function (service, context, query, previousRevision, patch) {
        const revision = previousRevision === -1 ? 0 : this.nextRevision(previousRevision);
        const successor = this.copyClaimData({ ...patch, revision });
        let saved;
        if (previousRevision === -1) {
            saved = await this.insert(service, context, query, { ...query, ...successor });
        } else {
            await this.cas(service, context, { ...query, revision: previousRevision }, successor);
            saved = await this.one(service, context, query);
        }
        if (!saved || !Object.entries(successor).every(([k, v]) => isDeepStrictEqual(saved[k], v))) throw this.writeConflict();
    },
    /**
     * Retires exact original active lines and basket, leaving the closed claim as evidence for the original command.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {Object} claim Original internal Checkout handle.
     * @returns {Promise<*>} Original public closure receipt.
     */
    finishCheckout: async function (request, claim) {
        const s = await this.matchCheckout(request, claim);
        if (s.lock.state === 'CLOSED') {
            if (s.cart.status !== 'PLACED' || s.cart.active !== false || s.cart.revision !== this.nextRevision(claim.cartRevision))
                throw this.writeConflict();
            return { cartCode: s.cart.code, cartClosed: true, orderedEntryCount: s.lock.intent.entries.length };
        }
        let closing = s.lock;
        if (!['CLOSING', 'EXECUTING'].includes(closing.state)) throw this.writeConflict();
        const expected = closing.intent.entries;
        if (!Array.isArray(expected)) throw this.writeConflict();
        if (closing.state === 'EXECUTING') closing = await this.replace(s, closing, { state: 'CLOSING' });
        const active = await this.entries(s, request);
        const pinned = new Map(expected.map((entry) => [entry.code, entry.revision]));
        if (pinned.size !== expected.length || active.some((entry) => pinned.get(entry.code) !== entry.revision))
            throw this.writeConflict();
        const identity = this.copyClaimData({
            tenant: s.cart.tenant,
            enterpriseCode: s.cart.enterpriseCode,
            ownerId: s.cart.ownerId
        });
        for (const entry of expected) {
            const query = { ...identity, cartCode: s.cart.code, code: entry.code };
            const retained = await this.one(SERVICE.DefaultCartEntryService, s.context, query);
            if (
                !retained ||
                !(
                    (retained.revision === entry.revision &&
                        retained.status === 'ACTIVE' &&
                        retained.active === true) ||
                    (retained.revision === this.nextRevision(entry.revision) &&
                        retained.status === 'REMOVED' &&
                        retained.active === false)
                )
            )
                throw this.writeConflict();
        }
        for (const entry of active) {
            await this.apply(
                SERVICE.DefaultCartEntryService,
                s.context,
                { ...identity, cartCode: s.cart.code, code: entry.code },
                entry.revision,
                { status: 'REMOVED', active: false }
            );
        }
        if ((await this.entries(s, request)).length) throw this.writeConflict();
        await this.apply(
            SERVICE.DefaultCartService,
            s.context,
            { ...identity, code: s.cart.code, storeCode: s.cart.storeCode },
            claim.cartRevision,
            { status: 'PLACED', active: false }
        );
        await this.replace(s, closing, { state: 'CLOSED' });
        return { cartCode: s.cart.code, cartClosed: true, orderedEntryCount: expected.length };
    },
    /**
     * Plans an entry compare-and-set under the original coordinator revision; absent entry identities require insert-only.
     * @param {Object} s Verified Cart, exact scope, coordinator and storage context.
     * @param {string} kind Owner edit operation.
     * @param {string} entryCode Original CartEntry or replacement Cart identity.
     * @param {Object} model Normalized owner mutation input.
     * @returns {Promise<*>} Frozen generated row predicate and desired successor.
     */
    planEntry: async function (s, kind, entryCode, model) {
        const query = this.copyClaimData({
            tenant: s.cart.tenant,
            enterpriseCode: s.cart.enterpriseCode,
            ownerId: s.cart.ownerId,
            cartCode: s.cart.code,
            code: entryCode
        });
        const before = await this.one(SERVICE.DefaultCartEntryService, s.context, query);
        if (kind !== 'ADD' && (!before || before.status !== 'ACTIVE' || before.active !== true)) throw this.writeConflict();
        if (before && (before.active !== true || !['ACTIVE', 'REMOVED'].includes(before.status))) throw this.writeConflict();
        // A caller-provided entry code cannot be rebound to a different product, SKU or participant.
        if (
            kind === 'ADD' &&
            before &&
            ['productCode', 'sku', 'variantCode', 'ownerRef'].some((key) => !isDeepStrictEqual(before[key], model[key]))
        )
            throw this.writeConflict();
        const patch =
            kind === 'ADD'
                ? Object.fromEntries(Object.entries(model).filter(([k]) => !['revision', 'correlationId'].includes(k)))
                : model;
        if (kind === 'ADD' && !before) patch.correlationId = model.correlationId;
        return { query, previous: before ? before.revision : -1, patch: this.copyClaimData(patch) };
    },
    /**
     * Admits one exact customer edit, persists its old entry revision and recovers the same write before releasing the Cart.
     * @param {Object} request Admitted original participant or Checkout request.
     * @param {string} kind Owner edit operation.
     * @param {string} entryCode Original CartEntry or replacement Cart identity.
     * @param {Object} model Normalized owner mutation input.
     * @returns {Promise<*>} Resolves after exact mutation and stable completion receipt.
     */
    edit: async function (request, kind, entryCode, model) {
        const s = await this.scope(request);
        const actor =
            request.actorRef?.code || request.authData?.principalId || request.authData?.loginId || request.ownerId;
        const fields = this.copyClaimData(model);
        delete fields.correlationId;
        delete fields.revision;
        const expectedRevision = this.suppliedRevision(request.payload?.expectedRevision);
        const intentDigest = this.hashClaimFields([kind, entryCode, fields, actor, expectedRevision]);
        const stableKey =
            request.idempotencyKey ||
            request.httpRequest?.headers?.['idempotency-key'] ||
            request.payload?.idempotencyKey;
        if (stableKey !== undefined && (typeof stableKey !== 'string' || !stableKey.trim() || stableKey.length > 256))
            throw this.writeConflict();
        const lock = s.lock;
        const commandDigest = stableKey
            ? this.hashClaimFields([s.scope, actor, stableKey])
            : lock.state === 'EDIT' && lock.intent.digest === intentDigest && lock.intent.implicit
              ? lock.commandDigest
              : randomUUID();
        const receiptKey = { tenant: s.scope.tenant, code: 'cartEdit_' + commandDigest };
        const prior = await this.one(s.journal, s.context, receiptKey);
        if (prior) {
            if (
                !isDeepStrictEqual(prior.scope, s.scope) ||
                prior.intent.digest !== intentDigest ||
                prior.state !== 'DONE'
            )
                throw this.writeConflict();
            if (lock.state === 'EDIT' && lock.commandDigest === commandDigest && lock.epoch === prior.epoch)
                await this.replace(s, lock, { state: 'FREE' });
            return;
        }
        let held = lock;
        if (lock.state === 'FREE') {
            const cart = await SERVICE.DefaultCartOperationService.loadCart({ ...request, cartCode: s.cart.code });
            if (cart.status !== 'ACTIVE' || cart.active !== true) throw new CLASSES.NodicsError('ERR_CART_CLOSED');
            if (expectedRevision !== undefined && expectedRevision !== cart.revision) throw this.writeConflict();
            s.cart = cart;
            const plan =
                kind === 'REPLACE'
                    ? {
                          patch: this.copyClaimData(model),
                          changed: Object.entries(model).some(([key, value]) => !isDeepStrictEqual(cart[key], value))
                      }
                    : await this.planEntry(s, kind, entryCode, model);
            if (kind === 'REPLACE' && !plan.changed && !stableKey) return;
            // Recheck finished stable keys after reading the FREE generation. CAS prevents ABA while planning.
            if (stableKey && (await this.one(s.journal, s.context, receiptKey))) throw this.writeConflict();
            held = await this.replace(s, lock, {
                state: 'EDIT',
                epoch: this.nextRevision(lock.revision),
                commandDigest,
                intent: { digest: intentDigest, implicit: !stableKey, cartRevision: cart.revision, kind, plan }
            });
        }
        if (held.state !== 'EDIT' || held.commandDigest !== commandDigest || held.intent.digest !== intentDigest)
            throw this.writeConflict();
        const { plan, cartRevision } = held.intent;
        if (kind !== 'REPLACE')
            await this.apply(SERVICE.DefaultCartEntryService, s.context, plan.query, plan.previous, plan.patch);
        const cartQuery = this.copyClaimData({
            tenant: s.cart.tenant,
            enterpriseCode: s.cart.enterpriseCode,
            ownerId: s.cart.ownerId,
            code: s.cart.code,
            storeCode: s.cart.storeCode,
            status: 'ACTIVE',
            active: true
        });
        if (kind !== 'REPLACE' || plan.changed) {
            await this.apply(
                SERVICE.DefaultCartService,
                s.context,
                cartQuery,
                cartRevision,
                kind === 'REPLACE' ? plan.patch : {}
            );
        }
        const receipt = await this.insert(s.journal, s.context, receiptKey, {
            ...receiptKey,
            scope: s.scope,
            state: 'DONE',
            revision: 0,
            epoch: held.epoch,
            intent: { digest: intentDigest }
        });
        if (
            receipt.state !== 'DONE' ||
            receipt.epoch !== held.epoch ||
            receipt.intent.digest !== intentDigest ||
            !isDeepStrictEqual(receipt.scope, s.scope)
        )
            throw this.writeConflict();
        await this.replace(s, held, { state: 'FREE' });
    }
};
