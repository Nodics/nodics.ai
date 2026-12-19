/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

const { errno } = require('node:os').constants;
const ownerStatuses = require('./statusDefinitions');
const providerCodes = new Set(['DR_DOWN', 'Error', 'TypeError', 'RangeError', 'AbortError', 'TimeoutError']);

const ownerDefaults = require('../../config/properties').media;
const { getHashes } = require('node:crypto');

/**
 * @module nodics.wcms/media/src/utils/utils
 * @description Resolves Media publication policy through its runtime-selected owner.
 * @layer module
 * @owner media
 * @override Project modules may add media utility methods through the standard layered utility merge path.
 */
module.exports = {
    /**
     * Resolve the review destination only. Never infer reuse rights, delivery or disposal from a schema name.
     * @param {Object} media Current Media record with its owning aggregate type.
     * @returns {string|undefined} One unambiguous module when installed on this receiver.
     */
    mediaNoticeOwner: function (media) {
        if (media.ownerModule !== undefined)
            return typeof media.ownerModule === 'string' && /^[A-Za-z][A-Za-z0-9_.-]*$/.test(media.ownerModule)
                ? media.ownerModule : undefined;
        if (!media.ownerReference || typeof media.ownerType !== 'string' || typeof NODICS === 'undefined' ||
            typeof NODICS.getModules !== 'function') return;
        const owners = [];
        for (const [name, module] of Object.entries(NODICS.getModules() || {})) {
            for (const [key, schema] of Object.entries(module?.rawSchema || {})) {
                if (schema?.model !== true || schema.active === false) continue;
                const type = key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
                if (type === media.ownerType) owners.push(name);
            }
        }
        return owners.length === 1 ? owners[0] : undefined;
    },

    /** A timed use ends at its UTC instant. Only an omitted bound preserves an undated approval. */
    mediaReferenceLicenseCurrent: function (evidence) {
        if (!evidence || !Object.hasOwn(evidence, 'licenseExpiresAt')) return true;
        const value = evidence.licenseExpiresAt;
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return false;
        const time = Date.parse(value);
        return time > Date.now() && new Date(time).toISOString() === (value.length === 20 ? value.slice(0, -1) + '.000Z' : value);
    },

    /** Parses persisted Media date fields and operator clocks without coercing missing values to the epoch. */
    mediaTimestamp: function (value) {
        if (value instanceof Date) return value.getTime();
        if (typeof value === 'number' || (typeof value === 'string' && value.trim())) return new Date(value).getTime();
        return NaN;
    },
    /** A sweep may inspect an earlier cutoff. A future caller clock never shortens retention. */
    mediaRetentionClock: function (value) {
        const now = Date.now();
        return value === undefined ? now : Math.min(now, this.mediaTimestamp(value));
    },
    /** Both successful unlink and verified absence allow recovery for this exact storage location. */
    mediaRemovalConfirmed: function (receipt, location) {
        return typeof receipt?.removed === 'boolean' && receipt.success !== false && !receipt.error &&
            receipt.failed !== true && receipt.acknowledged !== false &&
            (receipt.errors == null || Array.isArray(receipt.errors) && !receipt.errors.length) &&
            (receipt.providerCode === undefined || receipt.providerCode === location.providerCode) &&
            (receipt.storageKey === undefined || receipt.storageKey === location.storageKey);
    },
    /** Checks bounded generated reads before trusting positive metadata or acting on a page. Existing single-model extension projections remain supported by callers. */
    mediaPageConfirmed: function (response, rows, maximum, complete = false) {
        return response != null && (response.code === undefined || response.code === 'SUC_FIND_00000') &&
            response.success !== false && response.failed !== true && response.acknowledged !== false && !response.error &&
            !(Object.hasOwn(response, 'data') && Object.hasOwn(response, 'result')) &&
            (response.errors == null || Array.isArray(response.errors) && !response.errors.length) &&
            [response.responseCode, response.statusCode].every(status => status === undefined ||
                Number(status) >= 200 && Number(status) < 300) &&
            Array.isArray(rows) && rows.length <= maximum && [response.count, response.total].every(total =>
                total === undefined || Number.isSafeInteger(total) && total >= rows.length && (!complete || total === rows.length)) &&
            (response.count === undefined || response.total === undefined || response.count === response.total);
    },
    /** Retains the bounded diagnostic/retry window and refuses malformed inputs before querying a model. */
    mediaOperationalPageSize: function (supplied) {
        const size = supplied === undefined ? 100 : typeof supplied === 'string' && supplied.trim() ? Number(supplied) : supplied;
        if (!Number.isSafeInteger(size) || size < 1) throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media page size');
        return Math.min(size, 500);
    },
    /** Resolves a technical setting from its effective group and its existing Media owner default. */
    mediaPolicySetting: function (policy, section, key) {
        const defaults = section === 'topology' ? ownerDefaults.publication.topology : ownerDefaults[section];
        return policy?.[key] === undefined ? defaults?.[key] : policy[key];
    },

    /** Validates a finite integral bound before storage, parsing, lookup or retry. */
    mediaPolicyInteger: function (policy, section, key, minimum = 1) {
        const value = this.mediaPolicySetting(policy, section, key);
        if (!Number.isSafeInteger(value) || value < minimum) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media policy limit for ' + key);
        }
        return value;
    },

    /** Requires a nonblank technical owner selection without deriving it from an unrelated Media subgroup. */
    mediaPolicyText: function (policy, section, key) {
        const value = this.mediaPolicySetting(policy, section, key);
        if (typeof value !== 'string' || !value.trim() || /[\r\n]/.test(value)) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media policy selection for ' + key);
        }
        return value;
    },

    /** Resolves an owner allowlist without silently replacing explicit denials or invalid settings. */
    mediaPolicyList: function (policy, section, key) {
        const value = this.mediaPolicySetting(policy, section, key);
        if (!Array.isArray(value) || value.some(entry => typeof entry !== 'string' || !entry.trim())) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media policy list for ' + key);
        }
        return [...value];
    },
    /** Admits the two supported content dispositions at the Media HTTP and policy boundaries. */
    mediaContentDisposition: function (policy) {
        const value = this.mediaPolicyText(policy, 'delivery', 'contentDisposition');
        if (!['inline', 'attachment'].includes(value)) throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media content disposition');
        return value;
    },

    /** Resolves the algorithm for new uploads independently of immutable legacy record digest interpretation. */
    mediaUploadChecksum: function (policy) {
        const value = this.mediaPolicyText(policy, 'upload', 'checksumAlgorithm');
        if (!getHashes().includes(value)) throw new CLASSES.NodicsError('ERR_MED_00012', 'Invalid Media checksum algorithm');
        return value;
    },
    /** Reads a finite, positive Media publication limit from the effective owner policy. */
    mediaPublicationLimit: function (policy, key) {
        const value = policy?.[key];
        if (!Number.isSafeInteger(value) || value < 1) {
            throw new CLASSES.NodicsError('ERR_MED_00012', 'A positive Media publication limit is required for ' + key);
        }
        return value;
    },

    /** Projects historical operational rows on generated reads and exports without rewriting persisted evidence. */
    mediaProjectFailureRows: function (response, project) {
        for (const envelope of [response, response?.success]) {
            if (!Array.isArray(envelope?.result)) continue;
            envelope.result = envelope.result.map(row => project(SERVICE.DefaultSchemaReadAccessPolicyService.toPlainObject(row)));
        }
        return true;
    },
    /** Projects an operator receipt from a registered status or known provider code. Provider text and arbitrary codes remain private. */
    mediaFailureEvidence: function (error, fallbackCode, defaultMessage) {
        const code = error?.code || error?.name;
        const fallbackMessage = defaultMessage || (fallbackCode === 'MEDIA_CLEANUP_FAILED' ? 'Media retention cleanup failed' : 'Media replication failed');
        if (typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(code)) {
            return { failureCode: fallbackCode, failureMessage: fallbackMessage };
        }
        const statuses = global.SERVICE?.DefaultStatusService;
        const registered = typeof statuses?.get === 'function' && statuses.statusMap && Object.hasOwn(statuses.statusMap, code)
            ? statuses.get(code) : Object.hasOwn(ownerStatuses, code) ? ownerStatuses[code] : undefined;
        if (registered && typeof registered.message === 'string') {
            return { failureCode: code, failureMessage: registered.message };
        }
        const known = code === fallbackCode || providerCodes.has(code) || Object.hasOwn(errno, code);
        return { failureCode: known ? code : fallbackCode, failureMessage: fallbackMessage };
    },

    /** Resolves retained Media through the installed selector, preserving compatibility outside participating receivers. */
    mediaRetainedPublicationEnabled: async function (request, policy, owner) {
        if (typeof owner?.isEnabled === 'function') {
            const selected = await owner.isEnabled(request);
            if (typeof selected === 'boolean') return selected;
        } else if (!['STAGED', 'ONLINE'].includes(policy?.runtimeRole) || !global.NODICS?.getModule?.('media')) {
            return policy?.versionProviderEnabled === true;
        }
        throw new CLASSES.NodicsError('ERR_MED_00014', 'Media retained publication selection is unavailable');
    }
};
