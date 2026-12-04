/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */

/**
 * @module editorial/service/DefaultEditorialAuthorPolicyService
 * @description Validates Editorial author reference readiness.
 * @layer service
 * @owner editorial
 * @override A later active module can extend DefaultEditorialAuthorPolicyService through the service loader using the same artifact name.
 */
const { isCompleteGeneratedFind } = require('../../../../../nodics.foundation/modules/nDatabase/database/src/utils/utils');
const { createHash } = require('node:crypto');

module.exports = {
    /** Returns whether an author can be assigned to publishable Editorial work. */
    isAssignable: function (author) {
        return Boolean(author && author.code && author.displayName && author.status === 'ACTIVE');
    },

    /** Validates the ordered public subset and rejects additional private properties. */
    publicAuthorsMatch: function (codes, authors) {
        return Array.isArray(codes) && codes.length > 0 && codes.length <= 20 &&
            new Set(codes).size === codes.length && Array.isArray(authors) && authors.length === codes.length &&
            authors.every((author, index) => author && typeof author === 'object' && !Array.isArray(author) &&
                Object.keys(author).length === 2 && Object.hasOwn(author, 'code') && Object.hasOwn(author, 'displayName') &&
                typeof author.code === 'string' && /^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(author.code) &&
                author.code === codes[index] && typeof author.displayName === 'string' &&
                author.displayName.length > 0 && author.displayName.length <= 256 &&
                author.displayName === author.displayName.trim() && !/[\u0000-\u001f\u007f-\u009f]/.test(author.displayName));
    },

    /** Binds exactly the ordered public labels to one article and revision. */
    digest: function (article, authors) {
        return createHash('sha256').update(JSON.stringify([article.code, article.revision,
            authors.map(author => [author.code, author.displayName])])).digest('hex');
    },

    /** Reads active author records in the original authenticated article scope, without item-cache substitution. */
    capture: async function (request, article) {
        const codes = article.authorCodes;
        if (!Array.isArray(codes) || !codes.length || codes.length > 20 || new Set(codes).size !== codes.length ||
            codes.some(code => typeof code !== 'string' || !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code))) {
            throw new CLASSES.NodicsError('ERR_EDT_00002', 'Choose valid authors before submitting this article.');
        }
        if (!SERVICE.DefaultEditorialAuthorService?.get) throw new CLASSES.NodicsError('ERR_EDT_00008', 'The Editorial author owner is unavailable.');
        const tenant = request.tenant;
        const response = await SERVICE.DefaultEditorialAuthorService.get({ tenant, authData: request.authData,
            query: { code: { $in: codes }, active: true, status: 'ACTIVE' }, options: { recursive: false, skipItemCache: true },
            searchOptions: { pageNumber: 1, pageSize: codes.length + 1 } });
        const rows = response?.result;
        if (request.tenant !== tenant || !isCompleteGeneratedFind(response, codes.length) ||
            rows.length !== codes.length || rows.some(row => !row || (row.tenant !== undefined && row.tenant !== tenant) || row.active !== true || !this.isAssignable(row))) {
            throw new CLASSES.NodicsError('ERR_EDT_00002', 'Refresh the article and choose currently available authors.');
        }
        const byCode = new Map(rows.map(row => [row.code, row]));
        const authors = codes.map(code => ({ code, displayName: byCode.get(code)?.displayName }));
        if (!this.publicAuthorsMatch(codes, authors)) throw new CLASSES.NodicsError('ERR_EDT_00002', 'A reviewed author name is unavailable.');
        return { authors, digest: this.digest(article, authors) };
    },

    /** A pre-upgrade review has no reviewed byline; it never acquires one during publication or replay. */
    verified: async function (request, article) {
        const snapshot = article.decisionEvidence?.byline;
        if (snapshot === undefined) return undefined;
        if (!snapshot || !this.publicAuthorsMatch(article.authorCodes, snapshot.authors) ||
            this.digest(article, snapshot.authors) !== snapshot.digest ||
            (await this.capture(request, article)).digest !== snapshot.digest) {
            throw new CLASSES.NodicsError('ERR_EDT_00002', 'The reviewed author names changed. Correct the article and submit a new revision for review.');
        }
        return snapshot.authors;
    },
};
